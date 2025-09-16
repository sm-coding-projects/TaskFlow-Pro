import { useState, useCallback, useRef } from 'react';
import { useToastStore } from '../stores/toastStore';

interface OptimisticAction<T = any> {
  id: string;
  type: string;
  optimisticUpdate: () => void;
  revert: () => void;
  serverAction: () => Promise<T>;
  retryCount: number;
  maxRetries: number;
  timeout: number;
}

interface OptimisticState {
  pending: Map<string, OptimisticAction>;
  failed: Map<string, OptimisticAction>;
}

export const useOptimisticUpdates = () => {
  const [state, setState] = useState<OptimisticState>({
    pending: new Map(),
    failed: new Map()
  });

  const timeoutRefs = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const { addToast } = useToastStore();

  // Execute an optimistic action
  const executeOptimistic = useCallback(async <T = any>(
    action: Omit<OptimisticAction<T>, 'id' | 'retryCount'>
  ): Promise<T | null> => {
    const actionId = Date.now().toString() + Math.random().toString(36).substr(2, 9);

    const fullAction: OptimisticAction<T> = {
      ...action,
      id: actionId,
      retryCount: 0
    };

    // Apply optimistic update immediately
    fullAction.optimisticUpdate();

    // Add to pending state
    setState(prev => ({
      ...prev,
      pending: new Map(prev.pending).set(actionId, fullAction)
    }));

    try {
      // Execute server action
      const result = await fullAction.serverAction();

      // Success - remove from pending
      setState(prev => {
        const newPending = new Map(prev.pending);
        newPending.delete(actionId);
        return { ...prev, pending: newPending };
      });

      // Clear timeout if exists
      const timeoutRef = timeoutRefs.current.get(actionId);
      if (timeoutRef) {
        clearTimeout(timeoutRef);
        timeoutRefs.current.delete(actionId);
      }

      return result;
    } catch (error) {
      console.error(`Optimistic action ${fullAction.type} failed:`, error);

      // Revert optimistic changes
      fullAction.revert();

      // Remove from pending and add to failed
      setState(prev => {
        const newPending = new Map(prev.pending);
        const newFailed = new Map(prev.failed);
        newPending.delete(actionId);
        newFailed.set(actionId, fullAction);
        return { pending: newPending, failed: newFailed };
      });

      // Set up retry timeout
      if (fullAction.retryCount < fullAction.maxRetries) {
        const timeout = setTimeout(() => {
          retryAction(actionId);
        }, fullAction.timeout);

        timeoutRefs.current.set(actionId, timeout);

        addToast(
          `${fullAction.type} failed. Retrying in ${fullAction.timeout / 1000}s...`,
          'warning'
        );
      } else {
        addToast(`${fullAction.type} failed permanently`, 'error');
      }

      return null;
    }
  }, [addToast]);

  // Retry a failed action
  const retryAction = useCallback(async (actionId: string) => {
    const action = state.failed.get(actionId);
    if (!action) return;

    // Increment retry count
    const updatedAction = { ...action, retryCount: action.retryCount + 1 };

    // Remove from failed, add to pending
    setState(prev => {
      const newFailed = new Map(prev.failed);
      const newPending = new Map(prev.pending);
      newFailed.delete(actionId);
      newPending.set(actionId, updatedAction);
      return { pending: newPending, failed: newFailed };
    });

    // Apply optimistic update again
    updatedAction.optimisticUpdate();

    try {
      // Execute server action
      await updatedAction.serverAction();

      // Success - remove from pending
      setState(prev => {
        const newPending = new Map(prev.pending);
        newPending.delete(actionId);
        return { ...prev, pending: newPending };
      });

      addToast(`${updatedAction.type} succeeded`, 'success');
    } catch (error) {
      console.error(`Retry failed for ${updatedAction.type}:`, error);

      // Revert and move back to failed
      updatedAction.revert();

      setState(prev => {
        const newPending = new Map(prev.pending);
        const newFailed = new Map(prev.failed);
        newPending.delete(actionId);
        newFailed.set(actionId, updatedAction);
        return { pending: newPending, failed: newFailed };
      });

      // Schedule next retry if available
      if (updatedAction.retryCount < updatedAction.maxRetries) {
        const timeout = setTimeout(() => {
          retryAction(actionId);
        }, updatedAction.timeout * Math.pow(2, updatedAction.retryCount)); // Exponential backoff

        timeoutRefs.current.set(actionId, timeout);
      } else {
        addToast(`${updatedAction.type} failed permanently`, 'error');
      }
    }
  }, [state.failed, addToast]);

  // Cancel a pending or failed action
  const cancelAction = useCallback((actionId: string) => {
    const pendingAction = state.pending.get(actionId);
    const failedAction = state.failed.get(actionId);
    const action = pendingAction || failedAction;

    if (!action) return;

    // Revert optimistic changes
    action.revert();

    // Clear timeout
    const timeoutRef = timeoutRefs.current.get(actionId);
    if (timeoutRef) {
      clearTimeout(timeoutRef);
      timeoutRefs.current.delete(actionId);
    }

    // Remove from state
    setState(prev => {
      const newPending = new Map(prev.pending);
      const newFailed = new Map(prev.failed);
      newPending.delete(actionId);
      newFailed.delete(actionId);
      return { pending: newPending, failed: newFailed };
    });

    addToast(`${action.type} cancelled`, 'info');
  }, [state.pending, state.failed, addToast]);

  // Retry all failed actions
  const retryAllFailed = useCallback(() => {
    const failedActions = Array.from(state.failed.keys());
    failedActions.forEach(actionId => {
      retryAction(actionId);
    });
  }, [state.failed, retryAction]);

  // Cancel all pending and failed actions
  const cancelAll = useCallback(() => {
    const allActions = [
      ...Array.from(state.pending.keys()),
      ...Array.from(state.failed.keys())
    ];

    allActions.forEach(actionId => {
      cancelAction(actionId);
    });
  }, [state.pending, state.failed, cancelAction]);

  // Get action status
  const getActionStatus = useCallback((actionId: string): 'pending' | 'failed' | 'none' => {
    if (state.pending.has(actionId)) return 'pending';
    if (state.failed.has(actionId)) return 'failed';
    return 'none';
  }, [state.pending, state.failed]);

  // Cleanup timeouts on unmount
  const cleanup = useCallback(() => {
    timeoutRefs.current.forEach(timeout => {
      clearTimeout(timeout);
    });
    timeoutRefs.current.clear();
  }, []);

  return {
    executeOptimistic,
    retryAction,
    cancelAction,
    retryAllFailed,
    cancelAll,
    getActionStatus,
    cleanup,
    pendingCount: state.pending.size,
    failedCount: state.failed.size,
    pendingActions: Array.from(state.pending.values()),
    failedActions: Array.from(state.failed.values())
  };
};

// Hook for specific optimistic card operations
export const useOptimisticCards = () => {
  const optimistic = useOptimisticUpdates();

  // Optimistic card creation
  const createCardOptimistic = useCallback((
    tempCard: any,
    addToStore: (card: any) => void,
    removeFromStore: (cardId: string) => void,
    serverCreateCard: (card: any) => Promise<any>
  ) => {
    return optimistic.executeOptimistic({
      type: 'Create Card',
      optimisticUpdate: () => addToStore(tempCard),
      revert: () => removeFromStore(tempCard.id),
      serverAction: () => serverCreateCard(tempCard),
      maxRetries: 3,
      timeout: 2000
    });
  }, [optimistic]);

  // Optimistic card update
  const updateCardOptimistic = useCallback((
    cardId: string,
    updates: any,
    originalCard: any,
    updateInStore: (cardId: string, updates: any) => void,
    serverUpdateCard: (cardId: string, updates: any) => Promise<any>
  ) => {
    return optimistic.executeOptimistic({
      type: 'Update Card',
      optimisticUpdate: () => updateInStore(cardId, updates),
      revert: () => updateInStore(cardId, originalCard),
      serverAction: () => serverUpdateCard(cardId, updates),
      maxRetries: 3,
      timeout: 1500
    });
  }, [optimistic]);

  // Optimistic card deletion
  const deleteCardOptimistic = useCallback((
    cardId: string,
    card: any,
    removeFromStore: (cardId: string) => void,
    addToStore: (card: any) => void,
    serverDeleteCard: (cardId: string) => Promise<void>
  ) => {
    return optimistic.executeOptimistic({
      type: 'Delete Card',
      optimisticUpdate: () => removeFromStore(cardId),
      revert: () => addToStore(card),
      serverAction: () => serverDeleteCard(cardId),
      maxRetries: 2,
      timeout: 2500
    });
  }, [optimistic]);

  // Optimistic card move
  const moveCardOptimistic = useCallback((
    cardId: string,
    sourceColumnId: string,
    targetColumnId: string,
    targetPosition: number,
    originalPosition: number,
    updateCardInStore: (cardId: string, updates: any) => void,
    serverMoveCard: (cardId: string, targetColumnId: string, position: number) => Promise<any>
  ) => {
    return optimistic.executeOptimistic({
      type: 'Move Card',
      optimisticUpdate: () => updateCardInStore(cardId, {
        columnId: targetColumnId,
        position: targetPosition
      }),
      revert: () => updateCardInStore(cardId, {
        columnId: sourceColumnId,
        position: originalPosition
      }),
      serverAction: () => serverMoveCard(cardId, targetColumnId, targetPosition),
      maxRetries: 3,
      timeout: 1000
    });
  }, [optimistic]);

  return {
    ...optimistic,
    createCardOptimistic,
    updateCardOptimistic,
    deleteCardOptimistic,
    moveCardOptimistic
  };
};

// Component for displaying optimistic action status
export const OptimisticActionsIndicator: React.FC<{
  pendingCount: number;
  failedCount: number;
  onRetryAll?: () => void;
  onCancelAll?: () => void;
}> = ({ pendingCount, failedCount, onRetryAll, onCancelAll }) => {
  if (pendingCount === 0 && failedCount === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3 max-w-xs">
        {pendingCount > 0 && (
          <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400">
            <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span>{pendingCount} action{pendingCount !== 1 ? 's' : ''} syncing...</span>
          </div>
        )}

        {failedCount > 0 && (
          <div className={`flex items-center justify-between gap-2 text-sm text-red-600 dark:text-red-400 ${pendingCount > 0 ? 'mt-2 pt-2 border-t border-gray-200 dark:border-gray-700' : ''}`}>
            <span>{failedCount} action{failedCount !== 1 ? 's' : ''} failed</span>
            <div className="flex gap-1">
              {onRetryAll && (
                <button
                  onClick={onRetryAll}
                  className="text-xs px-2 py-1 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors"
                >
                  Retry
                </button>
              )}
              {onCancelAll && (
                <button
                  onClick={onCancelAll}
                  className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};