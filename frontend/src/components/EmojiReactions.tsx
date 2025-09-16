import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaceSmileIcon, PlusIcon } from '@heroicons/react/24/outline';
import { Reaction, User } from '../types';
import { useAuthStore } from '../stores/authStore';

interface EmojiReactionsProps {
  cardId: string;
  reactions: Reaction[];
  onAddReaction: (emoji: string) => Promise<void>;
  onRemoveReaction: (reactionId: string) => Promise<void>;
  disabled?: boolean;
}

const EMOJI_OPTIONS = [
  '👍', '👎', '❤️', '😂', '😮', '😢', '😡', '🎉', '🚀', '👀',
  '💯', '🔥', '⭐', '✅', '❌', '💪', '🙌', '👏', '💡', '⚡'
];

export const EmojiReactions: React.FC<EmojiReactionsProps> = ({
  cardId,
  reactions,
  onAddReaction,
  onRemoveReaction,
  disabled = false
}) => {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();

  // Group reactions by emoji
  const groupedReactions = reactions.reduce((acc, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = [];
    }
    acc[reaction.emoji].push(reaction);
    return acc;
  }, {} as Record<string, Reaction[]>);

  // Close picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setIsPickerOpen(false);
      }
    };

    if (isPickerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isPickerOpen]);

  const handleEmojiSelect = async (emoji: string) => {
    if (disabled || isAnimating) return;

    const existingReaction = reactions.find(r => r.emoji === emoji && r.userId === user?.id);

    setIsAnimating(true);
    try {
      if (existingReaction) {
        await onRemoveReaction(existingReaction.id);
      } else {
        await onAddReaction(emoji);
      }
    } finally {
      setIsAnimating(false);
    }

    setIsPickerOpen(false);
  };

  const handleReactionClick = async (emoji: string) => {
    if (disabled || isAnimating) return;

    const existingReaction = reactions.find(r => r.emoji === emoji && r.userId === user?.id);

    setIsAnimating(true);
    try {
      if (existingReaction) {
        await onRemoveReaction(existingReaction.id);
      } else {
        await onAddReaction(emoji);
      }
    } finally {
      setIsAnimating(false);
    }
  };

  const getTooltipText = (reactionGroup: Reaction[]) => {
    if (reactionGroup.length === 0) return '';

    const names = reactionGroup.map(r => r.user?.name || 'Someone').slice(0, 3);
    if (reactionGroup.length <= 3) {
      return names.join(', ');
    } else {
      return `${names.join(', ')} and ${reactionGroup.length - 3} more`;
    }
  };

  return (
    <div className="relative">
      {/* Existing reactions */}
      <div className="flex flex-wrap gap-1 items-center">
        <AnimatePresence>
          {Object.entries(groupedReactions).map(([emoji, reactionGroup]) => {
            const hasUserReacted = reactionGroup.some(r => r.userId === user?.id);

            return (
              <motion.button
                key={emoji}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                whileTap={{ scale: 0.9 }}
                whileHover={{ scale: 1.05 }}
                onClick={() => handleReactionClick(emoji)}
                disabled={disabled || isAnimating}
                title={getTooltipText(reactionGroup)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm transition-all duration-200 ${
                  hasUserReacted
                    ? 'bg-blue-100 dark:bg-blue-900/50 border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300'
                    : 'bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <span className="text-base leading-none">{emoji}</span>
                <span className="text-xs font-medium">{reactionGroup.length}</span>
              </motion.button>
            );
          })}
        </AnimatePresence>

        {/* Add reaction button */}
        {!disabled && (
          <div className="relative" ref={pickerRef}>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setIsPickerOpen(!isPickerOpen)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <FaceSmileIcon className="w-4 h-4" />
              <PlusIcon className="w-3 h-3" />
            </motion.button>

            {/* Emoji picker */}
            <AnimatePresence>
              {isPickerOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: -10 }}
                  className="absolute bottom-full right-0 mb-2 p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-50 min-w-[280px]"
                >
                  <div className="grid grid-cols-10 gap-1">
                    {EMOJI_OPTIONS.map((emoji) => {
                      const hasReacted = reactions.some(r => r.emoji === emoji && r.userId === user?.id);

                      return (
                        <motion.button
                          key={emoji}
                          whileHover={{ scale: 1.2 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleEmojiSelect(emoji)}
                          className={`w-8 h-8 flex items-center justify-center rounded-md text-lg transition-colors ${
                            hasReacted
                              ? 'bg-blue-100 dark:bg-blue-900'
                              : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                          }`}
                        >
                          {emoji}
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

// Floating reaction animation for when reactions are added
export const FloatingReaction: React.FC<{
  emoji: string;
  isVisible: boolean;
  onComplete: () => void;
}> = ({ emoji, isVisible, onComplete }) => {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5, y: 0 }}
          animate={{
            opacity: [0, 1, 1, 0],
            scale: [0.5, 1.2, 1, 0.8],
            y: [-20, -40, -60, -80],
            x: [0, Math.random() * 40 - 20, Math.random() * 60 - 30, Math.random() * 80 - 40]
          }}
          exit={{ opacity: 0, scale: 0 }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          onAnimationComplete={onComplete}
          className="absolute pointer-events-none z-50 text-2xl"
        >
          {emoji}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Hook for managing floating reactions
export const useFloatingReactions = () => {
  const [floatingReactions, setFloatingReactions] = useState<Array<{
    id: string;
    emoji: string;
    timestamp: number;
  }>>([]);

  const addFloatingReaction = (emoji: string) => {
    const id = Date.now().toString();
    setFloatingReactions(prev => [...prev, { id, emoji, timestamp: Date.now() }]);
  };

  const removeFloatingReaction = (id: string) => {
    setFloatingReactions(prev => prev.filter(r => r.id !== id));
  };

  return {
    floatingReactions,
    addFloatingReaction,
    removeFloatingReaction
  };
};