import { useEffect, useState } from 'react';
import { useToastStore } from '../stores/toastStore';

interface ServiceWorkerState {
  isInstalled: boolean;
  isWaiting: boolean;
  isOnline: boolean;
  isUpdateAvailable: boolean;
}

interface QueuedAction {
  id: string;
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
  timestamp: number;
}

export const useServiceWorker = () => {
  const [state, setState] = useState<ServiceWorkerState>({
    isInstalled: false,
    isWaiting: false,
    isOnline: navigator.onLine,
    isUpdateAvailable: false
  });

  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [queuedActions, setQueuedActions] = useState<QueuedAction[]>([]);
  const { addToast } = useToastStore();

  // Initialize service worker
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      registerServiceWorker();
    }

    // Listen for online/offline events
    const handleOnline = () => {
      setState(prev => ({ ...prev, isOnline: true }));
      addToast('Connection restored', 'success');
      processQueuedActions();
    };

    const handleOffline = () => {
      setState(prev => ({ ...prev, isOnline: false }));
      addToast('You are now offline', 'warning');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const registerServiceWorker = async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      setRegistration(reg);

      // Check if there's a waiting worker
      if (reg.waiting) {
        setState(prev => ({ ...prev, isWaiting: true, isUpdateAvailable: true }));
      }

      // Check if there's an installing worker
      if (reg.installing) {
        trackInstalling(reg.installing);
      }

      // Listen for new service worker installations
      reg.addEventListener('updatefound', () => {
        if (reg.installing) {
          trackInstalling(reg.installing);
        }
      });

      // Check if service worker is already controlling the page
      if (navigator.serviceWorker.controller) {
        setState(prev => ({ ...prev, isInstalled: true }));
      }

      console.log('Service Worker registered successfully');
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  };

  const trackInstalling = (worker: ServiceWorker) => {
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        if (navigator.serviceWorker.controller) {
          // New worker is waiting
          setState(prev => ({ ...prev, isWaiting: true, isUpdateAvailable: true }));
          addToast('New version available! Refresh to update.', 'info');
        } else {
          // First time install
          setState(prev => ({ ...prev, isInstalled: true }));
          addToast('App is ready for offline use!', 'success');
        }
      }
    });
  };

  // Update service worker
  const updateServiceWorker = () => {
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      setState(prev => ({ ...prev, isWaiting: false, isUpdateAvailable: false }));

      // Listen for the controlled event to reload
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      });
    }
  };

  // Queue action for offline processing
  const queueAction = (
    url: string,
    method: string = 'GET',
    body?: any,
    headers: Record<string, string> = {}
  ) => {
    if (state.isOnline) {
      // If online, execute immediately
      return fetch(url, { method, body: body ? JSON.stringify(body) : undefined, headers });
    }

    // If offline, queue the action
    const action: QueuedAction = {
      id: Date.now().toString(),
      url,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      body: body ? JSON.stringify(body) : undefined,
      timestamp: Date.now()
    };

    setQueuedActions(prev => [...prev, action]);
    storeQueuedAction(action);

    addToast('Action queued for when you\'re back online', 'info');

    // Return a mock successful response for UI optimism
    return Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ queued: true }),
      text: () => Promise.resolve('{"queued": true}')
    } as Response);
  };

  // Process queued actions when online
  const processQueuedActions = async () => {
    if (!state.isOnline || queuedActions.length === 0) return;

    const actionsToProcess = [...queuedActions];
    setQueuedActions([]);

    for (const action of actionsToProcess) {
      try {
        await fetch(action.url, {
          method: action.method,
          headers: action.headers,
          body: action.body
        });

        removeStoredAction(action.id);
      } catch (error) {
        console.error('Failed to process queued action:', error);
        // Re-queue the action
        setQueuedActions(prev => [...prev, action]);
      }
    }

    if (actionsToProcess.length > 0) {
      addToast(`Processed ${actionsToProcess.length} queued actions`, 'success');
    }
  };

  // Store queued action in localStorage
  const storeQueuedAction = (action: QueuedAction) => {
    try {
      const stored = localStorage.getItem('queuedActions');
      const actions = stored ? JSON.parse(stored) : [];
      actions.push(action);
      localStorage.setItem('queuedActions', JSON.stringify(actions));
    } catch (error) {
      console.error('Failed to store queued action:', error);
    }
  };

  // Remove processed action from storage
  const removeStoredAction = (actionId: string) => {
    try {
      const stored = localStorage.getItem('queuedActions');
      if (stored) {
        const actions = JSON.parse(stored);
        const filtered = actions.filter((a: QueuedAction) => a.id !== actionId);
        localStorage.setItem('queuedActions', JSON.stringify(filtered));
      }
    } catch (error) {
      console.error('Failed to remove stored action:', error);
    }
  };

  // Load queued actions from storage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('queuedActions');
      if (stored) {
        const actions = JSON.parse(stored);
        setQueuedActions(actions);
      }
    } catch (error) {
      console.error('Failed to load queued actions:', error);
    }
  }, []);

  // Process queued actions when coming online
  useEffect(() => {
    if (state.isOnline) {
      processQueuedActions();
    }
  }, [state.isOnline]);

  // Check cache status
  const getCacheStatus = async () => {
    if (!('caches' in window)) return null;

    try {
      const cacheNames = await caches.keys();
      const cacheData = await Promise.all(
        cacheNames.map(async (name) => {
          const cache = await caches.open(name);
          const keys = await cache.keys();
          return { name, count: keys.length };
        })
      );

      return cacheData;
    } catch (error) {
      console.error('Failed to get cache status:', error);
      return null;
    }
  };

  // Clear all caches
  const clearCache = async () => {
    if (!('caches' in window)) return;

    try {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map(name => caches.delete(name)));
      addToast('Cache cleared successfully', 'success');
    } catch (error) {
      console.error('Failed to clear cache:', error);
      addToast('Failed to clear cache', 'error');
    }
  };

  return {
    ...state,
    updateServiceWorker,
    queueAction,
    queuedActions,
    getCacheStatus,
    clearCache,
    registration
  };
};