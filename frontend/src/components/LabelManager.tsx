import React, { useState, useEffect } from 'react';
import { X, Plus, Edit2, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Label {
  id: string;
  name: string;
  color: string;
  boardId: string;
}

interface LabelManagerProps {
  boardId: string;
  isOpen: boolean;
  onClose: () => void;
}

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16',
  '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
  '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  '#ec4899', '#f43f5e', '#64748b', '#475569', '#1e293b'
];

export default function LabelManager({ boardId, isOpen, onClose }: LabelManagerProps) {
  const [labels, setLabels] = useState<Label[]>([]);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState('#3b82f6');
  const [editingLabel, setEditingLabel] = useState<Label | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchLabels();
    }
  }, [isOpen, boardId]);

  const fetchLabels = async () => {
    try {
      const response = await fetch(`/api/boards/${boardId}/labels`);
      const data = await response.json();
      if (data.success) {
        setLabels(data.labels);
      }
    } catch (error) {
      console.error('Failed to fetch labels:', error);
    }
  };

  const createLabel = async () => {
    if (!newLabelName.trim()) return;

    setLoading(true);
    try {
      const response = await fetch('/api/labels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardId,
          name: newLabelName,
          color: newLabelColor
        })
      });

      const data = await response.json();
      if (data.success) {
        setLabels([...labels, data.label]);
        setNewLabelName('');
        setNewLabelColor('#3b82f6');
        setShowColorPicker(false);
      }
    } catch (error) {
      console.error('Failed to create label:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateLabel = async () => {
    if (!editingLabel || !editingLabel.name.trim()) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/labels/${editingLabel.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editingLabel.name,
          color: editingLabel.color
        })
      });

      const data = await response.json();
      if (data.success) {
        setLabels(labels.map(l => l.id === editingLabel.id ? data.label : l));
        setEditingLabel(null);
      }
    } catch (error) {
      console.error('Failed to update label:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteLabel = async (labelId: string) => {
    if (!confirm('Are you sure you want to delete this label?')) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/labels/${labelId}`, {
        method: 'DELETE'
      });

      const data = await response.json();
      if (data.success) {
        setLabels(labels.filter(l => l.id !== labelId));
      }
    } catch (error) {
      console.error('Failed to delete label:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Manage Labels</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </button>
          </div>

          <div className="mb-6">
            <div className="flex gap-2 mb-2">
              <div className="flex-1">
                <input
                  type="text"
                  value={newLabelName}
                  onChange={e => setNewLabelName(e.target.value)}
                  placeholder="New label name..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onKeyDown={e => e.key === 'Enter' && createLabel()}
                />
              </div>
              <div className="relative">
                <button
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className="w-10 h-10 rounded-lg border-2 border-gray-300 dark:border-gray-600"
                  style={{ backgroundColor: newLabelColor }}
                />
                {showColorPicker && (
                  <div className="absolute top-12 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-3 grid grid-cols-5 gap-2 z-10">
                    {PRESET_COLORS.map(color => (
                      <button
                        key={color}
                        onClick={() => {
                          setNewLabelColor(color);
                          setShowColorPicker(false);
                        }}
                        className="w-8 h-8 rounded border-2 border-gray-300 dark:border-gray-600 hover:scale-110 transition-transform"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={createLabel}
                disabled={loading || !newLabelName.trim()}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2">
            {labels.map(label => (
              <motion.div
                key={label.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                {editingLabel?.id === label.id ? (
                  <>
                    <input
                      type="text"
                      value={editingLabel.name}
                      onChange={e => setEditingLabel({ ...editingLabel, name: e.target.value })}
                      className="flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      onKeyDown={e => {
                        if (e.key === 'Enter') updateLabel();
                        if (e.key === 'Escape') setEditingLabel(null);
                      }}
                      autoFocus
                    />
                    <input
                      type="color"
                      value={editingLabel.color}
                      onChange={e => setEditingLabel({ ...editingLabel, color: e.target.value })}
                      className="w-8 h-8 rounded cursor-pointer"
                    />
                    <button
                      onClick={updateLabel}
                      className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/20 rounded transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setEditingLabel(null)}
                      className="p-1.5 text-gray-600 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <div
                      className="w-8 h-8 rounded"
                      style={{ backgroundColor: label.color }}
                    />
                    <span className="flex-1 text-gray-900 dark:text-white font-medium">
                      {label.name}
                    </span>
                    <button
                      onClick={() => setEditingLabel(label)}
                      className="p-1.5 text-gray-600 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteLabel(label.id)}
                      className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/20 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}