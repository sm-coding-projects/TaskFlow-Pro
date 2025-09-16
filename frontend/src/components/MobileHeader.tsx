import React from 'react';
import { motion } from 'framer-motion';
import {
  Bars3Icon,
  PlusIcon,
  MagnifyingGlassIcon,
  BellIcon,
  UserCircleIcon
} from '@heroicons/react/24/outline';
import { useThemeStore } from '../stores/themeStore';
import { useAuthStore } from '../stores/authStore';

interface MobileHeaderProps {
  onCreateCard: () => void;
  onMenuClick: () => void;
  currentColumn?: string;
  columnIndex?: number;
  totalColumns?: number;
}

const MobileHeader: React.FC<MobileHeaderProps> = ({
  onCreateCard,
  onMenuClick,
  currentColumn,
  columnIndex = 0,
  totalColumns = 0
}) => {
  const { theme, setTheme } = useThemeStore();
  const { user } = useAuthStore();

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50"
    >
      <div className="px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onMenuClick}
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <Bars3Icon className="w-6 h-6" />
            </button>

            <div>
              <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                TaskFlow Pro
              </h1>
              {currentColumn && (
                <div className="flex items-center gap-2">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {currentColumn}
                  </p>
                  {totalColumns > 1 && (
                    <div className="flex space-x-1">
                      {Array.from({ length: totalColumns }).map((_, index) => (
                        <div
                          key={index}
                          className={`w-1.5 h-1.5 rounded-full ${
                            index === columnIndex
                              ? 'bg-blue-500'
                              : 'bg-gray-300 dark:bg-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={onCreateCard}
              className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
            >
              <PlusIcon className="w-5 h-5" />
            </motion.button>

            <button className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
              <MagnifyingGlassIcon className="w-5 h-5" />
            </button>

            <button className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
              <BellIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </motion.header>
  );
};

export default MobileHeader;