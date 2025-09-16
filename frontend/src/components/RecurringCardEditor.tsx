import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowPathIcon,
  CalendarDaysIcon,
  ClockIcon,
  XMarkIcon,
  CheckIcon
} from '@heroicons/react/24/outline';
import { RecurringConfig } from '../types';

interface RecurringCardEditorProps {
  config?: RecurringConfig;
  onChange: (config: RecurringConfig | null) => void;
  disabled?: boolean;
}

const FREQUENCY_OPTIONS = [
  { value: 'daily', label: 'Daily', icon: '📅' },
  { value: 'weekly', label: 'Weekly', icon: '📆' },
  { value: 'monthly', label: 'Monthly', icon: '🗓️' }
] as const;

const WEEKDAYS = [
  { value: 0, label: 'Sun', fullLabel: 'Sunday' },
  { value: 1, label: 'Mon', fullLabel: 'Monday' },
  { value: 2, label: 'Tue', fullLabel: 'Tuesday' },
  { value: 3, label: 'Wed', fullLabel: 'Wednesday' },
  { value: 4, label: 'Thu', fullLabel: 'Thursday' },
  { value: 5, label: 'Fri', fullLabel: 'Friday' },
  { value: 6, label: 'Sat', fullLabel: 'Saturday' }
];

export const RecurringCardEditor: React.FC<RecurringCardEditorProps> = ({
  config,
  onChange,
  disabled = false
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localConfig, setLocalConfig] = useState<RecurringConfig>(
    config || {
      frequency: 'weekly',
      interval: 1,
      weekDays: [1, 2, 3, 4, 5] // Monday to Friday by default
    }
  );

  const handleSave = () => {
    onChange(localConfig);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setLocalConfig(config || {
      frequency: 'weekly',
      interval: 1,
      weekDays: [1, 2, 3, 4, 5]
    });
    setIsEditing(false);
  };

  const handleRemove = () => {
    onChange(null);
    setIsEditing(false);
  };

  const updateConfig = (updates: Partial<RecurringConfig>) => {
    setLocalConfig(prev => ({ ...prev, ...updates }));
  };

  const toggleWeekDay = (day: number) => {
    const weekDays = localConfig.weekDays || [];
    const newWeekDays = weekDays.includes(day)
      ? weekDays.filter(d => d !== day)
      : [...weekDays, day].sort();
    updateConfig({ weekDays: newWeekDays });
  };

  const getRecurrenceDescription = (cfg: RecurringConfig) => {
    const parts = [];

    if (cfg.frequency === 'daily') {
      if (cfg.interval === 1) {
        parts.push('Every day');
      } else {
        parts.push(`Every ${cfg.interval} days`);
      }
    } else if (cfg.frequency === 'weekly') {
      if (cfg.interval === 1) {
        if (cfg.weekDays && cfg.weekDays.length > 0) {
          const dayNames = cfg.weekDays.map(d => WEEKDAYS.find(wd => wd.value === d)?.label).join(', ');
          parts.push(`Every week on ${dayNames}`);
        } else {
          parts.push('Every week');
        }
      } else {
        parts.push(`Every ${cfg.interval} weeks`);
        if (cfg.weekDays && cfg.weekDays.length > 0) {
          const dayNames = cfg.weekDays.map(d => WEEKDAYS.find(wd => wd.value === d)?.label).join(', ');
          parts.push(`on ${dayNames}`);
        }
      }
    } else if (cfg.frequency === 'monthly') {
      if (cfg.interval === 1) {
        if (cfg.monthDay) {
          parts.push(`Every month on the ${cfg.monthDay}${getOrdinalSuffix(cfg.monthDay)}`);
        } else {
          parts.push('Every month');
        }
      } else {
        parts.push(`Every ${cfg.interval} months`);
        if (cfg.monthDay) {
          parts.push(`on the ${cfg.monthDay}${getOrdinalSuffix(cfg.monthDay)}`);
        }
      }
    }

    if (cfg.endDate) {
      parts.push(`until ${new Date(cfg.endDate).toLocaleDateString()}`);
    } else if (cfg.endAfterOccurrences) {
      parts.push(`for ${cfg.endAfterOccurrences} occurrences`);
    }

    return parts.join(' ');
  };

  const getOrdinalSuffix = (day: number) => {
    if (day >= 11 && day <= 13) return 'th';
    switch (day % 10) {
      case 1: return 'st';
      case 2: return 'nd';
      case 3: return 'rd';
      default: return 'th';
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ArrowPathIcon className="w-4 h-4 text-purple-500" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Recurring
          </span>
        </div>

        {!disabled && (
          <button
            onClick={() => setIsEditing(true)}
            className="text-sm text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
          >
            {config ? 'Edit' : 'Set up'}
          </button>
        )}
      </div>

      {config && !isEditing && (
        <div className="p-3 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg">
          <div className="flex items-start gap-2">
            <ArrowPathIcon className="w-4 h-4 text-purple-500 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-purple-700 dark:text-purple-300">
                {getRecurrenceDescription(config)}
              </p>
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border border-purple-200 dark:border-purple-800 rounded-lg p-4 bg-purple-50 dark:bg-purple-900/20"
          >
            <div className="space-y-4">
              {/* Frequency */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Frequency
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {FREQUENCY_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => updateConfig({ frequency: option.value })}
                      className={`p-3 rounded-lg border text-sm transition-colors ${
                        localConfig.frequency === option.value
                          ? 'border-purple-300 bg-purple-100 dark:bg-purple-800 text-purple-700 dark:text-purple-300'
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <div className="text-center">
                        <div className="text-lg mb-1">{option.icon}</div>
                        <div>{option.label}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interval */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Repeat every
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="52"
                    value={localConfig.interval}
                    onChange={(e) => updateConfig({ interval: parseInt(e.target.value) || 1 })}
                    className="w-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {localConfig.frequency === 'daily' ? 'day(s)' :
                     localConfig.frequency === 'weekly' ? 'week(s)' :
                     'month(s)'}
                  </span>
                </div>
              </div>

              {/* Weekly: Days of week */}
              {localConfig.frequency === 'weekly' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    On days
                  </label>
                  <div className="flex gap-1">
                    {WEEKDAYS.map((day) => (
                      <button
                        key={day.value}
                        onClick={() => toggleWeekDay(day.value)}
                        className={`w-10 h-10 rounded-full text-sm font-medium transition-colors ${
                          localConfig.weekDays?.includes(day.value)
                            ? 'bg-purple-500 text-white'
                            : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600'
                        }`}
                        title={day.fullLabel}
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Monthly: Day of month */}
              {localConfig.frequency === 'monthly' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    On day of month
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={localConfig.monthDay || ''}
                    onChange={(e) => updateConfig({ monthDay: parseInt(e.target.value) || undefined })}
                    placeholder="Day (1-31)"
                    className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              )}

              {/* End conditions */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  End condition (optional)
                </label>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      id="no-end"
                      name="endCondition"
                      checked={!localConfig.endDate && !localConfig.endAfterOccurrences}
                      onChange={() => updateConfig({ endDate: undefined, endAfterOccurrences: undefined })}
                      className="text-purple-600 focus:ring-purple-500"
                    />
                    <label htmlFor="no-end" className="text-sm text-gray-700 dark:text-gray-300">
                      Never end
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      id="end-date"
                      name="endCondition"
                      checked={!!localConfig.endDate}
                      onChange={() => updateConfig({ endDate: new Date().toISOString().split('T')[0], endAfterOccurrences: undefined })}
                      className="text-purple-600 focus:ring-purple-500"
                    />
                    <label htmlFor="end-date" className="text-sm text-gray-700 dark:text-gray-300">
                      End on date:
                    </label>
                    {localConfig.endDate && (
                      <input
                        type="date"
                        value={localConfig.endDate.split('T')[0]}
                        onChange={(e) => updateConfig({ endDate: e.target.value })}
                        className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      id="end-after"
                      name="endCondition"
                      checked={!!localConfig.endAfterOccurrences}
                      onChange={() => updateConfig({ endAfterOccurrences: 1, endDate: undefined })}
                      className="text-purple-600 focus:ring-purple-500"
                    />
                    <label htmlFor="end-after" className="text-sm text-gray-700 dark:text-gray-300">
                      End after:
                    </label>
                    {localConfig.endAfterOccurrences && (
                      <>
                        <input
                          type="number"
                          min="1"
                          value={localConfig.endAfterOccurrences}
                          onChange={(e) => updateConfig({ endAfterOccurrences: parseInt(e.target.value) || 1 })}
                          className="w-20 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm"
                        />
                        <span className="text-sm text-gray-600 dark:text-gray-400">occurrences</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Preview */}
              <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>Preview:</strong> {getRecurrenceDescription(localConfig)}
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-3 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm transition-colors"
                >
                  <CheckIcon className="w-4 h-4" />
                  Save
                </button>

                <button
                  onClick={handleCancel}
                  className="px-3 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-sm transition-colors"
                >
                  Cancel
                </button>

                {config && (
                  <button
                    onClick={handleRemove}
                    className="px-3 py-2 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 text-sm transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};