import React, { useState, useEffect, useRef } from 'react';
import { Search, Filter, X, Calendar, Users, Tag, AlertCircle, Save, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';

interface Label {
  id: string;
  name: string;
  color: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

interface FilterBarProps {
  onFiltersChange: (filters: FilterState) => void;
  boardId: string;
}

export interface FilterState {
  search: string;
  assignees: string[];
  priorities: string[];
  labels: string[];
  dateRange: {
    start: Date | null;
    end: Date | null;
  };
  savedViewName?: string;
}

const PRIORITIES = [
  { value: 'low', label: 'Low', color: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300' },
  { value: 'medium', label: 'Medium', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' },
  { value: 'high', label: 'High', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300' },
  { value: 'urgent', label: 'Urgent', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300' }
];

export default function FilterBar({ onFiltersChange, boardId }: FilterBarProps) {
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    assignees: [],
    priorities: [],
    labels: [],
    dateRange: { start: null, end: null }
  });

  const [labels, setLabels] = useState<Label[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [savedViews, setSavedViews] = useState<{ name: string; filters: FilterState }[]>([]);
  const [showSaveView, setShowSaveView] = useState(false);
  const [viewName, setViewName] = useState('');
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchLabels();
    fetchUsers();
    loadSavedViews();
    loadRecentSearches();
  }, [boardId]);

  useEffect(() => {
    onFiltersChange(filters);
  }, [filters]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchLabels = async () => {
    try {
      const response = await fetch(`/api/boards/${boardId}/labels`);
      const data = await response.json();
      if (data.success) {
        setLabels(data.labels);
      }
    } catch (error) {
      console.error('Failed to fetch labels:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/users');
      const data = await response.json();
      if (data.success) {
        setUsers(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const loadSavedViews = () => {
    const saved = localStorage.getItem(`board-${boardId}-views`);
    if (saved) {
      setSavedViews(JSON.parse(saved));
    }
  };

  const loadRecentSearches = () => {
    const recent = localStorage.getItem(`board-${boardId}-recent-searches`);
    if (recent) {
      setRecentSearches(JSON.parse(recent));
    }
  };

  const saveView = () => {
    if (!viewName.trim()) return;

    const newView = { name: viewName, filters: { ...filters } };
    const updatedViews = [...savedViews, newView];
    setSavedViews(updatedViews);
    localStorage.setItem(`board-${boardId}-views`, JSON.stringify(updatedViews));
    setShowSaveView(false);
    setViewName('');
  };

  const loadView = (view: { name: string; filters: FilterState }) => {
    setFilters(view.filters);
  };

  const deleteView = (viewName: string) => {
    const updatedViews = savedViews.filter(v => v.name !== viewName);
    setSavedViews(updatedViews);
    localStorage.setItem(`board-${boardId}-views`, JSON.stringify(updatedViews));
  };

  const handleSearch = (value: string) => {
    setFilters({ ...filters, search: value });

    if (value && !recentSearches.includes(value)) {
      const updatedSearches = [value, ...recentSearches.slice(0, 9)];
      setRecentSearches(updatedSearches);
      localStorage.setItem(`board-${boardId}-recent-searches`, JSON.stringify(updatedSearches));
    }
  };

  const toggleFilter = (type: 'assignees' | 'priorities' | 'labels', value: string) => {
    const current = filters[type];
    const updated = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value];
    setFilters({ ...filters, [type]: updated });
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      assignees: [],
      priorities: [],
      labels: [],
      dateRange: { start: null, end: null }
    });
  };

  const activeFilterCount =
    filters.assignees.length +
    filters.priorities.length +
    filters.labels.length +
    (filters.dateRange.start ? 1 : 0) +
    (filters.search ? 1 : 0);

  return (
    <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4" ref={dropdownRef}>
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={filters.search}
              onChange={e => handleSearch(e.target.value)}
              onFocus={() => setActiveDropdown('search')}
              placeholder="Search cards by title, description, or comments..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {filters.search && (
              <button
                onClick={() => handleSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" />
              </button>
            )}
          </div>

          {activeDropdown === 'search' && recentSearches.length > 0 && (
            <div className="absolute top-full mt-2 w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-20">
              <div className="p-2">
                <div className="text-xs text-gray-500 dark:text-gray-400 px-2 py-1">Recent Searches</div>
                {recentSearches.map(search => (
                  <button
                    key={search}
                    onClick={() => {
                      handleSearch(search);
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left px-2 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-sm text-gray-700 dark:text-gray-300"
                  >
                    {search}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setActiveDropdown(activeDropdown === 'assignees' ? null : 'assignees')}
              className={`px-3 py-2 rounded-lg border transition-colors flex items-center gap-2 ${
                filters.assignees.length > 0
                  ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-900/20 dark:border-blue-700 dark:text-blue-400'
                  : 'bg-gray-50 border-gray-300 text-gray-700 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300'
              }`}
            >
              <Users className="w-4 h-4" />
              Assignees
              {filters.assignees.length > 0 && (
                <span className="bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                  {filters.assignees.length}
                </span>
              )}
              <ChevronDown className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {activeDropdown === 'assignees' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full mt-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-3 z-20 min-w-[200px]"
                >
                  {users.map(user => (
                    <label
                      key={user.id}
                      className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={filters.assignees.includes(user.id)}
                        onChange={() => toggleFilter('assignees', user.id)}
                        className="rounded border-gray-300 dark:border-gray-600 text-blue-500"
                      />
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium"
                        style={{ backgroundColor: user.avatarColor }}
                      >
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm text-gray-700 dark:text-gray-300">{user.name}</span>
                    </label>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button
              onClick={() => setActiveDropdown(activeDropdown === 'priorities' ? null : 'priorities')}
              className={`px-3 py-2 rounded-lg border transition-colors flex items-center gap-2 ${
                filters.priorities.length > 0
                  ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-900/20 dark:border-blue-700 dark:text-blue-400'
                  : 'bg-gray-50 border-gray-300 text-gray-700 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300'
              }`}
            >
              <AlertCircle className="w-4 h-4" />
              Priority
              {filters.priorities.length > 0 && (
                <span className="bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                  {filters.priorities.length}
                </span>
              )}
              <ChevronDown className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {activeDropdown === 'priorities' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full mt-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-3 z-20 min-w-[200px]"
                >
                  {PRIORITIES.map(priority => (
                    <label
                      key={priority.value}
                      className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={filters.priorities.includes(priority.value)}
                        onChange={() => toggleFilter('priorities', priority.value)}
                        className="rounded border-gray-300 dark:border-gray-600 text-blue-500"
                      />
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${priority.color}`}>
                        {priority.label}
                      </span>
                    </label>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button
              onClick={() => setActiveDropdown(activeDropdown === 'labels' ? null : 'labels')}
              className={`px-3 py-2 rounded-lg border transition-colors flex items-center gap-2 ${
                filters.labels.length > 0
                  ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-900/20 dark:border-blue-700 dark:text-blue-400'
                  : 'bg-gray-50 border-gray-300 text-gray-700 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300'
              }`}
            >
              <Tag className="w-4 h-4" />
              Labels
              {filters.labels.length > 0 && (
                <span className="bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                  {filters.labels.length}
                </span>
              )}
              <ChevronDown className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {activeDropdown === 'labels' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full mt-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-3 z-20 min-w-[200px]"
                >
                  {labels.map(label => (
                    <label
                      key={label.id}
                      className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={filters.labels.includes(label.id)}
                        onChange={() => toggleFilter('labels', label.id)}
                        className="rounded border-gray-300 dark:border-gray-600 text-blue-500"
                      />
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: label.color }}
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{label.name}</span>
                    </label>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button
              onClick={() => setActiveDropdown(activeDropdown === 'date' ? null : 'date')}
              className={`px-3 py-2 rounded-lg border transition-colors flex items-center gap-2 ${
                filters.dateRange.start
                  ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-900/20 dark:border-blue-700 dark:text-blue-400'
                  : 'bg-gray-50 border-gray-300 text-gray-700 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300'
              }`}
            >
              <Calendar className="w-4 h-4" />
              Date
              <ChevronDown className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {activeDropdown === 'date' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full mt-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-3 z-20"
                >
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">From</label>
                      <input
                        type="date"
                        value={filters.dateRange.start ? format(filters.dateRange.start, 'yyyy-MM-dd') : ''}
                        onChange={e => setFilters({
                          ...filters,
                          dateRange: {
                            ...filters.dateRange,
                            start: e.target.value ? new Date(e.target.value) : null
                          }
                        })}
                        className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">To</label>
                      <input
                        type="date"
                        value={filters.dateRange.end ? format(filters.dateRange.end, 'yyyy-MM-dd') : ''}
                        onChange={e => setFilters({
                          ...filters,
                          dateRange: {
                            ...filters.dateRange,
                            end: e.target.value ? new Date(e.target.value) : null
                          }
                        })}
                        className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center gap-2"
            >
              Clear all
              <span className="bg-gray-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                {activeFilterCount}
              </span>
            </button>
          )}

          <button
            onClick={() => setShowSaveView(true)}
            className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save View
          </button>
        </div>
      </div>

      {savedViews.length > 0 && (
        <div className="mt-4 flex items-center gap-2">
          <span className="text-sm text-gray-600 dark:text-gray-400">Saved views:</span>
          {savedViews.map(view => (
            <div key={view.name} className="flex items-center gap-1">
              <button
                onClick={() => loadView(view)}
                className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-sm"
              >
                {view.name}
              </button>
              <button
                onClick={() => deleteView(view.name)}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
              >
                <X className="w-3 h-3 text-gray-500 dark:text-gray-400" />
              </button>
            </div>
          ))}
        </div>
      )}

      {showSaveView && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowSaveView(false)}
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.9 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Save Current View</h3>
            <input
              type="text"
              value={viewName}
              onChange={e => setViewName(e.target.value)}
              placeholder="View name..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white mb-4"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowSaveView(false)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveView}
                disabled={!viewName.trim()}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Save
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}