import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Fuse from 'fuse.js';
import {
  Search,
  Plus,
  Move,
  Eye,
  Moon,
  Sun,
  Download,
  BarChart3,
  Columns,
  HelpCircle,
  Command,
  ArrowRight,
  Clock,
  Zap,
  Layout,
  FileText,
  Settings,
  User,
  Filter,
  Tag,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { useBoardStore } from '../stores/boardStore';
import { useThemeStore } from '../stores/themeStore';

interface CommandItem {
  id: string;
  name: string;
  description: string;
  category: 'quick' | 'navigation' | 'create' | 'view' | 'settings';
  icon: React.ElementType;
  shortcut?: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentCommands, setRecentCommands] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const { columns, createCard, searchCards } = useBoardStore();
  const { theme, toggleTheme } = useThemeStore();

  const commands: CommandItem[] = useMemo(() => [
    // Quick Actions
    {
      id: 'new-card',
      name: 'New Card',
      description: 'Create a new card in the current column',
      category: 'quick',
      icon: Plus,
      shortcut: 'C',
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
      },
    },
    {
      id: 'search-cards',
      name: 'Search Cards',
      description: 'Search through all cards',
      category: 'quick',
      icon: Search,
      shortcut: '⌘/',
      action: () => {
        searchCards('');
        onClose();
      },
    },
    {
      id: 'toggle-theme',
      name: theme === 'dark' ? 'Light Mode' : 'Dark Mode',
      description: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
      category: 'quick',
      icon: theme === 'dark' ? Sun : Moon,
      shortcut: '⌘T',
      action: () => {
        toggleTheme();
        onClose();
      },
    },

    // Navigation
    {
      id: 'go-to-board',
      name: 'Go to Board',
      description: 'Navigate to the main board view',
      category: 'navigation',
      icon: Layout,
      shortcut: 'G B',
      action: () => {
        window.location.hash = '#board';
        onClose();
      },
    },
    {
      id: 'go-to-analytics',
      name: 'Go to Analytics',
      description: 'View project analytics and metrics',
      category: 'navigation',
      icon: BarChart3,
      shortcut: 'G A',
      action: () => {
        window.location.href = '/analytics';
        onClose();
      },
    },
    {
      id: 'jump-to-todo',
      name: 'Jump to To Do',
      description: 'Focus on To Do column',
      category: 'navigation',
      icon: Columns,
      shortcut: '1',
      action: () => {
        document.getElementById('column-todo')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    },
    {
      id: 'jump-to-progress',
      name: 'Jump to In Progress',
      description: 'Focus on In Progress column',
      category: 'navigation',
      icon: Columns,
      shortcut: '2',
      action: () => {
        document.getElementById('column-progress')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    },
    {
      id: 'jump-to-review',
      name: 'Jump to In Review',
      description: 'Focus on In Review column',
      category: 'navigation',
      icon: Columns,
      shortcut: '3',
      action: () => {
        document.getElementById('column-review')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    },
    {
      id: 'jump-to-done',
      name: 'Jump to Done',
      description: 'Focus on Done column',
      category: 'navigation',
      icon: Columns,
      shortcut: '4',
      action: () => {
        document.getElementById('column-done')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    },

    // Create
    {
      id: 'create-urgent-card',
      name: 'Create Urgent Card',
      description: 'Create a new high-priority card',
      category: 'create',
      icon: AlertCircle,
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
      },
    },
    {
      id: 'create-task-list',
      name: 'Create Task List',
      description: 'Create a card with a checklist',
      category: 'create',
      icon: CheckCircle,
      action: () => {
        const firstColumn = columns[0];
        if (firstColumn) {
          createCard({
            title: 'Task List',
            description: '- [ ] Task 1\n- [ ] Task 2\n- [ ] Task 3',
            columnId: firstColumn.id,
            priority: 'medium',
            assigneeId: null,
          });
        }
        onClose();
      },
    },

    // View
    {
      id: 'view-my-cards',
      name: 'View My Cards',
      description: 'Filter cards assigned to me',
      category: 'view',
      icon: User,
      action: () => {
        searchCards('@me');
        onClose();
      },
    },
    {
      id: 'view-urgent',
      name: 'View Urgent Cards',
      description: 'Show only urgent priority cards',
      category: 'view',
      icon: Zap,
      action: () => {
        searchCards('priority:urgent');
        onClose();
      },
    },
    {
      id: 'view-recent',
      name: 'View Recent Activity',
      description: 'Show recently updated cards',
      category: 'view',
      icon: Clock,
      action: () => {
        searchCards('recent:7d');
        onClose();
      },
    },
    {
      id: 'export-data',
      name: 'Export Data',
      description: 'Export board data to CSV',
      category: 'view',
      icon: Download,
      action: () => {
        console.log('Exporting data...');
        onClose();
      },
    },

    // Settings
    {
      id: 'show-help',
      name: 'Keyboard Shortcuts',
      description: 'Show all keyboard shortcuts',
      category: 'settings',
      icon: HelpCircle,
      shortcut: '?',
      action: () => {
        window.dispatchEvent(new CustomEvent('show-help'));
        onClose();
      },
    },
    {
      id: 'preferences',
      name: 'Preferences',
      description: 'Open application preferences',
      category: 'settings',
      icon: Settings,
      action: () => {
        window.location.hash = '#settings';
        onClose();
      },
    },
  ], [columns, createCard, searchCards, theme, toggleTheme, onClose]);

  // Load recent commands from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('recentCommands');
    if (stored) {
      setRecentCommands(JSON.parse(stored));
    }
  }, []);

  // Initialize Fuse.js for fuzzy search
  const fuse = useMemo(() => {
    return new Fuse(commands, {
      keys: ['name', 'description', 'category'],
      threshold: 0.3,
      includeScore: true,
    });
  }, [commands]);

  // Filter and sort commands
  const filteredCommands = useMemo(() => {
    if (!search) {
      // Show recent commands at top when no search
      const recentItems = recentCommands
        .map(id => commands.find(cmd => cmd.id === id))
        .filter(Boolean) as CommandItem[];

      const otherItems = commands.filter(
        cmd => !recentCommands.includes(cmd.id)
      );

      return [...recentItems, ...otherItems];
    }

    return fuse.search(search).map(result => result.item);
  }, [search, commands, fuse, recentCommands]);

  // Group commands by category
  const groupedCommands = useMemo(() => {
    const groups: Record<string, CommandItem[]> = {
      recent: [],
      quick: [],
      navigation: [],
      create: [],
      view: [],
      settings: [],
    };

    if (!search && recentCommands.length > 0) {
      groups.recent = recentCommands
        .slice(0, 3)
        .map(id => commands.find(cmd => cmd.id === id))
        .filter(Boolean) as CommandItem[];
    }

    filteredCommands.forEach(cmd => {
      if (!groups.recent.find(c => c.id === cmd.id)) {
        groups[cmd.category].push(cmd);
      }
    });

    return groups;
  }, [filteredCommands, recentCommands, search, commands]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex(prev =>
            prev < filteredCommands.length - 1 ? prev + 1 : 0
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(prev =>
            prev > 0 ? prev - 1 : filteredCommands.length - 1
          );
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredCommands[selectedIndex]) {
            executeCommand(filteredCommands[selectedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, filteredCommands, onClose]);

  // Auto-scroll to selected item
  useEffect(() => {
    if (listRef.current) {
      const selectedElement = listRef.current.querySelector(
        `[data-index="${selectedIndex}"]`
      );
      selectedElement?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      setSearch('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const executeCommand = (command: CommandItem) => {
    // Update recent commands
    const updated = [
      command.id,
      ...recentCommands.filter(id => id !== command.id)
    ].slice(0, 5);

    setRecentCommands(updated);
    localStorage.setItem('recentCommands', JSON.stringify(updated));

    // Execute command action
    command.action();
  };

  const categoryLabels = {
    recent: 'Recent',
    quick: 'Quick Actions',
    navigation: 'Navigation',
    create: 'Create',
    view: 'View',
    settings: 'Settings',
  };

  const categoryIcons = {
    recent: Clock,
    quick: Zap,
    navigation: ArrowRight,
    create: Plus,
    view: Eye,
    settings: Settings,
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Command Palette */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.15 }}
            className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-2xl z-50"
          >
            <div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              {/* Search Input */}
              <div className="flex items-center px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <Search className="w-5 h-5 text-gray-400 mr-3" />
                <input
                  ref={inputRef}
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setSelectedIndex(0);
                  }}
                  placeholder="Type a command or search..."
                  className="flex-1 bg-transparent outline-none text-gray-900 dark:text-gray-100 placeholder-gray-500"
                />
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">↑↓</kbd>
                  <span>Navigate</span>
                  <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">↵</kbd>
                  <span>Select</span>
                  <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">ESC</kbd>
                  <span>Close</span>
                </div>
              </div>

              {/* Commands List */}
              <div ref={listRef} className="max-h-96 overflow-y-auto">
                {Object.entries(groupedCommands).map(([category, items]) => {
                  if (items.length === 0) return null;

                  const CategoryIcon = categoryIcons[category as keyof typeof categoryIcons];
                  let cmdIndex = -1;

                  return (
                    <div key={category}>
                      <div className="px-6 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-2">
                        <CategoryIcon className="w-3 h-3" />
                        {categoryLabels[category as keyof typeof categoryLabels]}
                      </div>
                      {items.map((command) => {
                        cmdIndex++;
                        const globalIndex = filteredCommands.findIndex(
                          c => c.id === command.id
                        );
                        const isSelected = globalIndex === selectedIndex;
                        const Icon = command.icon;

                        return (
                          <button
                            key={command.id}
                            data-index={globalIndex}
                            onClick={() => executeCommand(command)}
                            onMouseEnter={() => setSelectedIndex(globalIndex)}
                            className={`w-full px-6 py-3 flex items-center gap-3 transition-colors ${
                              isSelected
                                ? 'bg-blue-50 dark:bg-blue-900/30'
                                : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                            }`}
                          >
                            <Icon className={`w-5 h-5 ${
                              isSelected
                                ? 'text-blue-600 dark:text-blue-400'
                                : 'text-gray-400 dark:text-gray-500'
                            }`} />
                            <div className="flex-1 text-left">
                              <div className={`font-medium ${
                                isSelected
                                  ? 'text-blue-900 dark:text-blue-100'
                                  : 'text-gray-900 dark:text-gray-100'
                              }`}>
                                {command.name}
                              </div>
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                {command.description}
                              </div>
                            </div>
                            {command.shortcut && (
                              <kbd className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded">
                                {command.shortcut}
                              </kbd>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}

                {filteredCommands.length === 0 && (
                  <div className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                    <Command className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No commands found</p>
                    <p className="text-sm mt-1">Try a different search term</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};