import React, { useState } from 'react';
import { Droppable } from 'react-beautiful-dnd';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './Card';
import { Card as CardType, Column as ColumnType } from '../types';
import { PlusIcon } from '@heroicons/react/24/outline';

interface ColumnProps {
  column: ColumnType;
  cards: CardType[];
  onCardClick: (card: CardType) => void;
  onQuickAdd: (columnId: string, title: string) => void;
  isAddingCard?: boolean;
  onAddingStateChange?: (isAdding: boolean) => void;
}

const Column: React.FC<ColumnProps> = ({
  column,
  cards,
  onCardClick,
  onQuickAdd,
  isAddingCard: externalIsAddingCard,
  onAddingStateChange
}) => {
  const [internalIsAddingCard, setInternalIsAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');

  // Use external state if provided, otherwise fall back to internal state
  const isAddingCard = externalIsAddingCard !== undefined ? externalIsAddingCard : internalIsAddingCard;
  const setIsAddingCard = onAddingStateChange || setInternalIsAddingCard;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCardTitle.trim()) {
      onQuickAdd(column.id, newCardTitle.trim());
      setNewCardTitle('');
      setIsAddingCard(false);
    }
  };

  const getColumnGradient = () => {
    switch (column.title.toLowerCase()) {
      case 'to do':
        return 'from-blue-500 to-blue-600';
      case 'in progress':
        return 'from-yellow-500 to-orange-500';
      case 'in review':
        return 'from-purple-500 to-purple-600';
      case 'done':
        return 'from-green-500 to-green-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  return (
    <div
      id={`column-${column.id}`}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
    >
      <div className={`bg-gradient-to-r ${getColumnGradient()} px-4 py-3`}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white">
            {column.title}
          </h3>
          <span className="bg-white/20 backdrop-blur-sm text-white text-xs font-medium px-2 py-1 rounded-full">
            {cards.length}
          </span>
        </div>
      </div>

      <Droppable droppableId={column.id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`p-3 space-y-3 min-h-[400px] transition-colors ${
              snapshot.isDraggingOver ? 'bg-blue-50 dark:bg-blue-900/10' : ''
            }`}
          >
            <AnimatePresence>
              {cards.map((card, index) => (
                <Card
                  key={card.id}
                  card={card}
                  index={index}
                  onClick={() => onCardClick(card)}
                />
              ))}
            </AnimatePresence>

            {provided.placeholder}

            {isAddingCard ? (
              <motion.form
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onSubmit={handleQuickAdd}
                className="bg-white dark:bg-gray-700 rounded-lg border-2 border-blue-500 p-3"
              >
                <input
                  id={`quick-add-${column.id}`}
                  type="text"
                  value={newCardTitle}
                  onChange={(e) => setNewCardTitle(e.target.value)}
                  placeholder="Enter card title..."
                  className="w-full bg-transparent text-sm text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none"
                  autoFocus
                  onBlur={() => {
                    if (!newCardTitle.trim()) {
                      setIsAddingCard(false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setNewCardTitle('');
                      setIsAddingCard(false);
                    }
                  }}
                />
                <div className="flex gap-2 mt-2">
                  <button
                    type="submit"
                    className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white text-xs font-medium rounded transition-colors"
                  >
                    Add Card
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewCardTitle('');
                      setIsAddingCard(false);
                    }}
                    className="px-3 py-1 bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-200 text-xs font-medium rounded transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </motion.form>
            ) : (
              <button
                onClick={() => setIsAddingCard(true)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors group"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Add a card</span>
                <kbd className="hidden group-hover:inline-block ml-auto text-xs bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded">
                  n
                </kbd>
              </button>
            )}

            {cards.length === 0 && !isAddingCard && (
              <div className="text-center py-8">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  No cards yet
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  Drop cards here or add a new one
                </p>
              </div>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
};

export default Column;