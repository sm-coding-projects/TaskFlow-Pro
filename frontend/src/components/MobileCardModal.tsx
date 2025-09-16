import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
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
  TagIcon,
  ShareIcon,
  ArchiveBoxIcon
} from '@heroicons/react/24/outline';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import useAuthStore from '../stores/authStore';
import { useBoardStore } from '../stores/boardStore';
import { CommentSection } from './CommentSection';
import BottomSheet from './BottomSheet';
import { useIsMobile } from '../hooks/useMobileGestures';

interface MobileCardModalProps {
  card: Card;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (card: Card) => void;
  onDelete: (cardId: string) => void;
  isMobile?: boolean;
}

const MobileCardModal: React.FC<MobileCardModalProps> = ({
  card,
  isOpen,
  onClose,
  onUpdate,
  onDelete,
  isMobile = false
}) => {
  const [editedCard, setEditedCard] = useState<Card>(card);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showMarkdownPreview, setShowMarkdownPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'comments' | 'activity'>('details');

  const { user } = useAuthStore();
  const { columns } = useBoardStore();
  const shouldUseMobile = useIsMobile() || isMobile;

  useEffect(() => {
    setEditedCard(card);
  }, [card]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onUpdate(editedCard);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(card.id);
    } finally {
      setIsDeleting(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-500 text-white';
      case 'high':
        return 'bg-orange-500 text-white';
      case 'medium':
        return 'bg-yellow-500 text-white';
      case 'low':
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const renderMarkdown = (text: string) => {
    const html = marked(text || '');
    return { __html: DOMPurify.sanitize(html) };
  };

  const TabButton: React.FC<{ id: string; label: string; isActive: boolean }> = ({ id, label, isActive }) => (
    <button
      onClick={() => setActiveTab(id as any)}
      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
        isActive
          ? 'bg-blue-500 text-white'
          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
      }`}
    >
      {label}
    </button>
  );

  const CardContent = () => (
    <div className="flex flex-col h-full">
      {/* Header with tabs for mobile */}
      {shouldUseMobile && (
        <div className="flex space-x-2 p-4 border-b border-gray-200 dark:border-gray-700">
          <TabButton id="details" label="Details" isActive={activeTab === 'details'} />
          <TabButton id="comments" label="Comments" isActive={activeTab === 'comments'} />
          <TabButton id="activity" label="Activity" isActive={activeTab === 'activity'} />
        </div>
      )}

      <div className="flex-1 overflow-auto">
        {activeTab === 'details' && (
          <div className="p-6 space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Title
              </label>
              <input
                type="text"
                value={editedCard.title}
                onChange={(e) => setEditedCard({ ...editedCard, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Card title..."
              />
            </div>

            {/* Description */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Description
                </label>
                <button
                  onClick={() => setShowMarkdownPreview(!showMarkdownPreview)}
                  className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  {showMarkdownPreview ? (
                    <>
                      <CodeBracketIcon className="w-4 h-4" />
                      Edit
                    </>
                  ) : (
                    <>
                      <EyeIcon className="w-4 h-4" />
                      Preview
                    </>
                  )}
                </button>
              </div>

              {showMarkdownPreview ? (
                <div
                  className="min-h-32 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800 prose prose-sm dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={renderMarkdown(editedCard.description || '')}
                />
              ) : (
                <textarea
                  value={editedCard.description || ''}
                  onChange={(e) => setEditedCard({ ...editedCard, description: e.target.value })}
                  className="w-full h-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                  placeholder="Add a description... (Markdown supported)"
                />
              )}
            </div>

            {/* Priority and Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <select
                  value={editedCard.priority}
                  onChange={(e) => setEditedCard({ ...editedCard, priority: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Column
                </label>
                <select
                  value={editedCard.columnId}
                  onChange={(e) => setEditedCard({ ...editedCard, columnId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {columns.map(column => (
                    <option key={column.id} value={column.id}>
                      {column.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Due Date
              </label>
              <input
                type="date"
                value={editedCard.dueDate ? new Date(editedCard.dueDate).toISOString().split('T')[0] : ''}
                onChange={(e) => setEditedCard({
                  ...editedCard,
                  dueDate: e.target.value ? new Date(e.target.value).toISOString() : undefined
                })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Labels */}
            {editedCard.labels && editedCard.labels.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Labels
                </label>
                <div className="flex flex-wrap gap-2">
                  {editedCard.labels.map(label => (
                    <span
                      key={label.id}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-white"
                      style={{ backgroundColor: label.color }}
                    >
                      {label.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Assignee */}
            {editedCard.assignee && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Assignee
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">
                      {editedCard.assignee.name?.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </span>
                  </div>
                  <span className="text-gray-900 dark:text-white">
                    {editedCard.assignee.name}
                  </span>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 pt-4">
              <div className="flex gap-3">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white rounded-lg transition-colors font-medium"
                >
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </motion.button>

                <button
                  onClick={onClose}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>

              {shouldUseMobile && (
                <div className="flex gap-3">
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors">
                    <ShareIcon className="w-4 h-4" />
                    Share
                  </button>

                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/20 rounded-lg transition-colors">
                    <ArchiveBoxIcon className="w-4 h-4" />
                    Archive
                  </button>

                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  >
                    <TrashIcon className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'comments' && (
          <div className="h-full">
            <CommentSection cardId={card.id} />
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="p-6">
            <div className="text-center text-gray-500 dark:text-gray-400">
              Activity feed coming soon...
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-60 p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-sm w-full"
          >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Delete Card
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Are you sure you want to delete "{card.title}"? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white rounded-lg transition-colors"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );

  if (shouldUseMobile) {
    return (
      <BottomSheet
        isOpen={isOpen}
        onClose={onClose}
        title={card.title}
        height="full"
        showHandle={true}
      >
        <CardContent />
      </BottomSheet>
    );
  }

  // Desktop modal fallback
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="relative bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden"
      >
        <CardContent />
      </motion.div>
    </div>
  );
};

export default MobileCardModal;