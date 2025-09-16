import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import html2canvas from 'html2canvas';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { useAuthStore } from '../stores/authStore';
import {
  ChartBarIcon, CalendarIcon, ArrowDownTrayIcon, UsersIcon,
  ArrowTrendingUpIcon, ClockIcon, CheckCircleIcon, ArrowLeftIcon,
  ViewColumnsIcon, SunIcon, MoonIcon, ArrowRightOnRectangleIcon
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';

interface AnalyticsData {
  distribution: { name: string; value: number; color: string }[];
  velocity: { date: string; completed: number; created: number }[];
  priority: { priority: string; count: number; color: string }[];
  teamActivity: { member: string; tasks: number; completed: number; avatar: string }[];
  summary: {
    totalTasks: number;
    completedThisWeek: number;
    averageCompletionTime: number;
    teamVelocity: number;
  };
}

const COLORS = {
  'To Do': '#94a3b8',
  'In Progress': '#60a5fa',
  'In Review': '#fbbf24',
  'Done': '#34d399',
  'low': '#10b981',
  'medium': '#3b82f6',
  'high': '#f59e0b',
  'urgent': '#ef4444'
};

export const Analytics: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [dateRange, setDateRange] = useState({ start: subDays(new Date(), 7), end: new Date() });
  const [loading, setLoading] = useState(true);
  const [activeChart, setActiveChart] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const chartsRef = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    fetchAnalyticsData();
    const interval = setInterval(fetchAnalyticsData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [dateRange]);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setDarkMode(isDark);
  }, []);

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    if (newDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getUserInitials = () => {
    if (!user?.name) return '?';
    return user.name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getAvatarColor = () => {
    const colors = [
      'from-blue-400 to-blue-600',
      'from-green-400 to-green-600',
      'from-purple-400 to-purple-600',
      'from-pink-400 to-pink-600',
      'from-yellow-400 to-yellow-600',
      'from-red-400 to-red-600',
    ];
    const index = user?.avatarColor ?
      parseInt(user.avatarColor.replace('#', ''), 16) % colors.length : 0;
    return colors[index];
  };

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [distribution, velocity, team, summary] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/api/analytics/distribution`, { headers }).then(r => r.json()),
        fetch(`${import.meta.env.VITE_API_URL}/api/analytics/velocity?start=${format(dateRange.start, 'yyyy-MM-dd')}&end=${format(dateRange.end, 'yyyy-MM-dd')}`, { headers }).then(r => r.json()),
        fetch(`${import.meta.env.VITE_API_URL}/api/analytics/team`, { headers }).then(r => r.json()),
        fetch(`${import.meta.env.VITE_API_URL}/api/analytics/summary`, { headers }).then(r => r.json())
      ]);

      // Process distribution data
      const processedDistribution = distribution.map((d: any) => ({
        name: d.columnTitle,
        value: d.count,
        color: COLORS[d.columnTitle as keyof typeof COLORS] || '#94a3b8'
      }));

      // Process velocity data
      const processedVelocity = velocity.map((v: any) => ({
        date: format(new Date(v.date), 'MMM d'),
        completed: v.completed,
        created: v.created
      }));

      // Process priority data
      const priorityCounts = { low: 0, medium: 0, high: 0, urgent: 0 };
      distribution.forEach((d: any) => {
        d.cards?.forEach((card: any) => {
          if (card.priority) priorityCounts[card.priority as keyof typeof priorityCounts]++;
        });
      });

      const processedPriority = Object.entries(priorityCounts).map(([priority, count]) => ({
        priority: priority.charAt(0).toUpperCase() + priority.slice(1),
        count,
        color: COLORS[priority as keyof typeof COLORS]
      }));

      // Process team activity
      const processedTeam = team.map((t: any) => ({
        member: t.name,
        tasks: t.assignedTasks,
        completed: t.completedTasks,
        avatar: t.avatarColor
      }));

      setAnalyticsData({
        distribution: processedDistribution,
        velocity: processedVelocity,
        priority: processedPriority,
        teamActivity: processedTeam,
        summary
      });
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportChart = async (chartId: string) => {
    const chartElement = chartsRef.current[chartId];
    if (!chartElement) return;

    try {
      const canvas = await html2canvas(chartElement, {
        backgroundColor: '#ffffff',
        scale: 2
      });

      const link = document.createElement('a');
      link.download = `${chartId}-${format(new Date(), 'yyyy-MM-dd')}.png`;
      link.href = canvas.toDataURL();
      link.click();
    } catch (error) {
      console.error('Failed to export chart:', error);
    }
  };

  const StatCard: React.FC<{
    title: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: number;
    color: string;
  }> = ({ title, value, icon, trend, color }) => (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${color}`}>
          {icon}
        </div>
        {trend !== undefined && (
          <div className={`flex items-center text-sm ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
            <ArrowTrendingUpIcon className="w-4 h-4 mr-1" />
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <p className="text-gray-600 dark:text-gray-400 text-sm">{title}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
    </motion.div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Navigation Bar */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-primary-500 dark:from-primary-400 dark:to-primary-300 bg-clip-text text-transparent">
                  TaskFlow Pro
                </h1>
              </div>
              <nav className="ml-10 flex items-baseline space-x-4">
                <button
                  onClick={() => navigate('/board')}
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  <ViewColumnsIcon className="h-4 w-4 mr-1.5" />
                  Dashboard
                </button>
                <button
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-400"
                >
                  <ChartBarIcon className="h-4 w-4 mr-1.5" />
                  Analytics
                </button>
              </nav>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={toggleDarkMode}
                className="p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                aria-label="Toggle dark mode"
              >
                {darkMode ? (
                  <SunIcon className="h-5 w-5" />
                ) : (
                  <MoonIcon className="h-5 w-5" />
                )}
              </button>

              <div className="relative group">
                <button className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarColor()} flex items-center justify-center text-white font-bold text-sm ring-2 ring-white dark:ring-gray-800`}>
                  {getUserInitials()}
                </button>
                <div className="absolute right-0 mt-2 w-48 rounded-lg shadow-lg bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                  <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {user?.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {user?.email}
                    </p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center"
                  >
                    <ArrowRightOnRectangleIcon className="h-4 w-4 mr-2" />
                    Sign out
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          {/* Page Header with Date Range */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Analytics Dashboard</h2>
              <p className="text-gray-600 dark:text-gray-400 mt-2">Track your team's performance and productivity</p>
            </div>

            <div className="flex items-center bg-white dark:bg-gray-800 rounded-lg px-4 py-2 shadow-sm">
              <CalendarIcon className="w-5 h-5 text-gray-500 mr-2" />
              <input
                type="date"
                value={format(dateRange.start, 'yyyy-MM-dd')}
                onChange={(e) => setDateRange({ ...dateRange, start: new Date(e.target.value) })}
                className="bg-transparent outline-none text-gray-700 dark:text-gray-300"
              />
              <span className="mx-2 text-gray-500">to</span>
              <input
                type="date"
                value={format(dateRange.end, 'yyyy-MM-dd')}
                onChange={(e) => setDateRange({ ...dateRange, end: new Date(e.target.value) })}
                className="bg-transparent outline-none text-gray-700 dark:text-gray-300"
              />
            </div>
          </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Tasks"
            value={analyticsData?.summary.totalTasks || 0}
            icon={<ChartBarIcon className="w-6 h-6 text-white" />}
            color="bg-blue-500"
          />
          <StatCard
            title="Completed This Week"
            value={analyticsData?.summary.completedThisWeek || 0}
            icon={<CheckCircleIcon className="w-6 h-6 text-white" />}
            trend={12}
            color="bg-green-500"
          />
          <StatCard
            title="Avg Completion Time"
            value={`${analyticsData?.summary.averageCompletionTime || 0}h`}
            icon={<ClockIcon className="w-6 h-6 text-white" />}
            color="bg-purple-500"
          />
          <StatCard
            title="Team Velocity"
            value={analyticsData?.summary.teamVelocity || 0}
            icon={<ArrowTrendingUpIcon className="w-6 h-6 text-white" />}
            trend={8}
            color="bg-orange-500"
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card Distribution */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm"
            ref={(el) => chartsRef.current['distribution'] = el}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Card Distribution</h2>
              <button
                onClick={() => exportChart('distribution')}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <ArrowDownTrayIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analyticsData?.distribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  animationBegin={0}
                  animationDuration={800}
                >
                  {analyticsData?.distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Velocity Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm"
            ref={(el) => chartsRef.current['velocity'] = el}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Team Velocity</h2>
              <button
                onClick={() => exportChart('velocity')}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <ArrowDownTrayIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={analyticsData?.velocity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="completed"
                  stroke="#34d399"
                  strokeWidth={2}
                  dot={{ fill: '#34d399', r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Completed"
                />
                <Line
                  type="monotone"
                  dataKey="created"
                  stroke="#60a5fa"
                  strokeWidth={2}
                  dot={{ fill: '#60a5fa', r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Created"
                />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Priority Breakdown */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm"
            ref={(el) => chartsRef.current['priority'] = el}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Priority Breakdown</h2>
              <button
                onClick={() => exportChart('priority')}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <ArrowDownTrayIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analyticsData?.priority}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="priority" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                />
                <Bar dataKey="count" fill="#8884d8" radius={[8, 8, 0, 0]}>
                  {analyticsData?.priority.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Team Activity Heat Map */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Team Activity</h2>
              <UsersIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </div>
            <div className="space-y-4">
              {analyticsData?.teamActivity.map((member, index) => {
                const completionRate = member.tasks > 0 ? (member.completed / member.tasks) * 100 : 0;
                return (
                  <motion.div
                    key={member.member}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                        style={{ backgroundColor: member.avatar }}
                      >
                        {member.member.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{member.member}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {member.completed} of {member.tasks} tasks
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-32">
                        <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${completionRate}%` }}
                            transition={{ duration: 0.8, delay: index * 0.1 }}
                            className="bg-green-500 h-2 rounded-full"
                          />
                        </div>
                      </div>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-12 text-right">
                        {completionRate.toFixed(0)}%
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};