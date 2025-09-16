import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Fuse from 'fuse.js';
import {
  MagnifyingGlassIcon,
  PlusIcon,
  ArrowsUpDownIcon,
  EyeIcon,
  MoonIcon,
  SunIcon,
  ArrowDownTrayIcon,
  ChartBarIcon,
  Squares2X2Icon,
  QuestionMarkCircleIcon,
  CommandLineIcon,
  ArrowRightIcon,
  ClockIcon,
  BoltIcon,
  Squares2X2Icon as LayoutIcon,
  DocumentTextIcon,
  Cog6ToothIcon,
  UserIcon,
  FunnelIcon,
  TagIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { useBoardStore } from '../stores/boardStore';
import { useThemeStore } from '../stores/themeStore';
import { useIsMobile } from '../hooks/useMobileGestures';
import BottomSheet from './BottomSheet';

interface CommandItem {
  id: string;
  name: string;
  description: string;
  category: 'quick' | 'navigation' | 'create' | 'view' | 'settings';
  icon: React.ElementType;
  shortcut?: string;
  action: () => void;
}

interface MobileCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileCommandPalette: React.FC<MobileCommandPaletteProps> = ({ isOpen, onClose }) => {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentCommands, setRecentCommands] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const { theme, setTheme } = useThemeStore();
  const { createCard, columns } = useBoardStore();
  const isMobile = useIsMobile();

  const commands: CommandItem[] = useMemo(() => [
    // Quick actions
    {
      id: 'new-card',
      name: 'New Card',
      description: 'Create a new card in the first column',
      category: 'quick',
      icon: PlusIcon,
      shortcut: 'N',
      action: () => {
        const firstColumn = columns[0];
        if (firstColumn) {
          createCard({
            title: 'New Card',
            description: '',
            columnId: firstColumn.id,
            priority: 'medium',
            assigneeId: null,
          });
        }
        onClose();
      }
    },
    {
      id: 'toggle-theme',
      name: 'Toggle Theme',
      description: `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`,
      category: 'quick',
      icon: theme === 'dark' ? SunIcon : MoonIcon,
      shortcut: 'T',
      action: () => {
        setTheme(theme === 'dark' ? 'light' : 'dark');
        onClose();
      }
    },

    // Navigation
    {
      id: 'go-board',
      name: 'Go to Board',
      description: 'Navigate to the main board view',
      category: 'navigation',
      icon: Squares2X2Icon,
      shortcut: 'G B',
      action: () => {
        window.location.hash = '#board';
        onClose();
      }
    },
    {
      id: 'go-analytics',
      name: 'Go to Analytics',
      description: 'View board analytics and insights',
      category: 'navigation',
      icon: ChartBarIcon,
      shortcut: 'G A',
      action: () => {
        window.location.hash = '#analytics';
        onClose();
      }
    },

    // Create actions
    {
      id: 'new-todo',
      name: 'New Todo Card',
      description: 'Create a card in To Do column',
      category: 'create',
      icon: PlusIcon,
      action: () => {
        const todoColumn = columns.find(c => c.title === 'To Do');
        if (todoColumn) {
          createCard({
            title: 'New Todo',
            description: '',
            columnId: todoColumn.id,
            priority: 'medium',
            assigneeId: null,
          });
        }
        onClose();
      }
    },
    {
      id: 'new-urgent',
      name: 'New Urgent Card',
      description: 'Create an urgent priority card',
      category: 'create',
      icon: ExclamationTriangleIcon,
      action: () => {
        const firstColumn = columns[0];
        if (firstColumn) {
          createCard({
            title: 'Urgent Task',
            description: '',
            columnId: firstColumn.id,
            priority: 'urgent',
            assigneeId: null,
          });
        }
        onClose();
      }
    },

    // View actions
    {
      id: 'focus-search',
      name: 'Focus Search',
      description: 'Focus the search input',
      category: 'view',
      icon: MagnifyingGlassIcon,
      shortcut: '/',
      action: () => {
        const searchInput = document.querySelector('#board-search') as HTMLInputElement;
        searchInput?.focus();
        onClose();
      }
    },
    {
      id: 'show-help',
      name: 'Show Help',
      description: 'Open the help modal',
      category: 'view',
      icon: QuestionMarkCircleIcon,
      shortcut: '?',
      action: () => {
        window.dispatchEvent(new CustomEvent('show-help'));
        onClose();
      }
    },

    // Settings
    {
      id: 'manage-labels',
      name: 'Manage Labels',
      description: 'Open label management',
      category: 'settings',
      icon: TagIcon,
      action: () => {
        // Trigger label manager
        onClose();
      }
    }
  ], [columns, createCard, theme, setTheme, onClose]);

  const fuse = useMemo(() => new Fuse(commands, {
    keys: ['name', 'description'],
    threshold: 0.3,
  }), [commands]);

  const filteredCommands = useMemo(() => {
    if (!search) {
      return activeCategory
        ? commands.filter(cmd => cmd.category === activeCategory)
        : commands;
    }
    return fuse.search(search).map(result => result.item);
  }, [search, commands, fuse, activeCategory]);

  const categories = useMemo(() => {
    const cats = [...new Set(commands.map(cmd => cmd.category))];
    return cats.map(cat => ({
      id: cat,
      name: cat.charAt(0).toUpperCase() + cat.slice(1),
      count: commands.filter(cmd => cmd.category === cat).length
    }));
  }, [commands]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredCommands]);

  const executeCommand = (command: CommandItem) => {
    // Add to recent commands
    setRecentCommands(prev => {
      const newRecent = [command.id, ...prev.filter(id => id !== command.id)].slice(0, 5);
      localStorage.setItem('recentCommands', JSON.stringify(newRecent));
      return newRecent;
    });

    command.action();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % filteredCommands.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length);
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          executeCommand(filteredCommands[selectedIndex]);
        }
        break;
      case 'Escape':
        onClose();
        break;
    }
  };

  const CommandList = () => (
    <div className="flex flex-col h-full">
      {/* Search Input */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command or search..."
            className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-700 border-0 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Categories (Mobile only) */}
      {isMobile && !search && (
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveCategory(null)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                !activeCategory
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              All
            </button>
            {categories.map(category => (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.id)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  activeCategory === category.id
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                {category.name} ({category.count})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Commands List */}
      <div ref={listRef} className="flex-1 overflow-auto">
        {filteredCommands.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            <MagnifyingGlassIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No commands found</p>
            <p className="text-sm mt-1">Try a different search term</p>
          </div>
        ) : (
          <div className="p-2">
            {filteredCommands.map((command, index) => {
              const Icon = command.icon;
              const isSelected = index === selectedIndex;

              return (
                <motion.button
                  key={command.id}
                  onClick={() => executeCommand(command)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
                    isSelected
                      ? 'bg-blue-500 text-white'
                      : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-white'
                  }`}
                  whileTap={{ scale: 0.98 }}
                >
                  <Icon className={`w-5 h-5 ${isSelected ? 'text-white' : 'text-gray-500 dark:text-gray-400'}`} />

                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{command.name}</div>
                    <div className={`text-sm truncate ${
                      isSelected ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
                    }`}>
                      {command.description}
                    </div>
                  </div>

                  {command.shortcut && !isMobile && (
                    <div className={`px-2 py-1 rounded text-xs font-mono ${
                      isSelected
                        ? 'bg-blue-400 text-white'
                        : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
                    }`}>
                      {command.shortcut}
                    </div>
                  )}

                  {isMobile && (
                    <ArrowRightIcon className={`w-4 h-4 ${
                      isSelected ? 'text-white' : 'text-gray-400'
                    }`} />
                  )}
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer (Desktop only) */}
      {!isMobile && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <ArrowsUpDownIcon className="w-3 h-3" />
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <CommandLineIcon className="w-3 h-3" />
                Enter to select
              </span>
            </div>
            <span>ESC to close</span>
          </div>
        </div>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <BottomSheet
        isOpen={isOpen}
        onClose={onClose}
        title="Command Palette"
        height="full"
        showHandle={true}
      >
        <CommandList />
      </BottomSheet>
    );
  }

  // Desktop modal
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4"
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

          <motion.div
            initial={{ scale: 0.95, y: -20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: -20 }}
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-2xl max-h-96 overflow-hidden"
          >
            <CommandList />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};