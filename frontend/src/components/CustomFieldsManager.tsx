import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlusIcon,
  XMarkIcon,
  PencilIcon,
  TrashIcon,
  Bars3Icon,
  CheckIcon,
  ChevronDownIcon
} from '@heroicons/react/24/outline';
import { CustomField } from '../types';
import { useToastStore } from '../stores/toastStore';

interface CustomFieldsManagerProps {
  boardId: string;
  customFields: CustomField[];
  isOpen: boolean;
  onClose: () => void;
  onFieldCreate: (field: Omit<CustomField, 'id' | 'boardId' | 'position'>) => Promise<void>;
  onFieldUpdate: (fieldId: string, updates: Partial<CustomField>) => Promise<void>;
  onFieldDelete: (fieldId: string) => Promise<void>;
  onFieldReorder: (fieldIds: string[]) => Promise<void>;
}

const FIELD_TYPES = [
  { value: 'text', label: 'Text', icon: '📝' },
  { value: 'number', label: 'Number', icon: '🔢' },
  { value: 'date', label: 'Date', icon: '📅' },
  { value: 'dropdown', label: 'Dropdown', icon: '📋' },
  { value: 'checkbox', label: 'Checkbox', icon: '☑️' },
  { value: 'url', label: 'URL', icon: '🔗' }
] as const;

export const CustomFieldsManager: React.FC<CustomFieldsManagerProps> = ({
  boardId,
  customFields,
  isOpen,
  onClose,
  onFieldCreate,
  onFieldUpdate,
  onFieldDelete,
  onFieldReorder
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [newField, setNewField] = useState({
    name: '',
    type: 'text' as CustomField['type'],
    options: [] as string[],
    required: false
  });
  const [draggedField, setDraggedField] = useState<string | null>(null);

  const { addToast } = useToastStore();

  const handleCreateField = async () => {
    if (!newField.name.trim()) {
      addToast('Field name is required', 'error');
      return;
    }

    try {
      await onFieldCreate(newField);
      setNewField({ name: '', type: 'text', options: [], required: false });
      setIsCreating(false);
      addToast('Custom field created', 'success');
    } catch (error) {
      addToast('Failed to create custom field', 'error');
    }
  };

  const handleUpdateField = async (fieldId: string, updates: Partial<CustomField>) => {
    try {
      await onFieldUpdate(fieldId, updates);
      setEditingField(null);
      addToast('Custom field updated', 'success');
    } catch (error) {
      addToast('Failed to update custom field', 'error');
    }
  };

  const handleDeleteField = async (fieldId: string) => {
    if (!confirm('Are you sure you want to delete this custom field? This will remove all data for this field from all cards.')) {
      return;
    }

    try {
      await onFieldDelete(fieldId);
      addToast('Custom field deleted', 'success');
    } catch (error) {
      addToast('Failed to delete custom field', 'error');
    }
  };

  const addOption = () => {
    setNewField(prev => ({
      ...prev,
      options: [...prev.options, '']
    }));
  };

  const updateOption = (index: number, value: string) => {
    setNewField(prev => ({
      ...prev,
      options: prev.options.map((opt, i) => i === index ? value : opt)
    }));
  };

  const removeOption = (index: number) => {
    setNewField(prev => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index)
    }));
  };

  const handleDragStart = (fieldId: string) => {
    setDraggedField(fieldId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetFieldId: string) => {
    e.preventDefault();
    if (!draggedField || draggedField === targetFieldId) return;

    const sortedFields = [...customFields].sort((a, b) => a.position - b.position);
    const draggedIndex = sortedFields.findIndex(f => f.id === draggedField);
    const targetIndex = sortedFields.findIndex(f => f.id === targetFieldId);

    const reorderedFields = [...sortedFields];
    const [draggedItem] = reorderedFields.splice(draggedIndex, 1);
    reorderedFields.splice(targetIndex, 0, draggedItem);

    try {
      await onFieldReorder(reorderedFields.map(f => f.id));
      addToast('Custom fields reordered', 'success');
    } catch (error) {
      addToast('Failed to reorder custom fields', 'error');
    }

    setDraggedField(null);
  };

  const sortedFields = [...customFields].sort((a, b) => a.position - b.position);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

          <motion.div
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            className="relative bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                  <span className="text-blue-600 dark:text-blue-400">🏷️</span>
                </div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Custom Fields
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
              <div className="space-y-4">
                {/* Existing fields */}
                {sortedFields.map((field) => (
                  <motion.div
                    key={field.id}
                    layout
                    draggable
                    onDragStart={() => handleDragStart(field.id)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, field.id)}
                    className={`bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border-2 border-transparent hover:border-gray-200 dark:hover:border-gray-600 transition-colors cursor-move ${
                      draggedField === field.id ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Bars3Icon className="w-5 h-5 text-gray-400" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-lg">
                              {FIELD_TYPES.find(t => t.value === field.type)?.icon}
                            </span>
                            <h3 className="font-medium text-gray-900 dark:text-white">
                              {field.name}
                            </h3>
                            {field.required && (
                              <span className="text-xs bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full">
                                Required
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {FIELD_TYPES.find(t => t.value === field.type)?.label}
                            {field.options && field.options.length > 0 && (
                              <span> • {field.options.length} options</span>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditingField(field.id)}
                          className="p-2 text-gray-400 hover:text-blue-500 transition-colors"
                        >
                          <PencilIcon className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteField(field.id)}
                          className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {field.options && field.options.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {field.options.map((option, index) => (
                          <span
                            key={index}
                            className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 px-2 py-1 rounded-full"
                          >
                            {option}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ))}

                {/* Create new field */}
                {isCreating ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800"
                  >
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Field Name
                        </label>
                        <input
                          type="text"
                          value={newField.name}
                          onChange={(e) => setNewField(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Enter field name..."
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          autoFocus
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Field Type
                        </label>
                        <div className="relative">
                          <select
                            value={newField.type}
                            onChange={(e) => setNewField(prev => ({
                              ...prev,
                              type: e.target.value as CustomField['type'],
                              options: e.target.value === 'dropdown' ? [''] : []
                            }))}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                          >
                            {FIELD_TYPES.map((type) => (
                              <option key={type.value} value={type.value}>
                                {type.icon} {type.label}
                              </option>
                            ))}
                          </select>
                          <ChevronDownIcon className="absolute right-3 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
                        </div>
                      </div>

                      {newField.type === 'dropdown' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Options
                          </label>
                          <div className="space-y-2">
                            {newField.options.map((option, index) => (
                              <div key={index} className="flex gap-2">
                                <input
                                  type="text"
                                  value={option}
                                  onChange={(e) => updateOption(index, e.target.value)}
                                  placeholder={`Option ${index + 1}`}
                                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                                <button
                                  onClick={() => removeOption(index)}
                                  className="p-2 text-red-500 hover:text-red-700 transition-colors"
                                >
                                  <XMarkIcon className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                            <button
                              onClick={addOption}
                              className="text-sm text-blue-500 hover:text-blue-700 transition-colors"
                            >
                              + Add Option
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="required"
                          checked={newField.required}
                          onChange={(e) => setNewField(prev => ({ ...prev, required: e.target.checked }))}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <label htmlFor="required" className="text-sm text-gray-700 dark:text-gray-300">
                          Required field
                        </label>
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={handleCreateField}
                          className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                        >
                          <CheckIcon className="w-4 h-4" />
                          Create Field
                        </button>
                        <button
                          onClick={() => {
                            setIsCreating(false);
                            setNewField({ name: '', type: 'text', options: [], required: false });
                          }}
                          className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <button
                    onClick={() => setIsCreating(true)}
                    className="w-full p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-blue-400 dark:hover:border-blue-500 transition-colors group"
                  >
                    <div className="flex items-center justify-center gap-2 text-gray-500 dark:text-gray-400 group-hover:text-blue-500 dark:group-hover:text-blue-400">
                      <PlusIcon className="w-5 h-5" />
                      <span>Add Custom Field</span>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};