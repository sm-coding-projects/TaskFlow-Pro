import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { CustomField, CustomFieldValue } from '../types';
import { CalendarIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

interface CustomFieldEditorProps {
  customFields: CustomField[];
  values: CustomFieldValue[];
  onChange: (values: CustomFieldValue[]) => void;
  disabled?: boolean;
}

export const CustomFieldEditor: React.FC<CustomFieldEditorProps> = ({
  customFields,
  values,
  onChange,
  disabled = false
}) => {
  const [fieldValues, setFieldValues] = useState<Record<string, any>>({});

  useEffect(() => {
    const valueMap: Record<string, any> = {};
    values.forEach(value => {
      valueMap[value.fieldId] = value.value;
    });
    setFieldValues(valueMap);
  }, [values]);

  const updateFieldValue = (fieldId: string, value: any) => {
    const newFieldValues = { ...fieldValues, [fieldId]: value };
    setFieldValues(newFieldValues);

    const newValues: CustomFieldValue[] = customFields.map(field => ({
      fieldId: field.id,
      value: newFieldValues[field.id] ?? null
    })).filter(v => v.value !== null && v.value !== '' && v.value !== undefined);

    onChange(newValues);
  };

  const renderFieldInput = (field: CustomField) => {
    const value = fieldValues[field.id] ?? '';

    switch (field.type) {
      case 'text':
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => updateFieldValue(field.id, e.target.value)}
            disabled={disabled}
            placeholder={`Enter ${field.name.toLowerCase()}...`}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
          />
        );

      case 'number':
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => updateFieldValue(field.id, parseFloat(e.target.value) || null)}
            disabled={disabled}
            placeholder={`Enter ${field.name.toLowerCase()}...`}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
          />
        );

      case 'date':
        return (
          <div className="relative">
            <input
              type="date"
              value={value ? new Date(value).toISOString().split('T')[0] : ''}
              onChange={(e) => updateFieldValue(field.id, e.target.value ? new Date(e.target.value).toISOString() : null)}
              disabled={disabled}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed pl-10"
            />
            <CalendarIcon className="absolute left-3 top-2.5 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        );

      case 'dropdown':
        return (
          <div className="relative">
            <select
              value={value}
              onChange={(e) => updateFieldValue(field.id, e.target.value || null)}
              disabled={disabled}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed appearance-none"
            >
              <option value="">Select {field.name.toLowerCase()}...</option>
              {field.options?.map((option, index) => (
                <option key={index} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="absolute right-3 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        );

      case 'checkbox':
        return (
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={!!value}
              onChange={(e) => updateFieldValue(field.id, e.target.checked)}
              disabled={disabled}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
              {field.name}
            </span>
          </div>
        );

      case 'url':
        return (
          <input
            type="url"
            value={value}
            onChange={(e) => updateFieldValue(field.id, e.target.value)}
            disabled={disabled}
            placeholder={`Enter ${field.name.toLowerCase()} URL...`}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
          />
        );

      default:
        return null;
    }
  };

  const renderFieldDisplay = (field: CustomField) => {
    const value = fieldValues[field.id];

    if (!value && value !== false) {
      return (
        <span className="text-gray-400 dark:text-gray-500 italic">
          No {field.name.toLowerCase()} set
        </span>
      );
    }

    switch (field.type) {
      case 'text':
      case 'number':
        return <span className="text-gray-900 dark:text-white">{value}</span>;

      case 'date':
        return (
          <span className="text-gray-900 dark:text-white">
            {new Date(value).toLocaleDateString()}
          </span>
        );

      case 'dropdown':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
            {value}
          </span>
        );

      case 'checkbox':
        return (
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            value
              ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200'
          }`}>
            {value ? '✓ Yes' : '✗ No'}
          </span>
        );

      case 'url':
        return (
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            {value}
          </a>
        );

      default:
        return <span className="text-gray-900 dark:text-white">{value}</span>;
    }
  };

  if (!customFields || customFields.length === 0) {
    return null;
  }

  const sortedFields = [...customFields].sort((a, b) => a.position - b.position);

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Custom Fields
      </h4>

      <div className="space-y-3">
        {sortedFields.map((field) => (
          <motion.div
            key={field.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-1"
          >
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {field.name}
              {field.required && (
                <span className="text-red-500 ml-1">*</span>
              )}
            </label>

            {disabled ? (
              <div className="min-h-[40px] flex items-center">
                {renderFieldDisplay(field)}
              </div>
            ) : (
              renderFieldInput(field)
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// Component for displaying custom fields in compact format (for card previews)
export const CustomFieldsPreview: React.FC<{
  customFields: CustomField[];
  values: CustomFieldValue[];
  maxFields?: number;
}> = ({ customFields, values, maxFields = 3 }) => {
  if (!customFields || customFields.length === 0 || !values || values.length === 0) {
    return null;
  }

  const valueMap = values.reduce((acc, value) => {
    acc[value.fieldId] = value.value;
    return acc;
  }, {} as Record<string, any>);

  const fieldsWithValues = customFields
    .filter(field => valueMap[field.id] !== null && valueMap[field.id] !== undefined && valueMap[field.id] !== '')
    .sort((a, b) => a.position - b.position)
    .slice(0, maxFields);

  if (fieldsWithValues.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-1 mt-2">
      {fieldsWithValues.map((field) => {
        const value = valueMap[field.id];

        return (
          <div
            key={field.id}
            className="inline-flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-2 py-1 rounded-full"
          >
            <span className="font-medium">{field.name}:</span>
            <span>
              {field.type === 'date' && value
                ? new Date(value).toLocaleDateString()
                : field.type === 'checkbox'
                ? (value ? '✓' : '✗')
                : String(value)}
            </span>
          </div>
        );
      })}
    </div>
  );
};