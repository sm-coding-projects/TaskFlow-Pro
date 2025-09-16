import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';
import {
  XMarkIcon,
  Squares2X2Icon,
  ChartBarIcon,
  Cog6ToothIcon,
  QuestionMarkCircleIcon,
  ArrowRightOnRectangleIcon,
  UserCircleIcon,
  SunIcon,
  MoonIcon,
  BellIcon,
  TagIcon,
  DocumentArrowDownIcon,
  DocumentArrowUpIcon,
  ArchiveBoxIcon,
  PrinterIcon
} from '@heroicons/react/24/outline';

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const MobileSidebar: React.FC<MobileSidebarProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuthStore();
  const { theme, setTheme } = useThemeStore();

  const navigation = [
    {
      name: 'Board',
      icon: Squares2X2Icon,
      href: '/board',
      description: 'Main kanban board'
    },
    {
      name: 'Analytics',
      icon: ChartBarIcon,
      href: '/analytics',
      description: 'View insights and metrics'
    }
  ];

  const actions = [
    {
      name: 'Export Board',
      icon: DocumentArrowDownIcon,
      action: () => console.log('Export board'),
      description: 'Download board data'
    },
    {
      name: 'Import Cards',
      icon: DocumentArrowUpIcon,
      action: () => console.log('Import cards'),
      description: 'Upload cards from CSV'
    },
    {
      name: 'Manage Labels',
      icon: TagIcon,
      action: () => console.log('Manage labels'),
      description: 'Edit card labels'
    },
    {
      name: 'Archive',
      icon: ArchiveBoxIcon,
      action: () => console.log('View archive'),
      description: 'View archived cards'
    },
    {
      name: 'Print Board',
      icon: PrinterIcon,
      action: () => window.print(),
      description: 'Print current view'
    }
  ];

  const settings = [
    {
      name: 'Toggle Theme',
      icon: theme === 'dark' ? SunIcon : MoonIcon,
      action: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
      description: `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`
    },
    {
      name: 'Notifications',
      icon: BellIcon,
      action: () => console.log('Notifications'),
      description: 'Manage notifications'
    },
    {
      name: 'Settings',
      icon: Cog6ToothIcon,
      action: () => console.log('Settings'),
      description: 'App preferences'
    },
    {
      name: 'Help',
      icon: QuestionMarkCircleIcon,
      action: () => window.dispatchEvent(new CustomEvent('show-help')),
      description: 'Get help and shortcuts'
    }
  ];

  const handleNavigation = (href: string) => {
    window.location.href = href;
    onClose();
  };

  const handleAction = (action: () => void) => {
    action();
    onClose();
  };

  const handleLogout = () => {
    logout();
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 lg:hidden"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Sidebar */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative flex flex-col w-80 h-full bg-white dark:bg-gray-800 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                  <Squares2X2Icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    TaskFlow Pro
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    v1.0.0
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            {/* User Profile */}
            {user && (
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white font-medium">
                      {user.name?.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {user.name}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-6">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                  Navigation
                </h3>
                <div className="space-y-1">
                  {navigation.map((item) => {
                    const Icon = item.icon;
                    return (
                      <motion.button
                        key={item.name}
                        onClick={() => handleNavigation(item.href)}
                        whileTap={{ scale: 0.98 }}
                        className="w-full flex items-center gap-3 px-3 py-3 text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                      >
                        <Icon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                        <div className="flex-1">
                          <div className="font-medium">{item.name}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {item.description}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="p-6 border-t border-gray-200 dark:border-gray-700">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                  Actions
                </h3>
                <div className="space-y-1">
                  {actions.map((item) => {
                    const Icon = item.icon;
                    return (
                      <motion.button
                        key={item.name}
                        onClick={() => handleAction(item.action)}
                        whileTap={{ scale: 0.98 }}
                        className="w-full flex items-center gap-3 px-3 py-3 text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                      >
                        <Icon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                        <div className="flex-1">
                          <div className="font-medium">{item.name}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {item.description}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Settings */}
              <div className="p-6 border-t border-gray-200 dark:border-gray-700">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                  Settings
                </h3>
                <div className="space-y-1">
                  {settings.map((item) => {
                    const Icon = item.icon;
                    return (
                      <motion.button
                        key={item.name}
                        onClick={() => handleAction(item.action)}
                        whileTap={{ scale: 0.98 }}
                        className="w-full flex items-center gap-3 px-3 py-3 text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                      >
                        <Icon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                        <div className="flex-1">
                          <div className="font-medium">{item.name}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {item.description}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-gray-200 dark:border-gray-700">
              <motion.button
                onClick={handleLogout}
                whileTap={{ scale: 0.98 }}
                className="w-full flex items-center gap-3 px-3 py-3 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
              >
                <ArrowRightOnRectangleIcon className="w-5 h-5" />
                <span className="font-medium">Sign Out</span>
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default MobileSidebar;