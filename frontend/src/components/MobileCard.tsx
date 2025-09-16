import React, { useState, useRef } from 'react';
import { Draggable } from 'react-beautiful-dnd';
import { motion, useSpring, useTransform } from 'framer-motion';
import { Card as CardType } from '../types';
import { useMobileGestures, useIsMobile, useLongPress } from '../hooks/useMobileGestures';
import {
  FlagIcon,
  UserCircleIcon,
  ClockIcon,
  ChatBubbleLeftIcon,
  ArchiveBoxIcon,
  TrashIcon
} from '@heroicons/react/24/outline';
import { FlagIcon as FlagSolidIcon } from '@heroicons/react/24/solid';

interface MobileCardProps {
  card: CardType;
  index: number;
  onClick: () => void;
  onArchive?: (cardId: string) => void;
  onDelete?: (cardId: string) => void;
  onLongPress?: (card: CardType) => void;
}

const MobileCard: React.FC<MobileCardProps> = ({
  card,
  index,
  onClick,
  onArchive,
  onDelete,
  onLongPress
}) => {
  const [isSwipeRevealed, setIsSwipeRevealed] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null);
  const isMobile = useIsMobile();
  const containerRef = useRef<HTMLDivElement>(null);

  const x = useSpring(0, { stiffness: 300, damping: 30 });
  const opacity = useTransform(x, [-100, 0, 100], [0.5, 1, 0.5]);
  const scale = useTransform(x, [-100, 0, 100], [0.95, 1, 0.95]);
  const rotation = useTransform(x, [-100, 0, 100], [-5, 0, 5]);

  const longPressHandlers = useLongPress(() => {
    if (onLongPress && isMobile) {
      onLongPress(card);
      // Add haptic feedback if available
      if ('vibrate' in navigator) {
        navigator.vibrate(50);
      }
    }
  }, 500);

  const swipeHandlers = useMobileGestures({
    onSwipeLeft: () => {
      if (onArchive) {
        setSwipeDirection('left');
        x.set(-100);
        setTimeout(() => {
          onArchive(card.id);
          resetSwipe();
        }, 200);
      }
    },
    onSwipeRight: () => {
      if (onDelete) {
        setSwipeDirection('right');
        x.set(100);
        setTimeout(() => {
          onDelete(card.id);
          resetSwipe();
        }, 200);
      }
    },
    swipeThreshold: 80,
    preventDefaultTouchmoveEvent: false,
  });

  const resetSwipe = () => {
    x.set(0);
    setIsSwipeRevealed(false);
    setSwipeDirection(null);
  };

  const handleArchive = () => {
    onArchive?.(card.id);
    resetSwipe();
  };

  const handleDelete = () => {
    onDelete?.(card.id);
    resetSwipe();
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return {
          bg: 'bg-red-100 dark:bg-red-900/30',
          text: 'text-red-800 dark:text-red-400',
          border: 'border-red-200 dark:border-red-800',
          icon: 'text-red-600 dark:text-red-400'
        };
      case 'high':
        return {
          bg: 'bg-orange-100 dark:bg-orange-900/30',
          text: 'text-orange-800 dark:text-orange-400',
          border: 'border-orange-200 dark:border-orange-800',
          icon: 'text-orange-600 dark:text-orange-400'
        };
      case 'medium':
        return {
          bg: 'bg-yellow-100 dark:bg-yellow-900/30',
          text: 'text-yellow-800 dark:text-yellow-400',
          border: 'border-yellow-200 dark:border-yellow-800',
          icon: 'text-yellow-600 dark:text-yellow-400'
        };
      case 'low':
      default:
        return {
          bg: 'bg-gray-100 dark:bg-gray-700',
          text: 'text-gray-800 dark:text-gray-300',
          border: 'border-gray-200 dark:border-gray-600',
          icon: 'text-gray-500 dark:text-gray-400'
        };
    }
  };

  const priorityColors = getPriorityColor(card.priority || 'medium');

  const getAssigneeInitials = (name?: string) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getAssigneeColor = (assigneeId?: string) => {
    if (!assigneeId) return 'bg-gray-400';
    const colors = [
      'bg-blue-500',
      'bg-green-500',
      'bg-yellow-500',
      'bg-purple-500',
      'bg-pink-500',
      'bg-indigo-500'
    ];
    const index = parseInt(assigneeId.replace(/\D/g, '')) % colors.length;
    return colors[index];
  };

  // Use regular Card for desktop, enhanced version for mobile
  if (!isMobile) {
    return (
      <Draggable draggableId={card.id} index={index}>
        {(provided, snapshot) => (
          <motion.div
            ref={provided.innerRef}
            {...provided.draggableProps}
            {...provided.dragHandleProps}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{
              type: "spring",
              stiffness: 500,
              damping: 30
            }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClick}
            className={`
              bg-white dark:bg-gray-700 rounded-lg border p-4 cursor-pointer
              transition-all duration-200
              ${snapshot.isDragging
                ? 'shadow-2xl ring-2 ring-blue-500 ring-opacity-50 rotate-2'
                : 'shadow-sm hover:shadow-md border-gray-200 dark:border-gray-600'
              }
            `}
            style={{
              ...provided.draggableProps.style,
              transform: snapshot.isDragging
                ? `${provided.draggableProps.style?.transform} rotate(2deg)`
                : provided.draggableProps.style?.transform,
            }}
          >
            <CardContent card={card} priorityColors={priorityColors} getAssigneeInitials={getAssigneeInitials} getAssigneeColor={getAssigneeColor} />
          </motion.div>
        )}
      </Draggable>
    );
  }

  // Mobile version with swipe gestures
  return (
    <Draggable draggableId={card.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={containerRef}
          className="relative overflow-hidden rounded-lg"
          {...swipeHandlers}
          {...longPressHandlers}
        >
          {/* Background action buttons */}
          <div className="absolute inset-0 flex">
            {/* Archive action (left swipe) */}
            <div className="flex-1 bg-green-500 flex items-center justify-start pl-4">
              <div className="flex items-center gap-2 text-white">
                <ArchiveBoxIcon className="w-6 h-6" />
                <span className="font-medium">Archive</span>
              </div>
            </div>
            {/* Delete action (right swipe) */}
            <div className="flex-1 bg-red-500 flex items-center justify-end pr-4">
              <div className="flex items-center gap-2 text-white">
                <span className="font-medium">Delete</span>
                <TrashIcon className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Main card content */}
          <motion.div
            ref={provided.innerRef}
            {...provided.draggableProps}
            {...provided.dragHandleProps}
            style={{
              ...provided.draggableProps.style,
              x,
              opacity,
              scale,
              rotate: rotation,
            }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{
              type: "spring",
              stiffness: 500,
              damping: 30
            }}
            whileTap={{ scale: 0.98 }}
            onClick={onClick}
            className={`
              bg-white dark:bg-gray-700 rounded-lg border p-4 cursor-pointer
              transition-all duration-200 relative z-10
              ${snapshot.isDragging
                ? 'shadow-2xl ring-2 ring-blue-500 ring-opacity-50'
                : 'shadow-sm border-gray-200 dark:border-gray-600'
              }
            `}
          >
            <CardContent
              card={card}
              priorityColors={priorityColors}
              getAssigneeInitials={getAssigneeInitials}
              getAssigneeColor={getAssigneeColor}
            />

            {/* Visual swipe indicators */}
            {swipeDirection && (
              <motion.div
                className={`absolute inset-0 rounded-lg ${
                  swipeDirection === 'left' ? 'bg-green-500' : 'bg-red-500'
                } opacity-20`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.2 }}
              />
            )}
          </motion.div>
        </div>
      )}
    </Draggable>
  );
};

// Shared card content component
const CardContent: React.FC<{
  card: CardType;
  priorityColors: any;
  getAssigneeInitials: (name?: string) => string;
  getAssigneeColor: (assigneeId?: string) => string;
}> = ({ card, priorityColors, getAssigneeInitials, getAssigneeColor }) => (
  <div className="space-y-3">
    <div className="flex items-start justify-between gap-2">
      <h4 className="text-sm font-medium text-gray-900 dark:text-white flex-1">
        {card.title}
      </h4>
      {card.priority && (
        <div className={`flex items-center gap-1 px-2 py-1 rounded-full ${priorityColors.bg} ${priorityColors.border} border`}>
          {card.priority === 'urgent' ? (
            <FlagSolidIcon className={`w-3 h-3 ${priorityColors.icon}`} />
          ) : (
            <FlagIcon className={`w-3 h-3 ${priorityColors.icon}`} />
          )}
          <span className={`text-xs font-medium capitalize ${priorityColors.text}`}>
            {card.priority}
          </span>
        </div>
      )}
    </div>

    {card.description && (
      <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
        {card.description.split('\n')[0]}
      </p>
    )}

    {card.labels && card.labels.length > 0 && (
      <div className="flex flex-wrap gap-1">
        {card.labels.map(label => (
          <span
            key={label.id}
            className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium text-white"
            style={{ backgroundColor: label.color }}
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            {label.name}
          </span>
        ))}
      </div>
    )}

    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        {card.dueDate && (
          <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
            <ClockIcon className="w-3.5 h-3.5" />
            <span className="text-xs">
              {new Date(card.dueDate).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
              })}
            </span>
          </div>
        )}

        {card.comments && card.comments > 0 && (
          <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
            <ChatBubbleLeftIcon className="w-3.5 h-3.5" />
            <span className="text-xs">{card.comments}</span>
          </div>
        )}
      </div>

      {card.assignee && (
        <div className="flex items-center gap-2">
          <div
            className={`w-7 h-7 rounded-full ${getAssigneeColor(card.assigneeId)} flex items-center justify-center`}
            title={card.assignee.name}
          >
            <span className="text-white text-xs font-medium">
              {getAssigneeInitials(card.assignee.name)}
            </span>
          </div>
        </div>
      )}
    </div>
  </div>
);

export default MobileCard;