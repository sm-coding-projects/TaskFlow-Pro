import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUturnLeftIcon, ArrowUturnRightIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useUndoRedoStore } from '../stores/undoRedoStore';
import { useToastStore } from '../stores/toastStore';

interface UndoRedoToastProps {
  actionDescription: string;
  onUndo: () => void;
  duration?: number;
}

const UndoRedoToast: React.FC<UndoRedoToastProps> = ({
  actionDescription,
  onUndo,
  duration = 5000
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 100) {
          setIsVisible(false);
          return 0;
        }
        return prev - 100;
      });
    }, 100);

    return () => clearInterval(timer);
  }, []);

  const handleUndo = () => {
    onUndo();
    setIsVisible(false);
  };

  const handleDismiss = () => {
    setIsVisible(false);
  };

  if (!isVisible) {
    return null;
  }

  const progressPercentage = (timeLeft / duration) * 100;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 50, scale: 0.9 }}
        className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-50 max-w-sm w-full mx-4"
      >
        <div className="bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-lg shadow-2xl overflow-hidden">
          {/* Progress bar */}
          <div className="h-1 bg-gray-700 dark:bg-gray-300">
            <motion.div
              className="h-full bg-blue-500"
              initial={{ width: '100%' }}
              animate={{ width: `${progressPercentage}%` }}
              transition={{ ease: 'linear' }}
            />
          </div>

          <div className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="flex-shrink-0">
                  <svg
                    className="w-5 h-5 text-green-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {actionDescription}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">
                    Press Cmd+Z to undo
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 ml-3">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleUndo}
                  className="flex items-center gap-1 px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-md transition-colors"
                >
                  <ArrowUturnLeftIcon className="w-4 h-4" />
                  Undo
                </motion.button>

                <button
                  onClick={handleDismiss}
                  className="p-1 text-gray-400 dark:text-gray-600 hover:text-white dark:hover:text-gray-900 transition-colors"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

// Global undo/redo toast manager
export const UndoRedoManager: React.FC = () => {
  const [currentToast, setCurrentToast] = useState<{
    id: string;
    description: string;
    undo: () => void;
  } | null>(null);

  const { undoStack, undo, redo, canUndo, canRedo } = useUndoRedoStore();
  const { addToast } = useToastStore();

  // Listen for global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'z') ||
                 ((e.metaKey || e.ctrlKey) && e.key === 'y')) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Show toast when new action is added
  useEffect(() => {
    const lastAction = undoStack[undoStack.length - 1];
    if (lastAction && (!currentToast || currentToast.id !== lastAction.id)) {
      setCurrentToast({
        id: lastAction.id,
        description: lastAction.description,
        undo: () => handleUndo(),
      });
    }
  }, [undoStack, currentToast]);

  const handleUndo = async () => {
    const success = await undo();
    if (success) {
      const action = undoStack[undoStack.length - 1];
      addToast(`Undone: ${action?.description}`, 'info');
      setCurrentToast(null);
    } else {
      addToast('Failed to undo action', 'error');
    }
  };

  const handleRedo = async () => {
    const success = await redo();
    if (success) {
      addToast('Action redone', 'success');
    } else {
      addToast('Failed to redo action', 'error');
    }
  };

  return (
    <>
      {currentToast && (
        <UndoRedoToast
          key={currentToast.id}
          actionDescription={currentToast.description}
          onUndo={currentToast.undo}
        />
      )}

      {/* Floating undo/redo buttons for mobile */}
      <div className="fixed bottom-4 right-4 flex flex-col gap-2 lg:hidden">
        <AnimatePresence>
          {canRedo() && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleRedo}
              className="p-3 bg-gray-600 hover:bg-gray-700 text-white rounded-full shadow-lg"
              title="Redo"
            >
              <ArrowUturnRightIcon className="w-5 h-5" />
            </motion.button>
          )}

          {canUndo() && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleUndo}
              className="p-3 bg-blue-500 hover:bg-blue-600 text-white rounded-full shadow-lg"
              title="Undo"
            >
              <ArrowUturnLeftIcon className="w-5 h-5" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};

export default UndoRedoToast;