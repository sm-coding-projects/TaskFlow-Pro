import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArchiveBoxIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowUturnLeftIcon,
  TrashIcon,
  CheckIcon,
  XMarkIcon,
  CalendarDaysIcon,
  UserIcon,
  TagIcon
} from '@heroicons/react/24/outline';
import { Card, User, Label } from '../types';
import { useToastStore } from '../stores/toastStore';
import { VirtualCardList } from './VirtualScrollList';
import { LazyAvatar } from './LazyImage';

interface ArchiveViewProps {
  isOpen: boolean;
  onClose: () => void;
  archivedCards: Card[];
  onRestoreCard: (cardId: string) => Promise<void>;
  onRestoreCards: (cardIds: string[]) => Promise<void>;
  onDeleteCard: (cardId: string) => Promise<void>;
  onDeleteCards: (cardIds: string[]) => Promise<void>;
  users: User[];
  labels: Label[];
}

interface FilterState {
  search: string;
  dateRange: { start: Date | null; end: Date | null };
  assignees: string[];
  priorities: string[];
  labels: string[];
  sortBy: 'archivedDate' | 'title' | 'priority' | 'assignee';
  sortOrder: 'asc' | 'desc';
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  isOpen,
  onClose,
  archivedCards,
  onRestoreCard,
  onRestoreCards,
  onDeleteCard,
  onDeleteCards,
  users,
  labels
}) => {
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    dateRange: { start: null, end: null },
    assignees: [],
    priorities: [],
    labels: [],
    sortBy: 'archivedDate',
    sortOrder: 'desc'
  });

  const { addToast } = useToastStore();

  // Filter and sort cards
  const filteredAndSortedCards = useMemo(() => {
    let filtered = archivedCards.filter(card => {
      // Search filter
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const matchesTitle = card.title.toLowerCase().includes(query);
        const matchesDescription = card.description?.toLowerCase().includes(query) || false;
        if (!matchesTitle && !matchesDescription) return false;
      }

      // Date range filter
      if (filters.dateRange.start || filters.dateRange.end) {
        const cardDate = new Date(card.updatedAt); // Using updatedAt as archived date
        if (filters.dateRange.start && cardDate < filters.dateRange.start) return false;
        if (filters.dateRange.end && cardDate > filters.dateRange.end) return false;
      }

      // Assignee filter
      if (filters.assignees.length > 0) {
        if (!card.assigneeId || !filters.assignees.includes(card.assigneeId)) return false;
      }

      // Priority filter
      if (filters.priorities.length > 0) {
        if (!filters.priorities.includes(card.priority)) return false;
      }

      // Labels filter
      if (filters.labels.length > 0) {
        const cardLabelIds = card.labels?.map(l => l.id) || [];
        const hasMatchingLabel = filters.labels.some(labelId => cardLabelIds.includes(labelId));
        if (!hasMatchingLabel) return false;
      }

      return true;
    });

    // Sort cards
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (filters.sortBy) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'priority':
          const priorityOrder = { 'urgent': 4, 'high': 3, 'medium': 2, 'low': 1 };
          comparison = priorityOrder[a.priority] - priorityOrder[b.priority];
          break;
        case 'assignee':
          const aAssignee = a.assignee?.name || '';
          const bAssignee = b.assignee?.name || '';
          comparison = aAssignee.localeCompare(bAssignee);
          break;
        case 'archivedDate':
        default:
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
      }

      return filters.sortOrder === 'desc' ? -comparison : comparison;
    });

    return filtered;
  }, [archivedCards, filters]);

  // Handle card selection
  const toggleCardSelection = (cardId: string) => {
    const newSelection = new Set(selectedCards);
    if (newSelection.has(cardId)) {
      newSelection.delete(cardId);
    } else {
      newSelection.add(cardId);
    }
    setSelectedCards(newSelection);
  };

  const selectAllCards = () => {
    setSelectedCards(new Set(filteredAndSortedCards.map(card => card.id)));
  };

  const clearSelection = () => {
    setSelectedCards(new Set());
    setIsSelectionMode(false);
  };

  // Bulk actions
  const handleBulkRestore = async () => {
    if (selectedCards.size === 0) return;

    setIsProcessing(true);
    try {
      await onRestoreCards([...selectedCards]);
      addToast(`Restored ${selectedCards.size} cards`, 'success');
      clearSelection();
    } catch (error) {
      addToast('Failed to restore cards', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedCards.size === 0) return;

    if (!confirm(`Permanently delete ${selectedCards.size} cards? This action cannot be undone.`)) {
      return;
    }

    setIsProcessing(true);
    try {
      await onDeleteCards([...selectedCards]);
      addToast(`Deleted ${selectedCards.size} cards permanently`, 'success');
      clearSelection();
    } catch (error) {
      addToast('Failed to delete cards', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Single card actions
  const handleRestoreCard = async (cardId: string) => {
    try {
      await onRestoreCard(cardId);
      addToast('Card restored', 'success');
    } catch (error) {
      addToast('Failed to restore card', 'error');
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    if (!confirm('Permanently delete this card? This action cannot be undone.')) {
      return;
    }

    try {
      await onDeleteCard(cardId);
      addToast('Card deleted permanently', 'success');
    } catch (error) {
      addToast('Failed to delete card', 'error');
    }
  };

  // Render archived card
  const renderArchivedCard = (card: Card, index: number, measureRef: (el: HTMLElement | null) => void) => {
    const isSelected = selectedCards.has(card.id);

    return (
      <motion.div
        ref={measureRef}
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.02 }}
        className={`p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg mb-3 transition-all ${
          isSelected ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'hover:shadow-md'
        }`}
        onClick={() => isSelectionMode && toggleCardSelection(card.id)}
      >
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            {/* Header */}
            <div className="flex items-start gap-3">
              {isSelectionMode && (
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleCardSelection(card.id)}
                  className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
              )}

              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {card.title}
                </h3>
                {card.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                    {card.description}
                  </p>
                )}
              </div>
            </div>

            {/* Metadata */}
            <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 dark:text-gray-400">
              <div className="flex items-center gap-1">
                <CalendarDaysIcon className="w-3 h-3" />
                Archived {new Date(card.updatedAt).toLocaleDateString()}
              </div>

              {card.assignee && (
                <div className="flex items-center gap-1">
                  <UserIcon className="w-3 h-3" />
                  {card.assignee.name}
                </div>
              )}

              <div className="flex items-center gap-1">
                <span className={`inline-block w-2 h-2 rounded-full ${
                  card.priority === 'urgent' ? 'bg-red-500' :
                  card.priority === 'high' ? 'bg-orange-500' :
                  card.priority === 'medium' ? 'bg-yellow-500' :
                  'bg-green-500'
                }`} />
                {card.priority}
              </div>
            </div>

            {/* Labels */}
            {card.labels && card.labels.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {card.labels.map((label) => (
                  <span
                    key={label.id}
                    className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: `${label.color}20`,
                      color: label.color
                    }}
                  >
                    {label.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          {!isSelectionMode && (
            <div className="flex items-center gap-1 ml-3">
              <button
                onClick={() => handleRestoreCard(card.id)}
                className="p-1.5 text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300 transition-colors"
                title="Restore card"
              >
                <ArrowUturnLeftIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDeleteCard(card.id)}
                className="p-1.5 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                title="Delete permanently"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

          <motion.div
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            className="relative bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                  <ArchiveBoxIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Archive
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {filteredAndSortedCards.length} archived card{filteredAndSortedCards.length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isSelectionMode && (
                  <>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {selectedCards.size} selected
                    </span>
                    <button
                      onClick={handleBulkRestore}
                      disabled={selectedCards.size === 0 || isProcessing}
                      className="flex items-center gap-1 px-3 py-1.5 bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white rounded-lg text-sm transition-colors"
                    >
                      <ArrowUturnLeftIcon className="w-4 h-4" />
                      Restore
                    </button>
                    <button
                      onClick={handleBulkDelete}
                      disabled={selectedCards.size === 0 || isProcessing}
                      className="flex items-center gap-1 px-3 py-1.5 bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white rounded-lg text-sm transition-colors"
                    >
                      <TrashIcon className="w-4 h-4" />
                      Delete
                    </button>
                    <button
                      onClick={clearSelection}
                      className="p-1.5 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  </>
                )}

                <button
                  onClick={() => setIsSelectionMode(!isSelectionMode)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    isSelectionMode
                      ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {isSelectionMode ? 'Cancel' : 'Select'}
                </button>

                <button
                  onClick={onClose}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  <XMarkIcon className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Search and Filters */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-3">
              <div className="flex gap-3">
                {/* Search */}
                <div className="relative flex-1">
                  <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search archived cards..."
                    value={filters.search}
                    onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                    className="w-full pl-9 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Filters Toggle */}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                    showFilters
                      ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <FunnelIcon className="w-4 h-4" />
                  Filters
                </button>

                {/* Sort */}
                <select
                  value={`${filters.sortBy}-${filters.sortOrder}`}
                  onChange={(e) => {
                    const [sortBy, sortOrder] = e.target.value.split('-') as [typeof filters.sortBy, typeof filters.sortOrder];
                    setFilters(prev => ({ ...prev, sortBy, sortOrder }));
                  }}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="archivedDate-desc">Newest First</option>
                  <option value="archivedDate-asc">Oldest First</option>
                  <option value="title-asc">Title A-Z</option>
                  <option value="title-desc">Title Z-A</option>
                  <option value="priority-desc">High Priority First</option>
                  <option value="priority-asc">Low Priority First</option>
                </select>
              </div>

              {/* Advanced Filters */}
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-3 border-t border-gray-200 dark:border-gray-700"
                >
                  {/* Date Range */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Archived Date Range
                    </label>
                    <div className="space-y-1">
                      <input
                        type="date"
                        value={filters.dateRange.start?.toISOString().split('T')[0] || ''}
                        onChange={(e) => setFilters(prev => ({
                          ...prev,
                          dateRange: { ...prev.dateRange, start: e.target.value ? new Date(e.target.value) : null }
                        }))}
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-xs bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      />
                      <input
                        type="date"
                        value={filters.dateRange.end?.toISOString().split('T')[0] || ''}
                        onChange={(e) => setFilters(prev => ({
                          ...prev,
                          dateRange: { ...prev.dateRange, end: e.target.value ? new Date(e.target.value) : null }
                        }))}
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-xs bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Assignees */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Assignees
                    </label>
                    <div className="space-y-1 max-h-20 overflow-y-auto">
                      {users.map((user) => (
                        <label key={user.id} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={filters.assignees.includes(user.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFilters(prev => ({ ...prev, assignees: [...prev.assignees, user.id] }));
                              } else {
                                setFilters(prev => ({ ...prev, assignees: prev.assignees.filter(id => id !== user.id) }));
                              }
                            }}
                            className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <span className="text-xs text-gray-700 dark:text-gray-300">{user.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Priority */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Priority
                    </label>
                    <div className="space-y-1">
                      {['urgent', 'high', 'medium', 'low'].map((priority) => (
                        <label key={priority} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={filters.priorities.includes(priority)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFilters(prev => ({ ...prev, priorities: [...prev.priorities, priority] }));
                              } else {
                                setFilters(prev => ({ ...prev, priorities: prev.priorities.filter(p => p !== priority) }));
                              }
                            }}
                            className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <span className="text-xs text-gray-700 dark:text-gray-300 capitalize">{priority}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Labels */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Labels
                    </label>
                    <div className="space-y-1 max-h-20 overflow-y-auto">
                      {labels.map((label) => (
                        <label key={label.id} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={filters.labels.includes(label.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFilters(prev => ({ ...prev, labels: [...prev.labels, label.id] }));
                              } else {
                                setFilters(prev => ({ ...prev, labels: prev.labels.filter(id => id !== label.id) }));
                              }
                            }}
                            className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <span className="text-xs text-gray-700 dark:text-gray-300">{label.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Bulk Actions */}
              {isSelectionMode && filteredAndSortedCards.length > 0 && (
                <div className="flex gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                  <button
                    onClick={selectAllCards}
                    className="text-xs text-blue-600 hover:text-blue-500 dark:text-blue-400"
                  >
                    Select All ({filteredAndSortedCards.length})
                  </button>
                  {selectedCards.size > 0 && (
                    <button
                      onClick={clearSelection}
                      className="text-xs text-gray-600 hover:text-gray-500 dark:text-gray-400"
                    >
                      Clear Selection
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Cards List */}
            <div className="flex-1 overflow-hidden">
              {filteredAndSortedCards.length === 0 ? (
                <div className="flex items-center justify-center h-96">
                  <div className="text-center">
                    <ArchiveBoxIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                      {archivedCards.length === 0 ? 'No archived cards' : 'No cards match your filters'}
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400">
                      {archivedCards.length === 0
                        ? 'Cards you archive will appear here.'
                        : 'Try adjusting your search or filters.'
                      }
                    </p>
                  </div>
                </div>
              ) : (
                <VirtualCardList
                  cards={filteredAndSortedCards}
                  renderCard={renderArchivedCard}
                  containerHeight={400}
                  estimateCardHeight={120}
                  className="p-4"
                />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};