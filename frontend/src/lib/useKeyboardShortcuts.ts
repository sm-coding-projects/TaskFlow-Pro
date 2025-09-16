import { useEffect, useCallback, useState } from 'react';

interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  action: () => void;
  description?: string;
  preventDefault?: boolean;
}

interface KeyboardShortcuts {
  [key: string]: KeyboardShortcut;
}

interface UseKeyboardShortcutsProps {
  shortcuts: KeyboardShortcuts;
  enabled?: boolean;
  target?: HTMLElement | Document;
}

export const useKeyboardShortcuts = ({
  shortcuts,
  enabled = true,
  target = document
}: UseKeyboardShortcutsProps) => {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return;

    // Don't trigger shortcuts when typing in input fields
    const activeElement = document.activeElement;
    const isInputField = activeElement && (
      activeElement.tagName === 'INPUT' ||
      activeElement.tagName === 'TEXTAREA' ||
      activeElement.getAttribute('contenteditable') === 'true'
    );

    if (isInputField) return;

    const key = event.key.toLowerCase();
    const shortcut = shortcuts[key];

    if (shortcut) {
      const {
        ctrlKey = false,
        metaKey = false,
        shiftKey = false,
        altKey = false,
        action,
        preventDefault = true
      } = shortcut;

      // Check if all modifier keys match
      const modifiersMatch =
        event.ctrlKey === ctrlKey &&
        event.metaKey === metaKey &&
        event.shiftKey === shiftKey &&
        event.altKey === altKey;

      if (modifiersMatch) {
        if (preventDefault) {
          event.preventDefault();
        }
        action();
      }
    }
  }, [shortcuts, enabled]);

  useEffect(() => {
    if (target && 'addEventListener' in target) {
      target.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      if (target && 'removeEventListener' in target) {
        target.removeEventListener('keydown', handleKeyDown);
      }
    };
  }, [target, handleKeyDown]);
};

// Predefined shortcut configurations for different components
export const createTimerShortcuts = (
  selectedCardId: number | null,
  onToggleTimer: (cardId: number) => void
) => ({
  't': {
    key: 't',
    action: () => {
      if (selectedCardId) {
        onToggleTimer(selectedCardId);
      }
    },
    description: 'Toggle timer for selected card'
  }
});

export const createCardShortcuts = (
  selectedCardId: number | null,
  selectedCards: number[],
  onDuplicate: (cardId: number) => void,
  onDelete: (cardIds: number[]) => void,
  onEdit: (cardId: number) => void,
  onArchive: (cardIds: number[]) => void
) => ({
  'e': {
    key: 'e',
    action: () => {
      if (selectedCardId) {
        onEdit(selectedCardId);
      }
    },
    description: 'Edit selected card'
  },
  'd': {
    key: 'd',
    ctrlKey: true,
    action: () => {
      if (selectedCardId) {
        onDuplicate(selectedCardId);
      }
    },
    description: 'Duplicate selected card'
  },
  'delete': {
    key: 'delete',
    action: () => {
      const targets = selectedCards.length > 0 ? selectedCards : (selectedCardId ? [selectedCardId] : []);
      if (targets.length > 0) {
        onDelete(targets);
      }
    },
    description: 'Delete selected card(s)'
  },
  'backspace': {
    key: 'backspace',
    action: () => {
      const targets = selectedCards.length > 0 ? selectedCards : (selectedCardId ? [selectedCardId] : []);
      if (targets.length > 0) {
        onDelete(targets);
      }
    },
    description: 'Delete selected card(s)'
  },
  'a': {
    key: 'a',
    shiftKey: true,
    action: () => {
      const targets = selectedCards.length > 0 ? selectedCards : (selectedCardId ? [selectedCardId] : []);
      if (targets.length > 0) {
        onArchive(targets);
      }
    },
    description: 'Archive selected card(s)'
  }
});

export const createBoardShortcuts = (
  onNewCard: () => void,
  onSearch: () => void,
  onQuickActions: () => void,
  onTemplateLibrary: () => void
) => ({
  'n': {
    key: 'n',
    action: onNewCard,
    description: 'Create new card'
  },
  '/': {
    key: '/',
    action: onSearch,
    description: 'Search cards',
    preventDefault: false
  },
  'k': {
    key: 'k',
    metaKey: true,
    action: onQuickActions,
    description: 'Open quick actions'
  },
  'k': {
    key: 'k',
    ctrlKey: true,
    action: onQuickActions,
    description: 'Open quick actions'
  },
  'l': {
    key: 'l',
    shiftKey: true,
    action: onTemplateLibrary,
    description: 'Open template library'
  }
});

// Hook for managing card selection with keyboard
export const useCardSelection = () => {
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);

  const selectCard = useCallback((cardId: number, multi = false) => {
    if (multi) {
      setSelectedCards(prev =>
        prev.includes(cardId)
          ? prev.filter(id => id !== cardId)
          : [...prev, cardId]
      );
    } else {
      setSelectedCards([cardId]);
      setSelectedCardId(cardId);
    }
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedCards([]);
    setSelectedCardId(null);
  }, []);

  const selectAll = useCallback((cardIds: number[]) => {
    setSelectedCards(cardIds);
  }, []);

  return {
    selectedCards,
    selectedCardId,
    selectCard,
    clearSelection,
    selectAll
  };
};

export default useKeyboardShortcuts;