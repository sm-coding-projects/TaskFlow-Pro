import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DocumentArrowDownIcon,
  DocumentArrowUpIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { useBoardStore } from '../stores/boardStore';
import { useToastStore } from '../stores/toastStore';
import { Card, Column } from '../types';
import { CSVLink } from 'react-csv';

interface ExportImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'export' | 'import';
}

interface CSVCard {
  title: string;
  description: string;
  column: string;
  priority: string;
  assignee: string;
  dueDate: string;
  labels: string;
  createdAt: string;
  updatedAt: string;
}

export const ExportImportModal: React.FC<ExportImportModalProps> = ({
  isOpen,
  onClose,
  type
}) => {
  const [exportFormat, setExportFormat] = useState<'json' | 'csv'>('json');
  const [importData, setImportData] = useState<string>('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<CSVCard[]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { board, columns, cards, createCard } = useBoardStore();
  const { addToast } = useToastStore();

  // Export functionality
  const generateExportData = () => {
    const boardData = {
      board: {
        id: board?.id,
        name: board?.name,
        exportedAt: new Date().toISOString(),
        version: '1.0'
      },
      columns: columns.map(col => ({
        id: col.id,
        title: col.title,
        position: col.position
      })),
      cards: cards.map(card => ({
        id: card.id,
        title: card.title,
        description: card.description,
        columnId: card.columnId,
        columnTitle: columns.find(c => c.id === card.columnId)?.title,
        priority: card.priority,
        assignee: card.assignee?.name,
        assigneeEmail: card.assignee?.email,
        dueDate: card.dueDate,
        labels: card.labels?.map(l => l.name).join(', '),
        position: card.position,
        createdAt: card.createdAt,
        updatedAt: card.updatedAt
      }))
    };

    if (exportFormat === 'json') {
      return JSON.stringify(boardData, null, 2);
    } else {
      // Convert to CSV format
      const csvData: CSVCard[] = cards.map(card => ({
        title: card.title,
        description: card.description || '',
        column: columns.find(c => c.id === card.columnId)?.title || '',
        priority: card.priority,
        assignee: card.assignee?.name || '',
        dueDate: card.dueDate || '',
        labels: card.labels?.map(l => l.name).join(', ') || '',
        createdAt: card.createdAt,
        updatedAt: card.updatedAt
      }));
      return csvData;
    }
  };

  const downloadJSON = () => {
    const data = generateExportData() as string;
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskflow-board-${board?.name || 'export'}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addToast('Board exported successfully', 'success');
    onClose();
  };

  // Import functionality
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportFile(file);
    const reader = new FileReader();

    reader.onload = (e) => {
      const content = e.target?.result as string;
      setImportData(content);

      if (file.name.endsWith('.csv')) {
        parseCsvPreview(content);
      } else if (file.name.endsWith('.json')) {
        parseJsonPreview(content);
      }
    };

    reader.readAsText(file);
  };

  const parseCsvPreview = (csvContent: string) => {
    const lines = csvContent.split('\n').filter(line => line.trim());
    if (lines.length < 2) return;

    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const rows = lines.slice(1, 6); // Preview first 5 rows

    const preview: CSVCard[] = rows.map(row => {
      const values = row.split(',').map(v => v.trim().replace(/"/g, ''));
      const card: any = {};
      headers.forEach((header, index) => {
        card[header.toLowerCase()] = values[index] || '';
      });
      return card;
    });

    setImportPreview(preview);

    // Auto-detect column mapping
    const mapping: Record<string, string> = {};
    headers.forEach(header => {
      const lowerHeader = header.toLowerCase();
      if (lowerHeader.includes('title') || lowerHeader.includes('name')) {
        mapping[header] = 'title';
      } else if (lowerHeader.includes('desc')) {
        mapping[header] = 'description';
      } else if (lowerHeader.includes('column') || lowerHeader.includes('status')) {
        mapping[header] = 'column';
      } else if (lowerHeader.includes('priority')) {
        mapping[header] = 'priority';
      } else if (lowerHeader.includes('assignee') || lowerHeader.includes('owner')) {
        mapping[header] = 'assignee';
      } else if (lowerHeader.includes('due')) {
        mapping[header] = 'dueDate';
      } else if (lowerHeader.includes('label') || lowerHeader.includes('tag')) {
        mapping[header] = 'labels';
      }
    });
    setColumnMapping(mapping);
  };

  const parseJsonPreview = (jsonContent: string) => {
    try {
      const data = JSON.parse(jsonContent);
      if (data.cards && Array.isArray(data.cards)) {
        const preview = data.cards.slice(0, 5).map((card: any) => ({
          title: card.title || '',
          description: card.description || '',
          column: card.columnTitle || card.column || '',
          priority: card.priority || 'medium',
          assignee: card.assignee || '',
          dueDate: card.dueDate || '',
          labels: card.labels || '',
          createdAt: card.createdAt || '',
          updatedAt: card.updatedAt || ''
        }));
        setImportPreview(preview);
      }
    } catch (error) {
      addToast('Invalid JSON format', 'error');
    }
  };

  const handleImport = async () => {
    if (!importData) return;

    setIsProcessing(true);

    try {
      let cardsToImport: any[] = [];

      if (importFile?.name.endsWith('.csv')) {
        const lines = importData.split('\n').filter(line => line.trim());
        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
        const rows = lines.slice(1);

        cardsToImport = rows.map(row => {
          const values = row.split(',').map(v => v.trim().replace(/"/g, ''));
          const card: any = {};
          headers.forEach((header, index) => {
            const mappedField = columnMapping[header];
            if (mappedField) {
              card[mappedField] = values[index] || '';
            }
          });
          return card;
        });
      } else {
        const data = JSON.parse(importData);
        cardsToImport = data.cards || [];
      }

      // Import cards
      let importedCount = 0;
      const defaultColumn = columns[0];

      for (const cardData of cardsToImport) {
        if (!cardData.title) continue;

        let targetColumn = defaultColumn;
        if (cardData.column) {
          const foundColumn = columns.find(c =>
            c.title.toLowerCase() === cardData.column.toLowerCase()
          );
          if (foundColumn) {
            targetColumn = foundColumn;
          }
        }

        await createCard({
          title: cardData.title,
          description: cardData.description || '',
          columnId: targetColumn.id,
          priority: ['low', 'medium', 'high', 'urgent'].includes(cardData.priority)
            ? cardData.priority
            : 'medium',
          assigneeId: null, // TODO: Map assignees
          dueDate: cardData.dueDate ? new Date(cardData.dueDate).toISOString() : undefined
        });

        importedCount++;
      }

      addToast(`Successfully imported ${importedCount} cards`, 'success');
      onClose();
    } catch (error) {
      console.error('Import failed:', error);
      addToast('Failed to import data', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const csvHeaders = [
    { label: 'Title', key: 'title' },
    { label: 'Description', key: 'description' },
    { label: 'Column', key: 'column' },
    { label: 'Priority', key: 'priority' },
    { label: 'Assignee', key: 'assignee' },
    { label: 'Due Date', key: 'dueDate' },
    { label: 'Labels', key: 'labels' },
    { label: 'Created At', key: 'createdAt' },
    { label: 'Updated At', key: 'updatedAt' }
  ];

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
                {type === 'export' ? (
                  <DocumentArrowDownIcon className="w-6 h-6 text-blue-500" />
                ) : (
                  <DocumentArrowUpIcon className="w-6 h-6 text-green-500" />
                )}
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {type === 'export' ? 'Export Board' : 'Import Cards'}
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
            <div className="p-6 overflow-y-auto">
              {type === 'export' ? (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                      Export Format
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        onClick={() => setExportFormat('json')}
                        className={`p-4 border-2 rounded-lg transition-colors ${
                          exportFormat === 'json'
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                            : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                        }`}
                      >
                        <div className="text-left">
                          <h4 className="font-medium text-gray-900 dark:text-white">JSON</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            Complete board data with full structure
                          </p>
                        </div>
                      </button>

                      <button
                        onClick={() => setExportFormat('csv')}
                        className={`p-4 border-2 rounded-lg transition-colors ${
                          exportFormat === 'csv'
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                            : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                        }`}
                      >
                        <div className="text-left">
                          <h4 className="font-medium text-gray-900 dark:text-white">CSV</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            Spreadsheet format for external tools
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <InformationCircleIcon className="w-5 h-5 text-blue-500 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          Export Info
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          This will export {cards.length} cards from {columns.length} columns.
                          {exportFormat === 'json'
                            ? ' JSON includes all metadata and relationships.'
                            : ' CSV includes card data in a flat structure.'
                          }
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    {exportFormat === 'json' ? (
                      <button
                        onClick={downloadJSON}
                        className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors font-medium"
                      >
                        Download JSON
                      </button>
                    ) : (
                      <CSVLink
                        data={generateExportData() as CSVCard[]}
                        headers={csvHeaders}
                        filename={`taskflow-board-${board?.name || 'export'}-${new Date().toISOString().split('T')[0]}.csv`}
                        className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors font-medium text-center"
                        onClick={() => {
                          addToast('Board exported successfully', 'success');
                          onClose();
                        }}
                      >
                        Download CSV
                      </CSVLink>
                    )}
                    <button
                      onClick={onClose}
                      className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                      Upload File
                    </h3>
                    <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,.json"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <DocumentArrowUpIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600 dark:text-gray-400 mb-2">
                        {importFile ? importFile.name : 'Choose a CSV or JSON file'}
                      </p>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                      >
                        Select File
                      </button>
                    </div>
                  </div>

                  {importPreview.length > 0 && (
                    <div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                        Preview ({importPreview.length} of {importData.split('\n').length - 1} cards)
                      </h3>
                      <div className="border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                              <tr>
                                <th className="px-3 py-2 text-left">Title</th>
                                <th className="px-3 py-2 text-left">Column</th>
                                <th className="px-3 py-2 text-left">Priority</th>
                                <th className="px-3 py-2 text-left">Assignee</th>
                              </tr>
                            </thead>
                            <tbody>
                              {importPreview.map((card, index) => (
                                <tr key={index} className="border-t border-gray-200 dark:border-gray-600">
                                  <td className="px-3 py-2 truncate max-w-48">{card.title}</td>
                                  <td className="px-3 py-2">{card.column}</td>
                                  <td className="px-3 py-2">{card.priority}</td>
                                  <td className="px-3 py-2">{card.assignee}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {importPreview.length > 0 && (
                    <div className="flex gap-3">
                      <button
                        onClick={handleImport}
                        disabled={isProcessing}
                        className="flex-1 px-4 py-2 bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white rounded-lg transition-colors font-medium"
                      >
                        {isProcessing ? 'Importing...' : `Import ${importPreview.length} Cards`}
                      </button>
                      <button
                        onClick={onClose}
                        className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};