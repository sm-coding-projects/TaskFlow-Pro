import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircleIcon, XCircleIcon, InformationCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/20/solid';
import { XMarkIcon } from '@heroicons/react/24/outline';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastProps {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (toast.duration !== 0) {
      const timer = setTimeout(() => {
        onDismiss(toast.id);
      }, toast.duration || 4000);

      return () => clearTimeout(timer);
    }
  }, [toast, onDismiss]);

  const icons = {
    success: <CheckCircleIcon className="h-5 w-5 text-green-500" />,
    error: <XCircleIcon className="h-5 w-5 text-red-500" />,
    info: <InformationCircleIcon className="h-5 w-5 text-blue-500" />,
    warning: <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />
  };

  const bgColors = {
    success: 'bg-white dark:bg-gray-800',
    error: 'bg-white dark:bg-gray-800',
    info: 'bg-white dark:bg-gray-800',
    warning: 'bg-white dark:bg-gray-800'
  };

  const borderColors = {
    success: 'border-green-500',
    error: 'border-red-500',
    info: 'border-blue-500',
    warning: 'border-yellow-500'
  };

  const textColors = {
    success: 'text-gray-900 dark:text-gray-100',
    error: 'text-gray-900 dark:text-gray-100',
    info: 'text-gray-900 dark:text-gray-100',
    warning: 'text-gray-900 dark:text-gray-100'
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 100, transition: { duration: 0.2 } }}
      className={`pointer-events-auto min-w-[300px] max-w-md overflow-hidden rounded-md border-l-4 ${bgColors[toast.type]} ${borderColors[toast.type]} shadow-lg`}
    >
      <div className="px-4 py-3">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            {icons[toast.type]}
          </div>
          <div className="ml-3 flex-1">
            <p className={`text-sm font-semibold ${textColors[toast.type]} whitespace-nowrap`}>
              {toast.title}
              {toast.message && (
                <span className="ml-2 font-normal opacity-75">
                  {toast.message}
                </span>
              )}
            </p>
          </div>
          <div className="ml-4 flex-shrink-0">
            <button
              className="inline-flex rounded-md text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 focus:outline-none"
              onClick={() => onDismiss(toast.id)}
            >
              <span className="sr-only">Close</span>
              <XMarkIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed bottom-0 right-0 z-50 flex flex-col items-end gap-4 p-4">
      <AnimatePresence>
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
};

export default Toast;