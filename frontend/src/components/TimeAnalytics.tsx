import React, { useState, useEffect } from 'react';
import { Clock, BarChart3, Calendar, TrendingUp, User } from 'lucide-react';

interface TimeSummary {
  period: string;
  startDate: string;
  totalTime: number;
  sessions: number;
  breakdown: Array<{
    cardId: number;
    _sum: { duration: number };
    _count: { id: number };
    card: {
      id: number;
      title: string;
    };
  }>;
}

interface TimeAnalyticsProps {
  userId: number;
  className?: string;
}

const TimeAnalytics: React.FC<TimeAnalyticsProps> = ({ userId, className = '' }) => {
  const [summary, setSummary] = useState<TimeSummary | null>(null);
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTimeSummary();
  }, [userId, period]);

  const loadTimeSummary = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/users/${userId}/time/summary?period=${period}`);
      if (response.ok) {
        const data = await response.json();
        setSummary(data);
      }
    } catch (error) {
      console.error('Error loading time summary:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatDecimalTime = (seconds: number): string => {
    const hours = seconds / 3600;
    return `${hours.toFixed(1)}h`;
  };

  const getTimeColor = (seconds: number) => {
    const hours = seconds / 3600;
    if (hours >= 8) return 'text-green-600';
    if (hours >= 4) return 'text-blue-600';
    if (hours >= 2) return 'text-yellow-600';
    return 'text-gray-600';
  };

  const getBarWidth = (seconds: number, maxSeconds: number) => {
    if (maxSeconds === 0) return '0%';
    return `${(seconds / maxSeconds) * 100}%`;
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}>
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-8 bg-gray-200 rounded"></div>
            <div className="h-8 bg-gray-200 rounded"></div>
            <div className="h-8 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}>
        <div className="text-center py-8">
          <Clock className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No time data available</p>
        </div>
      </div>
    );
  }

  const maxTime = Math.max(...summary.breakdown.map(item => item._sum.duration || 0));

  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <BarChart3 className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Time Analytics</h3>
        </div>

        {/* Period Selector */}
        <div className="flex bg-gray-100 rounded-lg p-1">
          {(['day', 'week', 'month'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                period === p
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 rounded-lg p-3">
          <div className="flex items-center space-x-2 mb-1">
            <Clock className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-blue-900">Total Time</span>
          </div>
          <div className={`text-2xl font-bold ${getTimeColor(summary.totalTime)}`}>
            {formatDecimalTime(summary.totalTime)}
          </div>
        </div>

        <div className="bg-green-50 rounded-lg p-3">
          <div className="flex items-center space-x-2 mb-1">
            <TrendingUp className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium text-green-900">Sessions</span>
          </div>
          <div className="text-2xl font-bold text-green-600">
            {summary.sessions}
          </div>
        </div>

        <div className="bg-purple-50 rounded-lg p-3">
          <div className="flex items-center space-x-2 mb-1">
            <Calendar className="h-4 w-4 text-purple-600" />
            <span className="text-sm font-medium text-purple-900">Avg/Day</span>
          </div>
          <div className="text-2xl font-bold text-purple-600">
            {period === 'day'
              ? formatDecimalTime(summary.totalTime)
              : formatDecimalTime(summary.totalTime / (period === 'week' ? 7 : 30))
            }
          </div>
        </div>
      </div>

      {/* Time Breakdown */}
      {summary.breakdown.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-3">Time by Card</h4>
          <div className="space-y-3">
            {summary.breakdown
              .sort((a, b) => (b._sum.duration || 0) - (a._sum.duration || 0))
              .slice(0, 10) // Show top 10 cards
              .map((item) => (
                <div key={item.cardId} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <h5 className="text-sm font-medium text-gray-900 truncate">
                        {item.card.title}
                      </h5>
                      <div className="flex items-center space-x-2 text-xs text-gray-500">
                        <span>{item._count.id} sessions</span>
                        <span>•</span>
                        <span>{formatTime(item._sum.duration || 0)}</span>
                      </div>
                    </div>
                    <div className="text-sm font-medium text-gray-900 ml-2">
                      {formatDecimalTime(item._sum.duration || 0)}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: getBarWidth(item._sum.duration || 0, maxTime)
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>

          {summary.breakdown.length > 10 && (
            <div className="mt-3 text-center">
              <button className="text-sm text-blue-600 hover:text-blue-800 transition-colors">
                View all {summary.breakdown.length} cards
              </button>
            </div>
          )}
        </div>
      )}

      {/* No Data State */}
      {summary.breakdown.length === 0 && (
        <div className="text-center py-8">
          <Clock className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No time tracked this {period}</p>
          <p className="text-sm text-gray-400">Start a timer on any card to see analytics</p>
        </div>
      )}

      {/* Period Info */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <p className="text-xs text-gray-500">
          Showing data from {new Date(summary.startDate).toLocaleDateString()} to today
        </p>
      </div>
    </div>
  );
};

export default TimeAnalytics;