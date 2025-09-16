import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Clock, BarChart3 } from 'lucide-react';

interface TimeLog {
  id: number;
  startTime: string;
  endTime?: string;
  duration?: number;
  user: {
    id: number;
    name: string;
    avatarColor: string;
  };
}

interface TimeTrackerProps {
  cardId: number;
  boardId: number;
  userId: number;
  timeSpent: number; // total time in seconds
  onTimeUpdate?: (newTime: number) => void;
}

const TimeTracker: React.FC<TimeTrackerProps> = ({
  cardId,
  boardId,
  userId,
  timeSpent,
  onTimeUpdate
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [currentSessionTime, setCurrentSessionTime] = useState(0);
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [loading, setLoading] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<Date | null>(null);

  // Format seconds to hours:minutes:seconds
  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  // Format time to hours:minutes for display
  const formatDisplayTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  // Load active timer on component mount
  useEffect(() => {
    loadActiveTimer();
    loadTimeLogs();
  }, [cardId, userId]);

  // Timer persistence in localStorage
  useEffect(() => {
    const timerKey = `timer_${cardId}_${userId}`;

    if (isRunning && startTimeRef.current) {
      localStorage.setItem(timerKey, JSON.stringify({
        cardId,
        userId,
        startTime: startTimeRef.current.toISOString(),
        boardId
      }));
    } else {
      localStorage.removeItem(timerKey);
    }
  }, [isRunning, cardId, userId, boardId]);

  // Restore timer from localStorage on page load
  useEffect(() => {
    const timerKey = `timer_${cardId}_${userId}`;
    const savedTimer = localStorage.getItem(timerKey);

    if (savedTimer) {
      const { startTime } = JSON.parse(savedTimer);
      const start = new Date(startTime);
      const elapsed = Math.floor((Date.now() - start.getTime()) / 1000);

      setCurrentSessionTime(elapsed);
      setIsRunning(true);
      startTimeRef.current = start;
      startInterval();
    }
  }, []);

  const loadActiveTimer = async () => {
    try {
      const response = await fetch(`/api/users/${userId}/time/active`);
      if (response.ok) {
        const activeTimer = await response.json();
        if (activeTimer && activeTimer.card.id === cardId) {
          const elapsed = Math.floor((Date.now() - new Date(activeTimer.startTime).getTime()) / 1000);
          setCurrentSessionTime(elapsed);
          setIsRunning(true);
          startTimeRef.current = new Date(activeTimer.startTime);
          startInterval();
        }
      }
    } catch (error) {
      console.error('Error loading active timer:', error);
    }
  };

  const loadTimeLogs = async () => {
    try {
      const response = await fetch(`/api/cards/${cardId}/time/logs?limit=10`);
      if (response.ok) {
        const data = await response.json();
        setTimeLogs(data.timeLogs);
      }
    } catch (error) {
      console.error('Error loading time logs:', error);
    }
  };

  const startInterval = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(() => {
      if (startTimeRef.current) {
        const elapsed = Math.floor((Date.now() - startTimeRef.current.getTime()) / 1000);
        setCurrentSessionTime(elapsed);
      }
    }, 1000);
  };

  const startTimer = async () => {
    if (loading) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/cards/${cardId}/time/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId, boardId }),
      });

      if (response.ok) {
        setIsRunning(true);
        setCurrentSessionTime(0);
        startTimeRef.current = new Date();
        startInterval();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to start timer');
      }
    } catch (error) {
      console.error('Error starting timer:', error);
      alert('Failed to start timer');
    } finally {
      setLoading(false);
    }
  };

  const stopTimer = async () => {
    if (loading) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/cards/${cardId}/time/stop`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId, boardId }),
      });

      if (response.ok) {
        const data = await response.json();
        setIsRunning(false);
        setCurrentSessionTime(0);
        startTimeRef.current = null;

        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }

        // Update total time
        if (onTimeUpdate && data.duration) {
          onTimeUpdate(timeSpent + data.duration);
        }

        // Reload time logs
        loadTimeLogs();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to stop timer');
      }
    } catch (error) {
      console.error('Error stopping timer:', error);
      alert('Failed to stop timer');
    } finally {
      setLoading(false);
    }
  };

  const toggleTimer = () => {
    if (isRunning) {
      stopTimer();
    } else {
      startTimer();
    }
  };

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const totalDisplayTime = timeSpent + currentSessionTime;

  return (
    <div className="space-y-3">
      {/* Main Timer Display */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Clock className="h-4 w-4 text-gray-500" />
          <span className="text-sm font-medium">
            {formatDisplayTime(totalDisplayTime)}
          </span>
          {isRunning && (
            <span className="text-xs text-green-600 animate-pulse">
              ({formatTime(currentSessionTime)})
            </span>
          )}
        </div>

        <button
          onClick={toggleTimer}
          disabled={loading}
          className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
            isRunning
              ? 'bg-red-100 text-red-700 hover:bg-red-200'
              : 'bg-green-100 text-green-700 hover:bg-green-200'
          } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {loading ? (
            <div className="h-3 w-3 border border-current border-t-transparent rounded-full animate-spin" />
          ) : isRunning ? (
            <Pause className="h-3 w-3" />
          ) : (
            <Play className="h-3 w-3" />
          )}
          <span>{isRunning ? 'Stop' : 'Start'}</span>
        </button>
      </div>

      {/* Time Logs Toggle */}
      {timeLogs.length > 0 && (
        <button
          onClick={() => setShowLogs(!showLogs)}
          className="flex items-center space-x-1 text-xs text-gray-500 hover:text-gray-700 transition-colors"
        >
          <BarChart3 className="h-3 w-3" />
          <span>Time Log ({timeLogs.length})</span>
        </button>
      )}

      {/* Time Logs */}
      {showLogs && timeLogs.length > 0 && (
        <div className="space-y-2 border-t pt-2">
          <h4 className="text-xs font-medium text-gray-700">Recent Sessions</h4>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {timeLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center space-x-2">
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: log.user.avatarColor }}
                  />
                  <span className="text-gray-600">{log.user.name}</span>
                </div>
                <div className="text-right">
                  <div className="text-gray-900 font-medium">
                    {log.duration ? formatDisplayTime(log.duration) : 'Running...'}
                  </div>
                  <div className="text-gray-500">
                    {new Date(log.startTime).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TimeTracker;