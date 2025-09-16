import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, Label, User } from '../types';
import {
  XMarkIcon,
  TrashIcon,
  FlagIcon,
  UserCircleIcon,
  CalendarIcon,
  DocumentTextIcon,
  EyeIcon,
  CodeBracketIcon,
  TagIcon
} from '@heroicons/react/24/outline';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import useAuthStore from '../stores/authStore';
import { useBoardStore } from '../stores/boardStore';
import { CommentSection } from './CommentSection';

interface CardModalProps {
  card: Card;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (card: Card) => void;
  onDelete: (cardId: string) => void;
}

const CardModal: React.FC<CardModalProps> = ({
  card,
  isOpen,
  onClose,
  onUpdate,
  onDelete
}) => {
  const [editedCard, setEditedCard] = useState<Card>(card);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showMarkdownPreview, setShowMarkdownPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  const modalRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const { user } = useAuthStore();
  const { columns } = useBoardStore();

  useEffect(() => {
    setEditedCard(card);
    setSelectedLabelIds(card.labels?.map(l => l.id) || []);
    setShowDeleteConfirm(false);
    setShowMarkdownPreview(false);
  }, [card]);

  useEffect(() => {
    if (isOpen) {
      // Fetch users
      fetch('/api/users')
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setUsers(data.data);
          }
        })
        .catch(console.error);

      // Fetch labels
      fetch('/api/boards/1/labels')
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setLabels(data.labels);
          }
        })
        .catch(console.error);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && titleInputRef.current) {
      titleInputRef.current.focus();
      titleInputRef.current.select();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showDeleteConfirm) {
        onClose();
      }
      if (e.metaKey || e.ctrlKey) {
        if (e.key === 's') {
          e.preventDefault();
          handleSave();
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSave();
        }
        if (e.key === 'd') {
          e.preventDefault();
          setShowDeleteConfirm(true);
        }
        if (e.key === 'p') {
          e.preventDefault();
          setShowMarkdownPreview(!showMarkdownPreview);
        }
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, showDeleteConfirm, showMarkdownPreview, editedCard]);

  const handleSave = async () => {
    if (!editedCard.title.trim()) return;

    setIsSaving(true);
    try {
      // Update card labels if changed
      if (selectedLabelIds.join(',') !== card.labels?.map(l => l.id).join(',')) {
        await fetch(`/api/cards/${card.id}/labels`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ labelIds: selectedLabelIds })
        });
      }

      // Update card with selected labels
      const updatedCard = {
        ...editedCard,
        labels: labels.filter(l => selectedLabelIds.includes(l.id))
      };
      await onUpdate(updatedCard);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleLabel = (labelId: string) => {
    setSelectedLabelIds(prev =>
      prev.includes(labelId)
        ? prev.filter(id => id !== labelId)
        : [...prev, labelId]
    );
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(card.id);
    } finally {
      setIsDeleting(false);
    }
  };

  const renderMarkdown = (text: string) => {
    const rawMarkup = marked(text || '');
    const cleanMarkup = DOMPurify.sanitize(rawMarkup as string);
    return { __html: cleanMarkup };
  };

  const currentColumn = columns.find(col => col.id === editedCard.columnId);

  const priorityOptions = [
    { value: 'low', label: 'Low', color: 'gray' },
    { value: 'medium', label: 'Medium', color: 'yellow' },
    { value: 'high', label: 'High', color: 'orange' },
    { value: 'urgent', label: 'Urgent', color: 'red' }
  ];

  const getPriorityColorClass = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400';
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={onClose}
          />

          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
          >
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex">
              {/* Main card details section */}
              <div className="flex-1 flex flex-col">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <input
                        ref={titleInputRef}
                        type="text"
                        value={editedCard.title}
                        onChange={(e) => setEditedCard({ ...editedCard, title: e.target.value })}
                        className="text-xl font-semibold bg-transparent border-none outline-none text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 rounded px-2 -ml-2"
                        placeholder="Card title..."
                      />
                      <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${getPriorityColorClass(editedCard.priority || 'medium')}`}>
                        {editedCard.priority || 'medium'}
                      </span>
                    </div>
                    <button
                      onClick={onClose}
                      className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                      <XMarkIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                    </button>
                  </div>

                  {currentColumn && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                      in {currentColumn.title}
                    </p>
                  )}
                </div>

                <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                        <DocumentTextIcon className="w-4 h-4" />
                        Description
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setShowMarkdownPreview(!showMarkdownPreview)}
                          className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
                            showMarkdownPreview
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                              : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                          }`}
                        >
                          {showMarkdownPreview ? (
                            <>
                              <CodeBracketIcon className="w-3 h-3" />
                              Edit
                            </>
                          ) : (
                            <>
                              <EyeIcon className="w-3 h-3" />
                              Preview
                            </>
                          )}
                        </button>
                        <kbd className="text-xs bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">
                          ⌘P
                        </kbd>
                      </div>
                    </div>
                    {showMarkdownPreview ? (
                      <div
                        className="prose prose-sm dark:prose-invert max-w-none p-4 bg-gray-50 dark:bg-gray-900 rounded-lg min-h-[150px]"
                        dangerouslySetInnerHTML={renderMarkdown(editedCard.description || '')}
                      />
                    ) : (
                      <textarea
                        value={editedCard.description || ''}
                        onChange={(e) => setEditedCard({ ...editedCard, description: e.target.value })}
                        placeholder="Add a description... (Markdown supported)"
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        rows={6}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        <FlagIcon className="w-4 h-4" />
                        Priority
                      </label>
                      <select
                        value={editedCard.priority || 'medium'}
                        onChange={(e) => setEditedCard({ ...editedCard, priority: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        {priorityOptions.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        <UserCircleIcon className="w-4 h-4" />
                        Assignee
                      </label>
                      <select
                        value={editedCard.assigneeId || ''}
                        onChange={(e) => setEditedCard({ ...editedCard, assigneeId: e.target.value || null })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Unassigned</option>
                        {users.map(u => (
                          <option key={u.id} value={u.id}>
                            {u.name || u.email}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      <TagIcon className="w-4 h-4" />
                      Labels
                    </label>
                    <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-2">
                      {labels.length > 0 ? (
                        labels.map(label => (
                          <label
                            key={label.id}
                            className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 p-1 rounded"
                          >
                            <input
                              type="checkbox"
                              checked={selectedLabelIds.includes(label.id)}
                              onChange={() => toggleLabel(label.id)}
                              className="rounded border-gray-300 dark:border-gray-600 text-blue-500"
                            />
                            <div
                              className="w-4 h-4 rounded"
                              style={{ backgroundColor: label.color }}
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                              {label.name}
                            </span>
                          </label>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          No labels available
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      <CalendarIcon className="w-4 h-4" />
                      Due Date
                    </label>
                    <input
                      type="date"
                      value={editedCard.dueDate ? new Date(editedCard.dueDate).toISOString().split('T')[0] : ''}
                      onChange={(e) => setEditedCard({
                        ...editedCard,
                        dueDate: e.target.value ? new Date(e.target.value).toISOString() : undefined
                      })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                </div>

                <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                  <div className="flex items-center justify-between">
                    <div>
                      {showDeleteConfirm ? (
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-red-600 dark:text-red-400">
                            Delete this card?
                          </span>
                          <button
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-sm font-medium rounded-lg transition-colors"
                          >
                            {isDeleting ? 'Deleting...' : 'Yes, Delete'}
                          </button>
                          <button
                            onClick={() => setShowDeleteConfirm(false)}
                            className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 text-sm font-medium rounded-lg transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setShowDeleteConfirm(true)}
                          className="flex items-center gap-2 px-3 py-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        >
                          <TrashIcon className="w-4 h-4" />
                          <span className="text-sm font-medium">Delete</span>
                          <kbd className="text-xs bg-red-100 dark:bg-red-900/30 px-1.5 py-0.5 rounded">
                            ⌘D
                          </kbd>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={onClose}
                        className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-medium rounded-lg transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSave}
                        disabled={isSaving || !editedCard.title.trim()}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                      >
                        {isSaving ? 'Saving...' : 'Save Changes'}
                        <kbd className="text-xs bg-blue-700 px-1.5 py-0.5 rounded">
                          ⌘S
                        </kbd>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Comments section */}
              <div className="w-96 border-l border-gray-200 dark:border-gray-700 flex flex-col">
                <div className="px-4 py-4 border-b border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Comments</h3>
                </div>
                <div className="flex-1">
                  <CommentSection cardId={card.id} />
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default CardModal;