import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RocketLaunchIcon,
  BuildingOfficeIcon,
  AcademicCapIcon,
  HeartIcon,
  CogIcon,
  PlusIcon,
  XMarkIcon,
  DocumentDuplicateIcon,
  StarIcon,
  EyeIcon,
  UserGroupIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';
import { BoardTemplate, TemplateColumn, TemplateCard } from '../types';
import { useToastStore } from '../stores/toastStore';
import { LazyImage } from './LazyImage';

interface BoardTemplatesProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateFromTemplate: (template: BoardTemplate) => Promise<void>;
  onSaveAsTemplate: (boardData: any) => Promise<void>;
}

// Predefined templates
const PREDEFINED_TEMPLATES: BoardTemplate[] = [
  {
    id: 'software-dev',
    name: 'Software Development',
    description: 'Perfect for agile development teams with sprint planning and bug tracking',
    thumbnail: '/templates/software-dev.png',
    columns: [
      { title: 'Backlog', position: 0, color: '#6B7280' },
      { title: 'In Progress', position: 1, color: '#3B82F6' },
      { title: 'Code Review', position: 2, color: '#F59E0B' },
      { title: 'Testing', position: 3, color: '#8B5CF6' },
      { title: 'Done', position: 4, color: '#10B981' }
    ],
    sampleCards: [
      { title: 'User Authentication System', description: 'Implement login/logout functionality', columnIndex: 0, priority: 'high', position: 0 },
      { title: 'API Documentation', description: 'Write comprehensive API docs', columnIndex: 0, priority: 'medium', position: 1 },
      { title: 'Database Migration', description: 'Update user schema', columnIndex: 1, priority: 'urgent', position: 0 },
      { title: 'Bug Fix: Login Issue', description: 'Fix authentication redirect', columnIndex: 2, priority: 'high', position: 0 },
      { title: 'Unit Tests', description: 'Write tests for auth module', columnIndex: 3, priority: 'medium', position: 0 }
    ],
    customFields: [
      { id: 'story-points', boardId: '', name: 'Story Points', type: 'number', position: 0 },
      { id: 'sprint', boardId: '', name: 'Sprint', type: 'dropdown', options: ['Sprint 1', 'Sprint 2', 'Sprint 3'], position: 1 }
    ],
    isPublic: true,
    createdBy: 'TaskFlow Team',
    createdAt: new Date().toISOString(),
    usageCount: 1250
  },
  {
    id: 'content-creation',
    name: 'Content Creation',
    description: 'Streamline your content workflow from ideation to publication',
    thumbnail: '/templates/content-creation.png',
    columns: [
      { title: 'Ideas', position: 0, color: '#F59E0B' },
      { title: 'Writing', position: 1, color: '#3B82F6' },
      { title: 'Review & Edit', position: 2, color: '#8B5CF6' },
      { title: 'Scheduled', position: 3, color: '#06B6D4' },
      { title: 'Published', position: 4, color: '#10B981' }
    ],
    sampleCards: [
      { title: 'React Performance Tips', description: '10 ways to optimize React apps', columnIndex: 0, priority: 'medium', position: 0 },
      { title: 'TypeScript Guide', description: 'Beginner-friendly TypeScript tutorial', columnIndex: 1, priority: 'high', position: 0 },
      { title: 'Weekly Newsletter', description: 'Tech news roundup for this week', columnIndex: 2, priority: 'medium', position: 0 },
      { title: 'Social Media Post', description: 'Announce new feature release', columnIndex: 3, priority: 'low', position: 0 }
    ],
    customFields: [
      { id: 'platform', boardId: '', name: 'Platform', type: 'dropdown', options: ['Blog', 'Twitter', 'LinkedIn', 'YouTube'], position: 0 },
      { id: 'publish-date', boardId: '', name: 'Publish Date', type: 'date', position: 1 },
      { id: 'word-count', boardId: '', name: 'Word Count', type: 'number', position: 2 }
    ],
    isPublic: true,
    createdBy: 'TaskFlow Team',
    createdAt: new Date().toISOString(),
    usageCount: 890
  },
  {
    id: 'event-planning',
    name: 'Event Planning',
    description: 'Organize any event from conception to execution',
    thumbnail: '/templates/event-planning.png',
    columns: [
      { title: 'Planning', position: 0, color: '#8B5CF6' },
      { title: 'Vendor Contact', position: 1, color: '#F59E0B' },
      { title: 'Confirmed', position: 2, color: '#06B6D4' },
      { title: 'In Progress', position: 3, color: '#3B82F6' },
      { title: 'Completed', position: 4, color: '#10B981' }
    ],
    sampleCards: [
      { title: 'Book Venue', description: 'Find and book event location', columnIndex: 0, priority: 'urgent', position: 0 },
      { title: 'Catering Service', description: 'Contact catering companies', columnIndex: 1, priority: 'high', position: 0 },
      { title: 'Sound System', description: 'Rent audio equipment', columnIndex: 2, priority: 'medium', position: 0 },
      { title: 'Send Invitations', description: 'Design and send event invites', columnIndex: 3, priority: 'high', position: 0 }
    ],
    customFields: [
      { id: 'budget', boardId: '', name: 'Budget', type: 'number', position: 0 },
      { id: 'vendor', boardId: '', name: 'Vendor', type: 'text', position: 1 },
      { id: 'deadline', boardId: '', name: 'Deadline', type: 'date', position: 2 }
    ],
    isPublic: true,
    createdBy: 'TaskFlow Team',
    createdAt: new Date().toISOString(),
    usageCount: 620
  },
  {
    id: 'personal-goals',
    name: 'Personal Goals',
    description: 'Track and achieve your personal objectives',
    thumbnail: '/templates/personal-goals.png',
    columns: [
      { title: 'Someday', position: 0, color: '#6B7280' },
      { title: 'This Month', position: 1, color: '#F59E0B' },
      { title: 'This Week', position: 2, color: '#3B82F6' },
      { title: 'Today', position: 3, color: '#DC2626' },
      { title: 'Achieved', position: 4, color: '#10B981' }
    ],
    sampleCards: [
      { title: 'Learn Spanish', description: 'Complete online Spanish course', columnIndex: 0, priority: 'medium', position: 0 },
      { title: 'Read 12 Books', description: 'Read one book per month', columnIndex: 1, priority: 'low', position: 0 },
      { title: 'Morning Exercise', description: '30 minutes of exercise daily', columnIndex: 2, priority: 'high', position: 0 },
      { title: 'Meditate', description: '10 minutes mindfulness', columnIndex: 3, priority: 'medium', position: 0 }
    ],
    customFields: [
      { id: 'category', boardId: '', name: 'Category', type: 'dropdown', options: ['Health', 'Learning', 'Career', 'Personal'], position: 0 },
      { id: 'target-date', boardId: '', name: 'Target Date', type: 'date', position: 1 },
      { id: 'progress', boardId: '', name: 'Progress %', type: 'number', position: 2 }
    ],
    isPublic: true,
    createdBy: 'TaskFlow Team',
    createdAt: new Date().toISOString(),
    usageCount: 1560
  },
  {
    id: 'sales-pipeline',
    name: 'Sales Pipeline',
    description: 'Manage leads and track sales opportunities',
    thumbnail: '/templates/sales-pipeline.png',
    columns: [
      { title: 'Leads', position: 0, color: '#6B7280' },
      { title: 'Qualified', position: 1, color: '#F59E0B' },
      { title: 'Proposal', position: 2, color: '#3B82F6' },
      { title: 'Negotiation', position: 3, color: '#8B5CF6' },
      { title: 'Closed Won', position: 4, color: '#10B981' }
    ],
    sampleCards: [
      { title: 'Acme Corp', description: 'Enterprise software solution', columnIndex: 0, priority: 'high', position: 0 },
      { title: 'TechStart Inc', description: 'SaaS integration project', columnIndex: 1, priority: 'medium', position: 0 },
      { title: 'Global Industries', description: 'Custom development', columnIndex: 2, priority: 'high', position: 0 },
      { title: 'Local Business', description: 'Website redesign', columnIndex: 3, priority: 'low', position: 0 }
    ],
    customFields: [
      { id: 'deal-value', boardId: '', name: 'Deal Value', type: 'number', position: 0 },
      { id: 'close-date', boardId: '', name: 'Expected Close', type: 'date', position: 1 },
      { id: 'contact', boardId: '', name: 'Contact Person', type: 'text', position: 2 }
    ],
    isPublic: true,
    createdBy: 'TaskFlow Team',
    createdAt: new Date().toISOString(),
    usageCount: 780
  }
];

export const BoardTemplatesModal: React.FC<BoardTemplatesProps> = ({
  isOpen,
  onClose,
  onCreateFromTemplate,
  onSaveAsTemplate
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [templates, setTemplates] = useState<BoardTemplate[]>(PREDEFINED_TEMPLATES);
  const [previewTemplate, setPreviewTemplate] = useState<BoardTemplate | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const { addToast } = useToastStore();

  // Load favorites from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('favoriteTemplates');
    if (stored) {
      setFavorites(new Set(JSON.parse(stored)));
    }
  }, []);

  // Categories for filtering
  const categories = [
    { id: 'all', name: 'All Templates', icon: DocumentDuplicateIcon },
    { id: 'business', name: 'Business', icon: BuildingOfficeIcon },
    { id: 'development', name: 'Development', icon: CogIcon },
    { id: 'personal', name: 'Personal', icon: HeartIcon },
    { id: 'education', name: 'Education', icon: AcademicCapIcon }
  ];

  // Filter templates
  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'all' ||
                           (selectedCategory === 'business' && ['sales-pipeline', 'event-planning'].includes(template.id)) ||
                           (selectedCategory === 'development' && template.id === 'software-dev') ||
                           (selectedCategory === 'personal' && template.id === 'personal-goals') ||
                           (selectedCategory === 'education' && template.id === 'content-creation');

    return matchesSearch && matchesCategory;
  });

  // Toggle favorite
  const toggleFavorite = (templateId: string) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(templateId)) {
      newFavorites.delete(templateId);
    } else {
      newFavorites.add(templateId);
    }
    setFavorites(newFavorites);
    localStorage.setItem('favoriteTemplates', JSON.stringify([...newFavorites]));
  };

  // Create board from template
  const handleCreateFromTemplate = async (template: BoardTemplate) => {
    setIsCreating(true);
    try {
      await onCreateFromTemplate(template);
      addToast(`Board created from "${template.name}" template`, 'success');
      onClose();
    } catch (error) {
      addToast('Failed to create board from template', 'error');
    } finally {
      setIsCreating(false);
    }
  };

  // Get template icon
  const getTemplateIcon = (templateId: string) => {
    switch (templateId) {
      case 'software-dev': return CogIcon;
      case 'content-creation': return AcademicCapIcon;
      case 'event-planning': return BuildingOfficeIcon;
      case 'personal-goals': return HeartIcon;
      case 'sales-pipeline': return RocketLaunchIcon;
      default: return DocumentDuplicateIcon;
    }
  };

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
            className="relative bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                  <DocumentDuplicateIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Board Templates
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Start with a pre-built template or create your own
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <div className="flex h-[calc(90vh-140px)]">
              {/* Sidebar */}
              <div className="w-64 bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 p-4">
                {/* Search */}
                <div className="mb-4">
                  <input
                    type="text"
                    placeholder="Search templates..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Categories */}
                <div className="space-y-1">
                  <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                    Categories
                  </h3>
                  {categories.map((category) => {
                    const Icon = category.icon;
                    return (
                      <button
                        key={category.id}
                        onClick={() => setSelectedCategory(category.id)}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                          selectedCategory === category.id
                            ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {category.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {previewTemplate ? (
                  // Template Preview
                  <div>
                    <button
                      onClick={() => setPreviewTemplate(null)}
                      className="mb-4 text-blue-600 hover:text-blue-500 dark:text-blue-400 text-sm font-medium"
                    >
                      ← Back to templates
                    </button>

                    <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6">
                      <div className="flex items-start justify-between mb-6">
                        <div className="flex items-center gap-4">
                          {previewTemplate.thumbnail ? (
                            <LazyImage
                              src={previewTemplate.thumbnail}
                              alt={previewTemplate.name}
                              width={80}
                              height={80}
                              className="rounded-lg"
                            />
                          ) : (
                            <div className="w-20 h-20 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                              {React.createElement(getTemplateIcon(previewTemplate.id), {
                                className: 'w-8 h-8 text-gray-500'
                              })}
                            </div>
                          )}
                          <div>
                            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                              {previewTemplate.name}
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 mt-1">
                              {previewTemplate.description}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
                              <span className="flex items-center gap-1">
                                <UserGroupIcon className="w-4 h-4" />
                                {previewTemplate.usageCount} uses
                              </span>
                              <span className="flex items-center gap-1">
                                <ClockIcon className="w-4 h-4" />
                                {new Date(previewTemplate.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => toggleFavorite(previewTemplate.id)}
                            className="p-2 text-gray-400 hover:text-yellow-500 transition-colors"
                          >
                            {favorites.has(previewTemplate.id) ? (
                              <StarSolidIcon className="w-5 h-5 text-yellow-500" />
                            ) : (
                              <StarIcon className="w-5 h-5" />
                            )}
                          </button>
                          <button
                            onClick={() => handleCreateFromTemplate(previewTemplate)}
                            disabled={isCreating}
                            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white rounded-lg transition-colors font-medium"
                          >
                            {isCreating ? 'Creating...' : 'Use Template'}
                          </button>
                        </div>
                      </div>

                      {/* Columns Preview */}
                      <div className="mb-6">
                        <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                          Board Structure
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                          {previewTemplate.columns.map((column, index) => (
                            <div
                              key={index}
                              className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700"
                            >
                              <div className="flex items-center gap-2 mb-2">
                                <div
                                  className="w-3 h-3 rounded-full"
                                  style={{ backgroundColor: column.color }}
                                />
                                <h5 className="font-medium text-gray-900 dark:text-white text-sm">
                                  {column.title}
                                </h5>
                              </div>
                              <div className="space-y-2">
                                {previewTemplate.sampleCards?.filter(card => card.columnIndex === index).map((card, cardIndex) => (
                                  <div
                                    key={cardIndex}
                                    className="bg-gray-50 dark:bg-gray-700 rounded p-2"
                                  >
                                    <p className="text-xs font-medium text-gray-900 dark:text-white">
                                      {card.title}
                                    </p>
                                    <div className="flex items-center gap-1 mt-1">
                                      <span className={`inline-block w-2 h-2 rounded-full ${
                                        card.priority === 'urgent' ? 'bg-red-500' :
                                        card.priority === 'high' ? 'bg-orange-500' :
                                        card.priority === 'medium' ? 'bg-yellow-500' :
                                        'bg-green-500'
                                      }`} />
                                      <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                                        {card.priority}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Custom Fields */}
                      {previewTemplate.customFields && previewTemplate.customFields.length > 0 && (
                        <div>
                          <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                            Custom Fields
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {previewTemplate.customFields.map((field, index) => (
                              <div
                                key={index}
                                className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700"
                              >
                                <h5 className="font-medium text-gray-900 dark:text-white text-sm">
                                  {field.name}
                                </h5>
                                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                                  {field.type}
                                  {field.options && ` (${field.options.length} options)`}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  // Templates Grid
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          Choose a Template
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''} found
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredTemplates.map((template) => {
                        const Icon = getTemplateIcon(template.id);
                        return (
                          <motion.div
                            key={template.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:shadow-lg transition-shadow"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                {template.thumbnail ? (
                                  <LazyImage
                                    src={template.thumbnail}
                                    alt={template.name}
                                    width={48}
                                    height={48}
                                    className="rounded-lg"
                                  />
                                ) : (
                                  <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                                    <Icon className="w-6 h-6 text-gray-500" />
                                  </div>
                                )}
                                <div>
                                  <h4 className="font-semibold text-gray-900 dark:text-white">
                                    {template.name}
                                  </h4>
                                  <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {template.usageCount} uses
                                  </p>
                                </div>
                              </div>
                              <button
                                onClick={() => toggleFavorite(template.id)}
                                className="p-1 text-gray-400 hover:text-yellow-500 transition-colors"
                              >
                                {favorites.has(template.id) ? (
                                  <StarSolidIcon className="w-4 h-4 text-yellow-500" />
                                ) : (
                                  <StarIcon className="w-4 h-4" />
                                )}
                              </button>
                            </div>

                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                              {template.description}
                            </p>

                            <div className="flex gap-2">
                              <button
                                onClick={() => setPreviewTemplate(template)}
                                className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-sm"
                              >
                                <EyeIcon className="w-4 h-4" />
                                Preview
                              </button>
                              <button
                                onClick={() => handleCreateFromTemplate(template)}
                                disabled={isCreating}
                                className="flex-1 px-3 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white rounded-lg transition-colors text-sm font-medium"
                              >
                                Use Template
                              </button>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>

                    {filteredTemplates.length === 0 && (
                      <div className="text-center py-12">
                        <DocumentDuplicateIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                          No templates found
                        </h3>
                        <p className="text-gray-500 dark:text-gray-400">
                          Try adjusting your search or browse different categories.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};