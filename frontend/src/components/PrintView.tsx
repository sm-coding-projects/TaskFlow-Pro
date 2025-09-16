import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import {
  PrinterIcon,
  XMarkIcon,
  DocumentIcon,
  CalendarDaysIcon,
  UserIcon,
  TagIcon
} from '@heroicons/react/24/outline';
import { Card, Column, Board, User } from '../types';
import { useToastStore } from '../stores/toastStore';

interface PrintViewProps {
  isOpen: boolean;
  onClose: () => void;
  board: Board;
  columns: Column[];
  cards: Card[];
  users: User[];
  options?: {
    includeDescription: boolean;
    includeAssignees: boolean;
    includeLabels: boolean;
    includeDueDates: boolean;
    includePriority: boolean;
    layout: 'columns' | 'list' | 'cards';
    paperSize: 'A4' | 'Letter' | 'A3';
    orientation: 'portrait' | 'landscape';
  };
}

const DEFAULT_OPTIONS = {
  includeDescription: true,
  includeAssignees: true,
  includeLabels: true,
  includeDueDates: true,
  includePriority: true,
  layout: 'columns' as const,
  paperSize: 'A4' as const,
  orientation: 'portrait' as const
};

export const PrintView: React.FC<PrintViewProps> = ({
  isOpen,
  onClose,
  board,
  columns,
  cards,
  users,
  options = DEFAULT_OPTIONS
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const { addToast } = useToastStore();

  const mergedOptions = { ...DEFAULT_OPTIONS, ...options };

  const handlePrint = async () => {
    try {
      // Create a new window for printing
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        addToast('Failed to open print dialog', 'error');
        return;
      }

      // Generate print styles
      const printStyles = `
        <style>
          @media print {
            @page {
              size: ${mergedOptions.paperSize} ${mergedOptions.orientation};
              margin: 0.5in;
            }

            * {
              -webkit-print-color-adjust: exact !important;
              color-adjust: exact !important;
            }

            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              font-size: 12px;
              line-height: 1.4;
              color: #000;
              background: #fff;
            }

            .print-header {
              border-bottom: 2px solid #000;
              padding-bottom: 10px;
              margin-bottom: 20px;
            }

            .print-title {
              font-size: 24px;
              font-weight: bold;
              margin: 0;
            }

            .print-subtitle {
              font-size: 14px;
              color: #666;
              margin: 5px 0 0 0;
            }

            .print-meta {
              display: flex;
              justify-content: space-between;
              margin-top: 10px;
              font-size: 11px;
              color: #666;
            }

            .columns-layout {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
              gap: 20px;
              margin-top: 20px;
            }

            .print-column {
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .column-header {
              font-weight: bold;
              font-size: 14px;
              border-bottom: 1px solid #ccc;
              padding-bottom: 5px;
              margin-bottom: 10px;
            }

            .print-card {
              border: 1px solid #ddd;
              border-radius: 4px;
              padding: 8px;
              margin-bottom: 8px;
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .card-title {
              font-weight: 600;
              font-size: 13px;
              margin-bottom: 4px;
            }

            .card-description {
              font-size: 11px;
              color: #666;
              margin-bottom: 6px;
            }

            .card-meta {
              display: flex;
              flex-wrap: wrap;
              gap: 8px;
              font-size: 10px;
              color: #666;
            }

            .card-meta-item {
              display: flex;
              align-items: center;
              gap: 2px;
            }

            .priority-urgent { color: #dc2626; font-weight: bold; }
            .priority-high { color: #ea580c; font-weight: bold; }
            .priority-medium { color: #ca8a04; }
            .priority-low { color: #16a34a; }

            .card-labels {
              display: flex;
              flex-wrap: wrap;
              gap: 4px;
              margin-top: 4px;
            }

            .card-label {
              padding: 1px 4px;
              border-radius: 2px;
              font-size: 9px;
              font-weight: 500;
            }

            .list-layout {
              margin-top: 20px;
            }

            .list-item {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 6px 0;
              border-bottom: 1px solid #eee;
            }

            .list-item:last-child {
              border-bottom: none;
            }

            .cards-layout {
              display: grid;
              grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
              gap: 15px;
              margin-top: 20px;
            }

            .card-full {
              border: 1px solid #ddd;
              border-radius: 6px;
              padding: 12px;
              break-inside: avoid;
              page-break-inside: avoid;
            }
          }

          @media screen {
            body {
              padding: 20px;
              background: #f5f5f5;
            }

            .print-container {
              background: white;
              padding: 40px;
              border-radius: 8px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
              max-width: 8.5in;
              margin: 0 auto;
            }
          }
        </style>
      `;

      // Get the print content
      const printContent = printRef.current?.innerHTML || '';

      // Write to print window
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>TaskFlow Pro - ${board.name}</title>
            ${printStyles}
          </head>
          <body>
            <div class="print-container">
              ${printContent}
            </div>
          </body>
        </html>
      `);

      printWindow.document.close();

      // Wait for content to load, then print
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);

      addToast('Print dialog opened', 'success');
    } catch (error) {
      console.error('Print error:', error);
      addToast('Failed to print', 'error');
    }
  };

  const handleExportPDF = async () => {
    try {
      // This would require a PDF generation library like jsPDF or Puppeteer
      // For now, we'll use the browser's print to PDF functionality
      addToast('Use your browser\'s "Print to PDF" option', 'info');
      handlePrint();
    } catch (error) {
      addToast('Failed to export PDF', 'error');
    }
  };

  const sortedColumns = [...columns].sort((a, b) => a.position - b.position);

  const renderColumnLayout = () => (
    <div className="columns-layout">
      {sortedColumns.map((column) => {
        const columnCards = cards
          .filter(card => card.columnId === column.id)
          .sort((a, b) => a.position - b.position);

        return (
          <div key={column.id} className="print-column">
            <div className="column-header">
              {column.title} ({columnCards.length})
            </div>
            {columnCards.map((card) => (
              <div key={card.id} className="print-card">
                <div className="card-title">{card.title}</div>

                {mergedOptions.includeDescription && card.description && (
                  <div className="card-description">{card.description}</div>
                )}

                <div className="card-meta">
                  {mergedOptions.includePriority && (
                    <div className={`card-meta-item priority-${card.priority}`}>
                      ● {card.priority}
                    </div>
                  )}

                  {mergedOptions.includeAssignees && card.assignee && (
                    <div className="card-meta-item">
                      👤 {card.assignee.name}
                    </div>
                  )}

                  {mergedOptions.includeDueDates && card.dueDate && (
                    <div className="card-meta-item">
                      📅 {new Date(card.dueDate).toLocaleDateString()}
                    </div>
                  )}
                </div>

                {mergedOptions.includeLabels && card.labels && card.labels.length > 0 && (
                  <div className="card-labels">
                    {card.labels.map((label) => (
                      <span
                        key={label.id}
                        className="card-label"
                        style={{
                          backgroundColor: `${label.color}20`,
                          color: label.color,
                          border: `1px solid ${label.color}40`
                        }}
                      >
                        {label.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );

  const renderListLayout = () => (
    <div className="list-layout">
      {cards.map((card) => {
        const column = columns.find(c => c.id === card.columnId);
        return (
          <div key={card.id} className="list-item">
            <div>
              <span className="card-title">{card.title}</span>
              {mergedOptions.includeDescription && card.description && (
                <span className="card-description"> - {card.description}</span>
              )}
            </div>
            <div className="card-meta">
              <span>{column?.title}</span>
              {mergedOptions.includePriority && (
                <span className={`priority-${card.priority}`}>
                  {card.priority}
                </span>
              )}
              {mergedOptions.includeAssignees && card.assignee && (
                <span>{card.assignee.name}</span>
              )}
              {mergedOptions.includeDueDates && card.dueDate && (
                <span>{new Date(card.dueDate).toLocaleDateString()}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderCardsLayout = () => (
    <div className="cards-layout">
      {cards.map((card) => {
        const column = columns.find(c => c.id === card.columnId);
        return (
          <div key={card.id} className="card-full">
            <div className="card-title">{card.title}</div>

            {mergedOptions.includeDescription && card.description && (
              <div className="card-description">{card.description}</div>
            )}

            <div className="card-meta">
              <div className="card-meta-item">
                📋 {column?.title}
              </div>

              {mergedOptions.includePriority && (
                <div className={`card-meta-item priority-${card.priority}`}>
                  ● {card.priority}
                </div>
              )}

              {mergedOptions.includeAssignees && card.assignee && (
                <div className="card-meta-item">
                  👤 {card.assignee.name}
                </div>
              )}

              {mergedOptions.includeDueDates && card.dueDate && (
                <div className="card-meta-item">
                  📅 {new Date(card.dueDate).toLocaleDateString()}
                </div>
              )}
            </div>

            {mergedOptions.includeLabels && card.labels && card.labels.length > 0 && (
              <div className="card-labels">
                {card.labels.map((label) => (
                  <span
                    key={label.id}
                    className="card-label"
                    style={{
                      backgroundColor: `${label.color}20`,
                      color: label.color,
                      border: `1px solid ${label.color}40`
                    }}
                  >
                    {label.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const renderLayout = () => {
    switch (mergedOptions.layout) {
      case 'list':
        return renderListLayout();
      case 'cards':
        return renderCardsLayout();
      case 'columns':
      default:
        return renderColumnLayout();
    }
  };

  if (!isOpen) return null;

  return (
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
        className="relative bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
              <PrinterIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Print Board
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Preview and print your board
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportPDF}
              className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
            >
              <DocumentIcon className="w-4 h-4" />
              Export PDF
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
            >
              <PrinterIcon className="w-4 h-4" />
              Print
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Print Preview */}
        <div className="overflow-y-auto max-h-[calc(90vh-140px)] bg-gray-100 dark:bg-gray-900 p-6">
          <div
            ref={printRef}
            className="bg-white rounded-lg shadow-lg p-8 max-w-4xl mx-auto"
            style={{
              minHeight: mergedOptions.paperSize === 'A4' ? '11.7in' : '11in',
              width: mergedOptions.orientation === 'portrait'
                ? (mergedOptions.paperSize === 'A4' ? '8.3in' : '8.5in')
                : (mergedOptions.paperSize === 'A4' ? '11.7in' : '11in')
            }}
          >
            {/* Print Header */}
            <div className="print-header">
              <h1 className="print-title">{board.name}</h1>
              <p className="print-subtitle">TaskFlow Pro Board Export</p>

              <div className="print-meta">
                <div>
                  <strong>Total Cards:</strong> {cards.length} |
                  <strong> Columns:</strong> {columns.length} |
                  <strong> Users:</strong> {users.length}
                </div>
                <div>
                  <strong>Exported:</strong> {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}
                </div>
              </div>
            </div>

            {/* Print Content */}
            {renderLayout()}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};