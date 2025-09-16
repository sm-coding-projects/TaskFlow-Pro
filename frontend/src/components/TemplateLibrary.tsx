import React, { useState, useEffect } from 'react';
import { X, Plus, Search, BookOpen, FileText, Bug, Lightbulb, Users, Tag, Copy, Trash2, Edit3 } from 'lucide-react';

interface CardTemplate {
  id: number;
  name: string;
  description?: string;
  category: string;
  title: string;
  content?: string;
  priority: string;
  labels?: string;
  variables?: string;
  usageCount: number;
  isPublic: boolean;
  creator: {
    id: number;
    name: string;
    avatarColor: string;
  };
  createdAt: string;
}

interface TemplateLibraryProps {
  isOpen: boolean;
  onClose: () => void;
  boardId: number;
  userId: number;
  onCreateCard?: (template: CardTemplate, columnId: number) => void;
}

const TemplateLibrary: React.FC<TemplateLibraryProps> = ({
  isOpen,
  onClose,
  boardId,
  userId,
  onCreateCard
}) => {
  const [templates, setTemplates] = useState<CardTemplate[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CardTemplate | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'Task',
    title: '',
    content: '',
    priority: 'medium',
    labels: '',
    isPublic: false
  });

  const categoryIcons = {
    'Task': FileText,
    'Bug Report': Bug,
    'Feature Request': Lightbulb,
    'Meeting Notes': Users
  };

  const priorityColors = {
    low: 'bg-green-100 text-green-800',
    medium: 'bg-yellow-100 text-yellow-800',
    high: 'bg-orange-100 text-orange-800',
    urgent: 'bg-red-100 text-red-800'
  };

  useEffect(() => {
    if (isOpen) {
      loadTemplates();
    }
  }, [isOpen, boardId]);

  useEffect(() => {
    if (searchQuery || selectedCategory !== 'all') {
      loadTemplates();
    }
  }, [searchQuery, selectedCategory]);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (searchQuery) params.append('search', searchQuery);

      const response = await fetch(`/api/boards/${boardId}/templates?${params}`);
      if (response.ok) {
        const data = await response.json();
        setTemplates(data.templates);
        setCategories(['all', ...data.categories]);
      }
    } catch (error) {
      console.error('Error loading templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.title) return;

    try {
      const response = await fetch(`/api/boards/${boardId}/templates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          labels: formData.labels ? formData.labels.split(',').map(l => l.trim()) : [],
          createdBy: userId
        }),
      });

      if (response.ok) {
        setShowCreateForm(false);
        resetForm();
        loadTemplates();
      }
    } catch (error) {
      console.error('Error creating template:', error);
    }
  };

  const handleUpdateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate || !formData.name || !formData.title) return;

    try {
      const response = await fetch(`/api/templates/${editingTemplate.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          labels: formData.labels ? formData.labels.split(',').map(l => l.trim()) : []
        }),
      });

      if (response.ok) {
        setEditingTemplate(null);
        resetForm();
        loadTemplates();
      }
    } catch (error) {
      console.error('Error updating template:', error);
    }
  };

  const handleDeleteTemplate = async (templateId: number) => {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      const response = await fetch(`/api/templates/${templateId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        loadTemplates();
      }
    } catch (error) {
      console.error('Error deleting template:', error);
    }
  };

  const handleUseTemplate = async (template: CardTemplate) => {
    // This would typically open a column selector or use the current column
    // For now, we'll emit an event that the parent can handle
    if (onCreateCard) {
      // Assuming we're creating in the first column for demo
      onCreateCard(template, 1);
    }
    onClose();
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: 'Task',
      title: '',
      content: '',
      priority: 'medium',
      labels: '',
      isPublic: false
    });
  };

  const openEditForm = (template: CardTemplate) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      description: template.description || '',
      category: template.category,
      title: template.title,
      content: template.content || '',
      priority: template.priority,
      labels: template.labels ? JSON.parse(template.labels).join(', ') : '',
      isPublic: template.isPublic
    });
    setShowCreateForm(true);
  };

  const substitutePreviewVariables = (text: string) => {
    const now = new Date();
    const variables = {
      date: now.toLocaleDateString(),
      time: now.toLocaleTimeString(),
      user: 'Current User',
      sprint: 'Sprint 23'
    };

    return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return variables[key as keyof typeof variables] || match;
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold">Template Library</h2>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                setShowCreateForm(true);
                setEditingTemplate(null);
                resetForm();
              }}
              className="flex items-center space-x-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>New Template</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div className="w-64 border-r p-4 space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Categories */}
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Categories</h3>
              <div className="space-y-1">
                {categories.map((category) => {
                  const Icon = categoryIcons[category as keyof typeof categoryIcons] || FileText;
                  return (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`flex items-center space-x-2 w-full px-3 py-2 text-sm rounded-md transition-colors ${
                        selectedCategory === category
                          ? 'bg-blue-100 text-blue-700'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="capitalize">{category}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 p-6 overflow-y-auto">
            {showCreateForm ? (
              /* Create/Edit Form */
              <form onSubmit={editingTemplate ? handleUpdateTemplate : handleCreateTemplate} className="space-y-4">
                <h3 className="text-lg font-medium">
                  {editingTemplate ? 'Edit Template' : 'Create New Template'}
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Template Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Task">Task</option>
                      <option value="Bug Report">Bug Report</option>
                      <option value="Feature Request">Feature Request</option>
                      <option value="Meeting Notes">Meeting Notes</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Brief description of this template"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Card Title *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Use {{variables}} like {{date}}, {{user}}, {{sprint}}"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Card Content
                  </label>
                  <textarea
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Template content with {{variables}}"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Priority
                    </label>
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Labels
                    </label>
                    <input
                      type="text"
                      value={formData.labels}
                      onChange={(e) => setFormData({ ...formData, labels: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Comma-separated labels"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isPublic"
                    checked={formData.isPublic}
                    onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="isPublic" className="text-sm text-gray-700">
                    Share with all boards (public template)
                  </label>
                </div>

                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm(false);
                      setEditingTemplate(null);
                      resetForm();
                    }}
                    className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                  >
                    {editingTemplate ? 'Update Template' : 'Create Template'}
                  </button>
                </div>
              </form>
            ) : (
              /* Template List */
              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="inline-block h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : templates.length === 0 ? (
                  <div className="text-center py-8">
                    <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No templates found</p>
                    <p className="text-sm text-gray-400">Create your first template to get started</p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {templates.map((template) => {
                      const Icon = categoryIcons[template.category as keyof typeof categoryIcons] || FileText;
                      const labels = template.labels ? JSON.parse(template.labels) : [];

                      return (
                        <div
                          key={template.id}
                          className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-start space-x-3">
                              <Icon className="h-5 w-5 text-gray-500 mt-0.5" />
                              <div>
                                <h3 className="font-medium text-gray-900">{template.name}</h3>
                                {template.description && (
                                  <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                                )}
                                <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                                  <span>By {template.creator.name}</span>
                                  <span>Used {template.usageCount} times</span>
                                  <span>{new Date(template.createdAt).toLocaleDateString()}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-1">
                              <span className={`px-2 py-1 rounded-full text-xs ${priorityColors[template.priority as keyof typeof priorityColors]}`}>
                                {template.priority}
                              </span>
                              {template.creator.id === userId && (
                                <>
                                  <button
                                    onClick={() => openEditForm(template)}
                                    className="p-1 text-gray-400 hover:text-blue-600"
                                    title="Edit template"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTemplate(template.id)}
                                    className="p-1 text-gray-400 hover:text-red-600"
                                    title="Delete template"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Preview */}
                          <div className="bg-gray-50 rounded p-3 mb-3">
                            <h4 className="font-medium text-sm text-gray-900 mb-1">
                              {substitutePreviewVariables(template.title)}
                            </h4>
                            {template.content && (
                              <p className="text-sm text-gray-600">
                                {substitutePreviewVariables(template.content)}
                              </p>
                            )}
                          </div>

                          {/* Labels */}
                          {labels.length > 0 && (
                            <div className="flex items-center space-x-2 mb-3">
                              <Tag className="h-3 w-3 text-gray-400" />
                              <div className="flex flex-wrap gap-1">
                                {labels.map((label: string, index: number) => (
                                  <span
                                    key={index}
                                    className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                                  >
                                    {label}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Actions */}
                          <div className="flex justify-end">
                            <button
                              onClick={() => handleUseTemplate(template)}
                              className="flex items-center space-x-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors text-sm"
                            >
                              <Copy className="h-3 w-3" />
                              <span>Use Template</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemplateLibrary;