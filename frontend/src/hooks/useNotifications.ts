import { useEffect, useState, useCallback } from 'react';
import { useToastStore } from '../stores/toastStore';
import { Card } from '../types';

interface NotificationPermission {
  granted: boolean;
  denied: boolean;
  default: boolean;
}

interface NotificationSettings {
  enabled: boolean;
  dueDateReminders: boolean;
  overdueCards: boolean;
  dailyDigest: boolean;
  reminderTime: number; // hours before due date
}

export const useNotifications = () => {
  const [permission, setPermission] = useState<NotificationPermission>({
    granted: Notification.permission === 'granted',
    denied: Notification.permission === 'denied',
    default: Notification.permission === 'default'
  });

  const [settings, setSettings] = useState<NotificationSettings>(() => {
    const stored = localStorage.getItem('notificationSettings');
    return stored ? JSON.parse(stored) : {
      enabled: false,
      dueDateReminders: true,
      overdueCards: true,
      dailyDigest: false,
      reminderTime: 24 // 24 hours before due date
    };
  });

  const { addToast } = useToastStore();

  // Request notification permission
  const requestPermission = async () => {
    if (!('Notification' in window)) {
      addToast('This browser does not support notifications', 'error');
      return false;
    }

    try {
      const result = await Notification.requestPermission();

      setPermission({
        granted: result === 'granted',
        denied: result === 'denied',
        default: result === 'default'
      });

      if (result === 'granted') {
        addToast('Notifications enabled successfully', 'success');
        setSettings(prev => ({ ...prev, enabled: true }));
        return true;
      } else if (result === 'denied') {
        addToast('Notifications blocked. Enable them in browser settings.', 'warning');
        return false;
      } else {
        addToast('Notification permission not granted', 'info');
        return false;
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      addToast('Failed to request notification permission', 'error');
      return false;
    }
  };

  // Send notification
  const sendNotification = useCallback((
    title: string,
    options: NotificationOptions = {},
    onClick?: () => void
  ) => {
    if (!permission.granted || !settings.enabled) {
      return null;
    }

    try {
      const notification = new Notification(title, {
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-72x72.png',
        tag: 'taskflow-notification',
        requireInteraction: false,
        ...options
      });

      if (onClick) {
        notification.onclick = () => {
          onClick();
          notification.close();
          window.focus();
        };
      }

      // Auto-close after 10 seconds
      setTimeout(() => {
        notification.close();
      }, 10000);

      return notification;
    } catch (error) {
      console.error('Error sending notification:', error);
      return null;
    }
  }, [permission.granted, settings.enabled]);

  // Check for due date reminders
  const checkDueDateReminders = useCallback((cards: Card[]) => {
    if (!settings.dueDateReminders || !permission.granted) return;

    const now = new Date();
    const reminderThreshold = new Date(now.getTime() + (settings.reminderTime * 60 * 60 * 1000));

    cards.forEach(card => {
      if (!card.dueDate) return;

      const dueDate = new Date(card.dueDate);
      const isUpcoming = dueDate > now && dueDate <= reminderThreshold;
      const isOverdue = dueDate < now;

      // Check if we've already notified about this card
      const notifiedKey = `notified_${card.id}_${card.dueDate}`;
      const hasNotified = localStorage.getItem(notifiedKey) === 'true';

      if (isUpcoming && !hasNotified && settings.dueDateReminders) {
        const hoursUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60));

        sendNotification(
          `Card Due Soon: ${card.title}`,
          {
            body: `Due in ${hoursUntilDue} hour(s): ${dueDate.toLocaleDateString()} at ${dueDate.toLocaleTimeString()}`,
            icon: '/icons/icon-192x192.png',
            tag: `due-reminder-${card.id}`,
            actions: [
              { action: 'view', title: 'View Card' },
              { action: 'dismiss', title: 'Dismiss' }
            ]
          },
          () => {
            // Handle click - could navigate to card
            window.location.hash = `#card-${card.id}`;
          }
        );

        localStorage.setItem(notifiedKey, 'true');
      }

      if (isOverdue && !hasNotified && settings.overdueCards) {
        const daysOverdue = Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

        sendNotification(
          `Overdue Card: ${card.title}`,
          {
            body: `Overdue by ${daysOverdue} day(s). Due: ${dueDate.toLocaleDateString()}`,
            icon: '/icons/icon-192x192.png',
            tag: `overdue-${card.id}`,
            requireInteraction: true,
            actions: [
              { action: 'view', title: 'View Card' },
              { action: 'complete', title: 'Mark Complete' }
            ]
          },
          () => {
            window.location.hash = `#card-${card.id}`;
          }
        );

        localStorage.setItem(notifiedKey, 'true');
      }
    });
  }, [settings.dueDateReminders, settings.overdueCards, settings.reminderTime, permission.granted, sendNotification]);

  // Send daily digest
  const sendDailyDigest = useCallback((cards: Card[]) => {
    if (!settings.dailyDigest || !permission.granted) return;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today.getTime() + (24 * 60 * 60 * 1000));

    const dueTodayCards = cards.filter(card => {
      if (!card.dueDate) return false;
      const dueDate = new Date(card.dueDate);
      return dueDate >= today && dueDate < tomorrow;
    });

    const overdueCards = cards.filter(card => {
      if (!card.dueDate) return false;
      return new Date(card.dueDate) < today;
    });

    if (dueTodayCards.length > 0 || overdueCards.length > 0) {
      const parts = [];
      if (dueTodayCards.length > 0) {
        parts.push(`${dueTodayCards.length} due today`);
      }
      if (overdueCards.length > 0) {
        parts.push(`${overdueCards.length} overdue`);
      }

      sendNotification(
        'TaskFlow Daily Digest',
        {
          body: `You have ${parts.join(' and ')}`,
          icon: '/icons/icon-192x192.png',
          tag: 'daily-digest',
          actions: [
            { action: 'view', title: 'View Board' }
          ]
        },
        () => {
          window.location.href = '/board';
        }
      );
    }
  }, [settings.dailyDigest, permission.granted, sendNotification]);

  // Update settings
  const updateSettings = useCallback((newSettings: Partial<NotificationSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    localStorage.setItem('notificationSettings', JSON.stringify(updated));
  }, [settings]);

  // Schedule periodic checks
  useEffect(() => {
    if (!permission.granted || !settings.enabled) return;

    // Check every 15 minutes
    const interval = setInterval(() => {
      // This would typically receive cards from a store or prop
      // For now, we'll trigger it manually when needed
    }, 15 * 60 * 1000);

    return () => clearInterval(interval);
  }, [permission.granted, settings.enabled]);

  // Schedule daily digest
  useEffect(() => {
    if (!settings.dailyDigest || !permission.granted) return;

    const now = new Date();
    const nextDigest = new Date(now);
    nextDigest.setHours(9, 0, 0, 0); // 9 AM

    if (nextDigest <= now) {
      nextDigest.setDate(nextDigest.getDate() + 1);
    }

    const timeUntilDigest = nextDigest.getTime() - now.getTime();

    const timeout = setTimeout(() => {
      // This would typically receive cards from a store
      // sendDailyDigest(cards);

      // Set up recurring daily digest
      const dailyInterval = setInterval(() => {
        // sendDailyDigest(cards);
      }, 24 * 60 * 60 * 1000);

      return () => clearInterval(dailyInterval);
    }, timeUntilDigest);

    return () => clearTimeout(timeout);
  }, [settings.dailyDigest, permission.granted, sendDailyDigest]);

  // Test notification
  const testNotification = useCallback(() => {
    sendNotification(
      'Test Notification',
      {
        body: 'This is a test notification from TaskFlow Pro!',
        icon: '/icons/icon-192x192.png',
        tag: 'test-notification'
      }
    );
  }, [sendNotification]);

  // Clear notification cache
  const clearNotificationCache = useCallback(() => {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith('notified_')) {
        localStorage.removeItem(key);
      }
    });
    addToast('Notification cache cleared', 'success');
  }, [addToast]);

  return {
    permission,
    settings,
    requestPermission,
    sendNotification,
    checkDueDateReminders,
    sendDailyDigest,
    updateSettings,
    testNotification,
    clearNotificationCache,
    isSupported: 'Notification' in window
  };
};