import React, { useEffect, useState, useCallback } from 'react';
import { DragDropContext, DropResult } from 'react-beautiful-dnd';
import { motion, AnimatePresence } from 'framer-motion';
import { useMobileGestures, useIsMobile } from '../hooks/useMobileGestures';
import Column from './Column';
import MobileColumn from './MobileColumn';
import CardModal from './CardModal';
import FilterBar, { FilterState } from './FilterBar';
import LabelManager from './LabelManager';
import { ActivityFeed } from './ActivityFeed';
import { PresenceIndicators } from './PresenceIndicators';
import { useBoardStore } from '../stores/boardStore';
import useAuthStore from '../stores/authStore';
import { useToastStore } from '../stores/toastStore';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { Card, Column as ColumnType } from '../types';
import Header from './Header';
import MobileHeader from './MobileHeader';
import { BoardSkeleton } from './LoadingSkeleton';
import { TagIcon, Bars3Icon } from '@heroicons/react/24/outline';

interface MobileBoardProps {
  socket: any;
}

const MobileBoard: React.FC<MobileBoardProps> = ({ socket }) => {
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorState, setErrorState] = useState<string | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    assignees: [],
    priorities: [],
    labels: [],
    dateRange: { start: null, end: null }
  });
  const [showLabelManager, setShowLabelManager] = useState(false);
  const [addingToColumn, setAddingToColumn] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeColumnIndex, setActiveColumnIndex] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const isMobile = useIsMobile();

  const {
    board,
    columns,
    cards,
    loading,
    error,
    fetchBoard,
    moveCard,
    updateCard,
    deleteCard,
    createCard,
    archiveCard,
    setSocket,
    searchQuery,
    searchCards
  } = useBoardStore();

  const { user } = useAuthStore();
  const { addToast } = useToastStore();

  // Pull to refresh functionality
  const handlePullToRefresh = useCallback(async () => {
    if (isRefreshing) return;

    setIsRefreshing(true);
    addToast('Refreshing board...', 'info');

    try {
      const token = localStorage.getItem('token');
      if (token) {
        await fetchBoard('1', token);
        addToast('Board refreshed', 'success');
      }
    } catch (error) {
      addToast('Failed to refresh board', 'error');
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, fetchBoard, addToast]);

  // Mobile gestures for the board
  const boardGestures = useMobileGestures({
    onPullToRefresh: handlePullToRefresh,
    onSwipeLeft: () => {
      if (isMobile && activeColumnIndex < columns.length - 1) {
        setActiveColumnIndex(prev => prev + 1);
      }
    },
    onSwipeRight: () => {
      if (isMobile && activeColumnIndex > 0) {
        setActiveColumnIndex(prev => prev - 1);
      }
    },
    pullThreshold: 100,
  });

  // Keyboard shortcuts (disabled on mobile)
  useKeyboardShortcuts(isMobile ? [] : [
    {
      key: 'n',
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
          addToast('Card created', 'success');
        }
      },
    },
    {
      key: '/',
      cmd: true,
      action: () => {
        const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement;
        searchInput?.focus();
      },
    },
    {
      key: 'x',
      action: () => {
        setSelectionMode(!selectionMode);
        setSelectedCards(new Set());
        addToast(selectionMode ? 'Selection mode disabled' : 'Selection mode enabled', 'info');
      },
    },
  ]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchBoard('1', token);
      setSocket(socket);
    }

    return () => {
      socket.off('card:created');
      socket.off('card:updated');
      socket.off('card:moved');
      socket.off('card:deleted');
    };
  }, []);

  const handleDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const card = cards.find(c => c.id === draggableId);
    if (!card) return;

    // Optimistic update
    const optimisticCards = [...cards];
    const cardIndex = optimisticCards.findIndex(c => c.id === draggableId);
    optimisticCards[cardIndex] = {
      ...card,
      columnId: destination.droppableId,
      position: destination.index
    };

    // Reorder cards in columns
    const sourceCards = optimisticCards
      .filter(c => c.columnId === source.droppableId && c.id !== draggableId)
      .sort((a, b) => a.position - b.position);

    const destCards = optimisticCards
      .filter(c => c.columnId === destination.droppableId && c.id !== draggableId)
      .sort((a, b) => a.position - b.position);

    if (source.droppableId === destination.droppableId) {
      sourceCards.splice(destination.index, 0, optimisticCards[cardIndex]);
      sourceCards.forEach((c, i) => {
        c.position = i;
      });
    } else {
      sourceCards.forEach((c, i) => {
        c.position = i;
      });
      destCards.splice(destination.index, 0, optimisticCards[cardIndex]);
      destCards.forEach((c, i) => {
        c.position = i;
      });
    }

    useBoardStore.setState({ cards: optimisticCards });

    try {
      await moveCard(draggableId, destination.droppableId, destination.index);
      setErrorState(null);
      addToast('Card moved successfully', 'success');
    } catch (error) {
      console.error('Failed to move card:', error);
      setErrorState('Failed to move card. Please try again.');
      addToast('Failed to move card', 'error');
      const token = localStorage.getItem('token');
      if (token) {
        fetchBoard('1', token);
      }
    }
  };

  const handleCardClick = (card: Card) => {
    setSelectedCard(card);
    setIsModalOpen(true);
  };

  const handleCardUpdate = async (updatedCard: Card) => {
    try {
      await updateCard(updatedCard.id, updatedCard);
      setIsModalOpen(false);
      setSelectedCard(null);
      addToast('Card updated successfully', 'success');
    } catch (error) {
      console.error('Failed to update card:', error);
      setErrorState('Failed to update card. Please try again.');
      addToast('Failed to update card', 'error');
    }
  };

  const handleCardDelete = async (cardId: string) => {
    try {
      await deleteCard(cardId);
      setIsModalOpen(false);
      setSelectedCard(null);
      addToast('Card deleted successfully', 'success');
    } catch (error) {
      console.error('Failed to delete card:', error);
      setErrorState('Failed to delete card. Please try again.');
      addToast('Failed to delete card', 'error');
    }
  };

  const handleCardArchive = async (cardId: string) => {
    try {
      // For now, we'll use delete as archive
      await deleteCard(cardId);
      addToast('Card archived successfully', 'success');
    } catch (error) {
      console.error('Failed to archive card:', error);
      addToast('Failed to archive card', 'error');
    }
  };

  const handleQuickAdd = async (columnId: string, title: string) => {
    try {
      await createCard({
        title,
        columnId,
        priority: 'medium',
        description: '',
        assigneeId: user?.id
      });
      addToast('Card created successfully', 'success');
    } catch (error) {
      console.error('Failed to create card:', error);
      setErrorState('Failed to create card. Please try again.');
      addToast('Failed to create card', 'error');
    }
  };

  const handleCreateCard = () => {
    const targetColumn = isMobile ? columns[activeColumnIndex] : columns[0];
    if (targetColumn) {
      setAddingToColumn(targetColumn.id);
      setTimeout(() => {
        const input = document.querySelector(`#quick-add-${targetColumn.id}`) as HTMLInputElement;
        input?.focus();
      }, 100);
    }
  };

  const filteredCards = cards.filter(card => {
    // Search filter
    if (filters.search) {
      const query = filters.search.toLowerCase();
      const matchesTitle = card.title?.toLowerCase().includes(query);
      const matchesDescription = card.description?.toLowerCase().includes(query);
      if (!matchesTitle && !matchesDescription) return false;
    }

    // Other filters...
    if (filters.assignees.length > 0) {
      if (!card.assigneeId || !filters.assignees.includes(card.assigneeId)) {
        return false;
      }
    }

    if (filters.priorities.length > 0) {
      if (!filters.priorities.includes(card.priority)) {
        return false;
      }
    }

    if (filters.labels.length > 0) {
      const cardLabelIds = card.labels?.map(l => l.id) || [];
      const hasMatchingLabel = filters.labels.some(labelId => cardLabelIds.includes(labelId));
      if (!hasMatchingLabel) return false;
    }

    if (filters.dateRange.start || filters.dateRange.end) {
      const cardDate = new Date(card.createdAt);
      if (filters.dateRange.start && cardDate < filters.dateRange.start) return false;
      if (filters.dateRange.end && cardDate > filters.dateRange.end) return false;
    }

    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {isMobile ? <MobileHeader onCreateCard={handleCreateCard} onMenuClick={() => setSidebarOpen(true)} /> : <Header onCreateCard={handleCreateCard} />}
        <main className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-2"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
            </div>
          </div>
          <BoardSkeleton />
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 max-w-md">
          <h2 className="text-lg font-semibold text-red-800 dark:text-red-200 mb-2">
            Error Loading Board
          </h2>
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const sortedColumns = [...columns].sort((a, b) => a.position - b.position);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900" {...boardGestures}>
      {isMobile ? (
        <MobileHeader
          onCreateCard={handleCreateCard}
          onMenuClick={() => setSidebarOpen(true)}
          currentColumn={sortedColumns[activeColumnIndex]?.title}
          columnIndex={activeColumnIndex}
          totalColumns={sortedColumns.length}
        />
      ) : (
        <Header onCreateCard={handleCreateCard} />
      )}

      <FilterBar
        onFiltersChange={setFilters}
        boardId={board?.id || '1'}
        isMobile={isMobile}
      />

      <main className="px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {board?.name || 'Board'}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {filteredCards.length} {filteredCards.length === 1 ? 'card' : 'cards'}
                {(filters.search || searchQuery) && ` matching "${filters.search || searchQuery}"`}
              </p>
            </div>
            {!isMobile && (
              <button
                onClick={() => setShowLabelManager(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <TagIcon className="w-5 h-5" />
                Manage Labels
              </button>
            )}
          </div>
        </div>

        {errorState && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg"
          >
            {errorState}
            <button
              onClick={() => setErrorState(null)}
              className="ml-4 text-sm underline"
            >
              Dismiss
            </button>
          </motion.div>
        )}

        {isRefreshing && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 bg-blue-100 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 rounded-lg text-center"
          >
            Refreshing board...
          </motion.div>
        )}

        <DragDropContext onDragEnd={handleDragEnd}>
          {sortedColumns.length === 0 ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                  No columns yet
                </h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Get started by creating your first column.
                </p>
              </div>
            </div>
          ) : isMobile ? (
            // Mobile: Single column view with swipe navigation
            <div className="relative">
              <motion.div
                className="flex transition-transform duration-300"
                style={{
                  transform: `translateX(-${activeColumnIndex * 100}%)`,
                  width: `${sortedColumns.length * 100}%`
                }}
              >
                {sortedColumns.map((column, index) => (
                  <div key={column.id} className="w-full flex-shrink-0 px-2">
                    <MobileColumn
                      column={column}
                      cards={filteredCards.filter(c => c.columnId === column.id).sort((a, b) => a.position - b.position)}
                      onCardClick={handleCardClick}
                      onCardArchive={handleCardArchive}
                      onCardDelete={handleCardDelete}
                      onQuickAdd={handleQuickAdd}
                      isAddingCard={addingToColumn === column.id}
                      onAddingStateChange={(isAdding) => setAddingToColumn(isAdding ? column.id : null)}
                    />
                  </div>
                ))}
              </motion.div>

              {/* Column indicators */}
              <div className="flex justify-center mt-4 space-x-2">
                {sortedColumns.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setActiveColumnIndex(index)}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      index === activeColumnIndex
                        ? 'bg-blue-500'
                        : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : (
            // Desktop: Grid layout
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <AnimatePresence>
                {sortedColumns.map((column) => (
                  <motion.div
                    key={column.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Column
                      column={column}
                      cards={filteredCards.filter(c => c.columnId === column.id).sort((a, b) => a.position - b.position)}
                      onCardClick={handleCardClick}
                      onQuickAdd={handleQuickAdd}
                      isAddingCard={addingToColumn === column.id}
                      onAddingStateChange={(isAdding) => setAddingToColumn(isAdding ? column.id : null)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </DragDropContext>
      </main>

      <ActivityFeed />

      <AnimatePresence>
        {isModalOpen && selectedCard && (
          <CardModal
            card={selectedCard}
            isOpen={isModalOpen}
            onClose={() => {
              setIsModalOpen(false);
              setSelectedCard(null);
            }}
            onUpdate={handleCardUpdate}
            onDelete={handleCardDelete}
            isMobile={isMobile}
          />
        )}
      </AnimatePresence>

      <LabelManager
        boardId={board?.id || '1'}
        isOpen={showLabelManager}
        onClose={() => setShowLabelManager(false)}
      />
    </div>
  );
};

export default MobileBoard;