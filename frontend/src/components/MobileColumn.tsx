import React, { useState, useRef } from 'react';
import { Droppable } from 'react-beautiful-dnd';
import { motion, AnimatePresence } from 'framer-motion';
import { PlusIcon, EllipsisVerticalIcon } from '@heroicons/react/24/outline';
import { Column as ColumnType, Card } from '../types';
import MobileCard from './MobileCard';

interface MobileColumnProps {
  column: ColumnType;
  cards: Card[];
  onCardClick: (card: Card) => void;
  onCardArchive: (cardId: string) => void;
  onCardDelete: (cardId: string) => void;
  onQuickAdd: (columnId: string, title: string) => void;
  isAddingCard: boolean;
  onAddingStateChange: (isAdding: boolean) => void;
}

const MobileColumn: React.FC<MobileColumnProps> = ({
  column,
  cards,
  onCardClick,
  onCardArchive,
  onCardDelete,
  onQuickAdd,
  isAddingCard,
  onAddingStateChange
}) => {
  const [newCardTitle, setNewCardTitle] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCardTitle.trim()) {
      onQuickAdd(column.id, newCardTitle.trim());
      setNewCardTitle('');
      onAddingStateChange(false);
    }
  };

  const handleCardLongPress = (card: Card) => {
    // Show card options on long press
    console.log('Long press on card:', card.title);
  };

  const getColumnColor = (title: string) => {
    const colors = {
      'To Do': 'bg-gray-100 dark:bg-gray-700 border-gray-200 dark:border-gray-600',
      'In Progress': 'bg-blue-100 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800',
      'In Review': 'bg-yellow-100 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-800',
      'Done': 'bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-800'
    };
    return colors[title as keyof typeof colors] || 'bg-gray-100 dark:bg-gray-700 border-gray-200 dark:border-gray-600';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="h-full"
    >
      <div className={`rounded-lg border-2 ${getColumnColor(column.title)} h-full flex flex-col`}>
        {/* Column Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-600">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {column.title}
              </h3>
              <span className="bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 text-xs px-2 py-1 rounded-full">
                {cards.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => onAddingStateChange(!isAddingCard)}
                className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
              >
                <PlusIcon className="w-5 h-5" />
              </motion.button>

              <button
                onClick={() => setShowMenu(!showMenu)}
                className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
              >
                <EllipsisVerticalIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Add Form */}
          <AnimatePresence>
            {isAddingCard && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleQuickAdd}
                className="mt-3"
              >
                <input
                  ref={inputRef}
                  id={`quick-add-${column.id}`}
                  type="text"
                  value={newCardTitle}
                  onChange={(e) => setNewCardTitle(e.target.value)}
                  placeholder="Add a card..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  autoFocus
                  onBlur={(e) => {
                    // Only close if not clicking the add button
                    if (!e.relatedTarget?.closest('form')) {
                      onAddingStateChange(false);
                    }
                  }}
                />
                <div className="flex gap-2 mt-2">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    type="submit"
                    className="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-lg transition-colors"
                  >
                    Add
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => onAddingStateChange(false)}
                    className="px-3 py-1.5 text-gray-600 dark:text-gray-400 text-sm hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* Cards Area */}
        <div className="flex-1 overflow-hidden">
          <Droppable droppableId={column.id}>
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className={`h-full p-4 space-y-3 overflow-y-auto ${
                  snapshot.isDraggingOver
                    ? 'bg-blue-50 dark:bg-blue-900/20'
                    : ''
                }`}
                style={{
                  minHeight: '400px',
                  scrollbarWidth: 'thin',
                  scrollbarColor: '#cbd5e0 transparent'
                }}
              >
                <AnimatePresence>
                  {cards.map((card, index) => (
                    <motion.div
                      key={card.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                    >
                      <MobileCard
                        card={card}
                        index={index}
                        onClick={() => onCardClick(card)}
                        onArchive={onCardArchive}
                        onDelete={onCardDelete}
                        onLongPress={handleCardLongPress}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
                {provided.placeholder}

                {cards.length === 0 && !isAddingCard && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center h-32 text-gray-400 dark:text-gray-500"
                  >
                    <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mb-2">
                      <PlusIcon className="w-6 h-6" />
                    </div>
                    <p className="text-sm text-center">
                      No cards yet.<br />
                      Tap + to add one!
                    </p>
                  </motion.div>
                )}
              </div>
            )}
          </Droppable>
        </div>

        {/* Column Menu */}
        <AnimatePresence>
          {showMenu && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute top-16 right-4 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-10 min-w-32"
            >
              <button
                onClick={() => {
                  onAddingStateChange(true);
                  setShowMenu(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 rounded-t-lg transition-colors"
              >
                Add card
              </button>
              <button className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">
                Edit column
              </button>
              <button className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-gray-50 dark:hover:bg-gray-600 rounded-b-lg transition-colors">
                Archive all
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default MobileColumn;