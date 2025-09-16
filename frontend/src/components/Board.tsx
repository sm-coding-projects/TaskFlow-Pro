import React, { useEffect, useState, useCallback } from 'react';
import { DragDropContext, DropResult } from 'react-beautiful-dnd';
import { motion, AnimatePresence } from 'framer-motion';
import Column from './Column';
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
import { BoardSkeleton } from './LoadingSkeleton';
import { TagIcon } from '@heroicons/react/24/outline';

interface BoardProps {
  socket: any;
}

const Board: React.FC<BoardProps> = ({ socket }) => {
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
    setSocket,
    searchQuery,
    searchCards
  } = useBoardStore();

  const { user } = useAuthStore();
  const { addToast } = useToastStore();

  // Board-specific keyboard shortcuts
  useKeyboardShortcuts([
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
    {
      key: 'g b',
      action: () => {
        window.location.hash = '#board';
      },
    },
    {
      key: 'g a',
      action: () => {
        window.location.hash = '#analytics';
      },
    },
    {
      key: '1',
      action: () => {
        const column = columns.find(c => c.title === 'To Do');
        if (column) {
          document.getElementById(`column-${column.id}`)?.scrollIntoView({ behavior: 'smooth' });
        }
      },
    },
    {
      key: '2',
      action: () => {
        const column = columns.find(c => c.title === 'In Progress');
        if (column) {
          document.getElementById(`column-${column.id}`)?.scrollIntoView({ behavior: 'smooth' });
        }
      },
    },
    {
      key: '3',
      action: () => {
        const column = columns.find(c => c.title === 'In Review');
        if (column) {
          document.getElementById(`column-${column.id}`)?.scrollIntoView({ behavior: 'smooth' });
        }
      },
    },
    {
      key: '4',
      action: () => {
        const column = columns.find(c => c.title === 'Done');
        if (column) {
          document.getElementById(`column-${column.id}`)?.scrollIntoView({ behavior: 'smooth' });
        }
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
      // Cleanup socket listeners when component unmounts
      socket.off('card:created');
      socket.off('card:updated');
      socket.off('card:moved');
      socket.off('card:deleted');
    };
  }, []); // Empty dependency array - only run once on mount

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
      addToast('success', 'Card moved successfully');
    } catch (error) {
      console.error('Failed to move card:', error);
      setErrorState('Failed to move card. Please try again.');
      addToast('error', 'Failed to move card', 'Please try again');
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
      addToast('success', 'Card updated successfully');
    } catch (error) {
      console.error('Failed to update card:', error);
      setErrorState('Failed to update card. Please try again.');
      addToast('error', 'Failed to update card', 'Please try again');
    }
  };

  const handleCardDelete = async (cardId: string) => {
    try {
      await deleteCard(cardId);
      setIsModalOpen(false);
      setSelectedCard(null);
      addToast('success', 'Card deleted successfully');
    } catch (error) {
      console.error('Failed to delete card:', error);
      setErrorState('Failed to delete card. Please try again.');
      addToast('error', 'Failed to delete card', 'Please try again');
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
      addToast('success', 'Card created successfully');
    } catch (error) {
      console.error('Failed to create card:', error);
      setErrorState('Failed to create card. Please try again.');
      addToast('error', 'Failed to create card', 'Please try again');
    }
  };

  const handleCreateCard = () => {
    const firstColumn = columns[0];
    if (firstColumn) {
      setAddingToColumn(firstColumn.id);
      // Use setTimeout to allow the input to render before focusing
      setTimeout(() => {
        const input = document.querySelector(`#quick-add-${firstColumn.id}`) as HTMLInputElement;
        input?.focus();
      }, 100);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in input/textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.contentEditable === 'true') {
        return;
      }

      // New card shortcut
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !isModalOpen) {
        e.preventDefault();
        const firstColumn = columns[0];
        if (firstColumn) {
          setAddingToColumn(firstColumn.id);
          setTimeout(() => {
            const input = document.querySelector(`#quick-add-${firstColumn.id}`) as HTMLInputElement;
            input?.focus();
          }, 100);
        }
      }

      // Search shortcut
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !isModalOpen) {
        // Don't trigger if already in an input field
        const target = e.target as HTMLElement;
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA' && target.contentEditable !== 'true') {
          e.preventDefault();
          const searchInput = document.querySelector('#board-search') as HTMLInputElement;
          searchInput?.focus();
        }
      }

      // Close modal
      if (e.key === 'Escape' && isModalOpen) {
        setIsModalOpen(false);
        setSelectedCard(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [columns, isModalOpen]);

  const filteredCards = cards.filter(card => {
    // Search filter
    if (filters.search) {
      const query = filters.search.toLowerCase();
      const matchesTitle = card.title?.toLowerCase().includes(query);
      const matchesDescription = card.description?.toLowerCase().includes(query);
      if (!matchesTitle && !matchesDescription) return false;
    }

    // Assignee filter
    if (filters.assignees.length > 0) {
      if (!card.assigneeId || !filters.assignees.includes(card.assigneeId)) {
        return false;
      }
    }

    // Priority filter
    if (filters.priorities.length > 0) {
      if (!filters.priorities.includes(card.priority)) {
        return false;
      }
    }

    // Label filter
    if (filters.labels.length > 0) {
      const cardLabelIds = card.labels?.map(l => l.id) || [];
      const hasMatchingLabel = filters.labels.some(labelId => cardLabelIds.includes(labelId));
      if (!hasMatchingLabel) return false;
    }

    // Date range filter
    if (filters.dateRange.start || filters.dateRange.end) {
      const cardDate = new Date(card.createdAt);
      if (filters.dateRange.start && cardDate < filters.dateRange.start) return false;
      if (filters.dateRange.end && cardDate > filters.dateRange.end) return false;
    }

    // Legacy search query support
    if (!filters.search && searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        card.title.toLowerCase().includes(query) ||
        card.description?.toLowerCase().includes(query)
      );
    }

    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Header onCreateCard={handleCreateCard} />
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header onCreateCard={handleCreateCard} />

      <FilterBar
        onFiltersChange={setFilters}
        boardId={board?.id || '1'}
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
            <button
              onClick={() => setShowLabelManager(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <TagIcon className="w-5 h-5" />
              Manage Labels
            </button>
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
          ) : (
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

export default Board;