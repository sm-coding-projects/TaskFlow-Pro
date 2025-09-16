import React, { useState, useEffect, useRef } from 'react';
import {
  Copy,
  BookOpen,
  Archive,
  ArrowUp,
  ArrowDown,
  Trash2,
  Edit3,
  Clock,
  Tag,
  User
} from 'lucide-react';

interface CardContextMenuProps {
  isOpen: boolean;
  position: { x: number; y: number };
  cardId: number;
  cardTitle: string;
  isSelected?: boolean;
  selectedCards?: number[];
  onClose: () => void;
  onDuplicate?: (cardId: number) => void;
  onConvertToTemplate?: (cardId: number) => void;
  onArchive?: (cardIds: number[]) => void;
  onDelete?: (cardIds: number[]) => void;
  onMoveToTop?: (cardIds: number[]) => void;
  onMoveToBottom?: (cardIds: number[]) => void;
  onEdit?: (cardId: number) => void;
  onStartTimer?: (cardId: number) => void;
}

const CardContextMenu: React.FC<CardContextMenuProps> = ({
  isOpen,
  position,
  cardId,
  cardTitle,
  isSelected = false,
  selectedCards = [],
  onClose,
  onDuplicate,
  onConvertToTemplate,
  onArchive,
  onDelete,
  onMoveToTop,
  onMoveToBottom,
  onEdit,
  onStartTimer
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPosition, setMenuPosition] = useState(position);

  const isBulkAction = isSelected && selectedCards.length > 1;
  const targetCards = isBulkAction ? selectedCards : [cardId];
  const actionText = isBulkAction ? `${selectedCards.length} cards` : cardTitle;

  useEffect(() => {
    if (isOpen && menuRef.current) {
      const menu = menuRef.current;
      const rect = menu.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let x = position.x;
      let y = position.y;

      // Adjust horizontal position if menu would overflow
      if (x + rect.width > viewportWidth) {
        x = viewportWidth - rect.width - 10;
      }

      // Adjust vertical position if menu would overflow
      if (y + rect.height > viewportHeight) {
        y = viewportHeight - rect.height - 10;
      }

      setMenuPosition({ x, y });
    }
  }, [isOpen, position]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const menuItems = [
    // Single card actions
    ...(!isBulkAction ? [
      {
        icon: Edit3,
        label: 'Edit Card',
        action: () => {
          onEdit?.(cardId);
          onClose();
        },
        shortcut: 'E'
      },
      {
        icon: Copy,
        label: 'Duplicate Card',
        action: () => {
          onDuplicate?.(cardId);
          onClose();
        },
        shortcut: 'Ctrl+D'
      },
      {
        icon: BookOpen,
        label: 'Save as Template',
        action: () => {
          onConvertToTemplate?.(cardId);
          onClose();
        }
      },
      {
        icon: Clock,
        label: 'Start Timer',
        action: () => {
          onStartTimer?.(cardId);
          onClose();
        },
        shortcut: 'T'
      },
      { type: 'divider' }
    ] : []),

    // Position actions
    {
      icon: ArrowUp,
      label: `Move ${isBulkAction ? 'cards' : 'card'} to top`,
      action: () => {
        onMoveToTop?.(targetCards);
        onClose();
      }
    },
    {
      icon: ArrowDown,
      label: `Move ${isBulkAction ? 'cards' : 'card'} to bottom`,
      action: () => {
        onMoveToBottom?.(targetCards);
        onClose();
      }
    },

    { type: 'divider' },

    // Destructive actions
    {
      icon: Archive,
      label: `Archive ${actionText}`,
      action: () => {
        onArchive?.(targetCards);
        onClose();
      },
      variant: 'warning'
    },
    {
      icon: Trash2,
      label: `Delete ${actionText}`,
      action: () => {
        if (confirm(`Are you sure you want to delete ${actionText}?`)) {
          onDelete?.(targetCards);
          onClose();
        }
      },
      variant: 'danger',
      shortcut: 'Del'
    }
  ];

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-48"
      style={{
        left: menuPosition.x,
        top: menuPosition.y
      }}
    >
      {/* Context indicator */}
      {isBulkAction && (
        <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-100">
          {selectedCards.length} cards selected
        </div>
      )}

      {menuItems.map((item, index) => {
        if (item.type === 'divider') {
          return <hr key={index} className="my-1 border-gray-100" />;
        }

        const Icon = item.icon;
        const textColor = item.variant === 'danger'
          ? 'text-red-700 hover:text-red-800'
          : item.variant === 'warning'
          ? 'text-orange-700 hover:text-orange-800'
          : 'text-gray-700 hover:text-gray-900';

        const bgColor = item.variant === 'danger'
          ? 'hover:bg-red-50'
          : item.variant === 'warning'
          ? 'hover:bg-orange-50'
          : 'hover:bg-gray-50';

        return (
          <button
            key={index}
            onClick={item.action}
            className={`w-full flex items-center justify-between px-3 py-2 text-sm transition-colors ${textColor} ${bgColor}`}
          >
            <div className="flex items-center space-x-3">
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </div>
            {item.shortcut && (
              <span className="text-xs text-gray-400">{item.shortcut}</span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default CardContextMenu;