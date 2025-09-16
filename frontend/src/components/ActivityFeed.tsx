import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import {
  Activity,
  ChevronRight,
  ChevronDown,
  Filter,
  X,
  Clock,
  MessageSquare,
  Move,
  Plus,
  Edit,
  Trash,
  User,
  Check
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useBoardStore } from '../stores/boardStore';
import { socket } from '../lib/socket';

interface ActivityItem {
  id: number;
  boardId: number;
  userId: number;
  cardId?: number;
  type: string;
  description: string;
  metadata?: string;
  isRead: boolean;
  createdAt: string;
  user: {
    id: number;
    name: string;
    email: string;
    avatarColor: string;
  };
  card?: {
    id: number;
    title: string;
  };
}

interface ActivityGroup {
  today: ActivityItem[];
  yesterday: ActivityItem[];
  thisWeek: ActivityItem[];
  older: ActivityItem[];
}

export const ActivityFeed: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activities, setActivities] = useState<ActivityGroup>({
    today: [],
    yesterday: [],
    thisWeek: [],
    older: []
  });
  const [filter, setFilter] = useState<{
    type?: string;
    userId?: number;
  }>({});
  const [showFilter, setShowFilter] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const { token } = useAuthStore();
  const { board, users } = useBoardStore();

  useEffect(() => {
    if (board) {
      fetchActivities();
    }

    // Socket listeners
    socket.on('activity:created', handleActivityCreated);
    socket.on('card:created', handleCardActivity);
    socket.on('card:updated', handleCardActivity);
    socket.on('card:moved', handleCardActivity);
    socket.on('card:deleted', handleCardActivity);
    socket.on('comment:created', handleCommentActivity);

    return () => {
      socket.off('activity:created', handleActivityCreated);
      socket.off('card:created', handleCardActivity);
      socket.off('card:updated', handleCardActivity);
      socket.off('card:moved', handleCardActivity);
      socket.off('card:deleted', handleCardActivity);
      socket.off('comment:created', handleCommentActivity);
    };
  }, [board, filter]);

  const fetchActivities = async () => {
    if (!board) return;

    try {
      const params = new URLSearchParams();
      if (filter.type) params.append('filter[type]', filter.type);
      if (filter.userId) params.append('filter[userId]', filter.userId.toString());

      const response = await fetch(
        `http://localhost:3001/api/boards/${board.id}/activities?${params.toString()}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setActivities(data);
        updateUnreadCount(data);
      }
    } catch (error) {
      console.error('Error fetching activities:', error);
    }
  };

  const updateUnreadCount = (data: ActivityGroup) => {
    let count = 0;
    Object.values(data).forEach(group => {
      count += group.filter(a => !a.isRead).length;
    });
    setUnreadCount(count);
  };

  const handleActivityCreated = (activity: ActivityItem) => {
    const now = new Date();
    const activityDate = new Date(activity.createdAt);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const thisWeek = new Date(today);
    thisWeek.setDate(thisWeek.getDate() - 7);

    setActivities(prev => {
      const newActivities = { ...prev };

      if (activityDate >= today) {
        newActivities.today = [activity, ...newActivities.today];
      } else if (activityDate >= yesterday) {
        newActivities.yesterday = [activity, ...newActivities.yesterday];
      } else if (activityDate >= thisWeek) {
        newActivities.thisWeek = [activity, ...newActivities.thisWeek];
      } else {
        newActivities.older = [activity, ...newActivities.older];
      }

      return newActivities;
    });

    if (!activity.isRead) {
      setUnreadCount(prev => prev + 1);
    }
  };

  const handleCardActivity = (data: any) => {
    const activityType = data.type || 'card_updated';
    const activity: Partial<ActivityItem> = {
      boardId: board?.id,
      userId: data.userId,
      cardId: data.id || data.cardId,
      type: activityType,
      description: getActivityDescription(activityType, data),
      createdAt: new Date().toISOString(),
      isRead: false
    };

    handleActivityCreated(activity as ActivityItem);
  };

  const handleCommentActivity = (data: any) => {
    const activity: Partial<ActivityItem> = {
      boardId: board?.id,
      userId: data.userId,
      cardId: data.cardId,
      type: 'comment_added',
      description: `${data.user?.name || 'Someone'} commented on a card`,
      createdAt: new Date().toISOString(),
      isRead: false
    };

    handleActivityCreated(activity as ActivityItem);
  };

  const getActivityDescription = (type: string, data: any): string => {
    const userName = data.user?.name || 'Someone';

    switch (type) {
      case 'card_created':
        return `${userName} created a new card`;
      case 'card_moved':
        return `${userName} moved a card`;
      case 'card_updated':
        return `${userName} updated a card`;
      case 'card_deleted':
        return `${userName} deleted a card`;
      case 'comment_added':
        return `${userName} commented on a card`;
      default:
        return `${userName} performed an action`;
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'card_created':
        return <Plus className="w-4 h-4" />;
      case 'card_moved':
        return <Move className="w-4 h-4" />;
      case 'card_updated':
        return <Edit className="w-4 h-4" />;
      case 'card_deleted':
        return <Trash className="w-4 h-4" />;
      case 'comment_added':
        return <MessageSquare className="w-4 h-4" />;
      case 'user_joined':
        return <User className="w-4 h-4" />;
      default:
        return <Activity className="w-4 h-4" />;
    }
  };

  const markAllAsRead = async () => {
    if (!board) return;

    try {
      const response = await fetch(
        `http://localhost:3001/api/boards/${board.id}/activities/mark-all-read`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        setActivities(prev => {
          const newActivities = { ...prev };
          Object.keys(newActivities).forEach(key => {
            newActivities[key as keyof ActivityGroup] = newActivities[key as keyof ActivityGroup].map(a => ({
              ...a,
              isRead: true
            }));
          });
          return newActivities;
        });
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Error marking activities as read:', error);
    }
  };

  const handleActivityClick = (activity: ActivityItem) => {
    // For now, just log the activity - can be enhanced later to open card modal
    console.log('Activity clicked:', activity);
  };

  const renderActivityGroup = (title: string, items: ActivityItem[]) => {
    if (items.length === 0) return null;

    return (
      <div className="mb-4">
        <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">{title}</h4>
        <div className="space-y-2">
          {items.map((activity) => (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className={`flex gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer ${
                !activity.isRead ? 'bg-blue-50' : ''
              }`}
              onClick={() => handleActivityClick(activity)}
            >
              {/* Avatar */}
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs flex-shrink-0"
                style={{ backgroundColor: activity.user.avatarColor }}
              >
                {activity.user.name[0].toUpperCase()}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">{activity.user.name}</span>{' '}
                      {activity.description}
                    </p>
                    {activity.card && (
                      <p className="text-xs text-gray-500 truncate">
                        "{activity.card.title}"
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  <div className="flex-shrink-0 ml-2">
                    {getActivityIcon(activity.type)}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className={`fixed right-0 top-0 h-full transition-all duration-300 z-20 ${
      isExpanded ? 'w-80 bg-white border-l shadow-xl' : 'w-12'
    }`}>
      {/* Header */}
      {isExpanded ? (
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            <span className="font-semibold">Activity Feed</span>
            {unreadCount > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-blue-500 text-white text-xs rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <button
            onClick={() => setIsExpanded(false)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      ) : (
        <div className="absolute top-1/2 -translate-y-1/2 -left-2">
          <button
            onClick={() => setIsExpanded(true)}
            className="bg-white border shadow-lg rounded-l-lg p-3 hover:translate-x-1 transition-all flex items-center gap-2 hover:bg-gray-100"
          >
            <ChevronRight className="w-5 h-5 rotate-180" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -left-1 px-1.5 py-0.5 bg-red-500 text-white text-xs rounded-full">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Filter and Actions */}
      {isExpanded && (
        <div className="flex justify-end gap-2 px-4 py-2 border-b">
            <button
              onClick={() => setShowFilter(!showFilter)}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <Filter className="w-4 h-4" />
            </button>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="p-2 hover:bg-gray-100 rounded-lg"
                title="Mark all as read"
              >
                <Check className="w-4 h-4" />
              </button>
            )}
        </div>
      )}

      {/* Filters */}
      {isExpanded && showFilter && (
        <div className="p-4 border-b bg-gray-50">
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-500">Type</label>
              <select
                value={filter.type || ''}
                onChange={(e) => setFilter({ ...filter, type: e.target.value || undefined })}
                className="w-full mt-1 p-2 border rounded-lg text-sm"
              >
                <option value="">All Types</option>
                <option value="card_created">Cards Created</option>
                <option value="card_moved">Cards Moved</option>
                <option value="card_updated">Cards Updated</option>
                <option value="comment_added">Comments</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500">User</label>
              <select
                value={filter.userId || ''}
                onChange={(e) => setFilter({ ...filter, userId: e.target.value ? parseInt(e.target.value) : undefined })}
                className="w-full mt-1 p-2 border rounded-lg text-sm"
              >
                <option value="">All Users</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => {
                setFilter({});
                setShowFilter(false);
              }}
              className="w-full py-2 bg-gray-200 text-gray-700 rounded-lg text-sm hover:bg-gray-300"
            >
              Clear Filters
            </button>
          </div>
        </div>
      )}

      {/* Activities */}
      {isExpanded && (
        <div className="flex-1 overflow-y-auto p-4">
          <AnimatePresence>
            {renderActivityGroup('Today', activities.today)}
            {renderActivityGroup('Yesterday', activities.yesterday)}
            {renderActivityGroup('This Week', activities.thisWeek)}
            {renderActivityGroup('Older', activities.older)}
          </AnimatePresence>

          {Object.values(activities).every(group => group.length === 0) && (
            <div className="text-center text-gray-500 py-8">
              <Activity className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>No activities yet</p>
            </div>
          )}
        </div>
      )}

    </div>
  );
};