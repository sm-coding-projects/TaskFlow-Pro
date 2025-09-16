import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Circle } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useBoardStore } from '../stores/boardStore';
import { socket } from '../lib/socket';

interface ActiveUser {
  socketId: string;
  userId: number;
  name: string;
  email: string;
  avatarColor: string;
  isActive: boolean;
  isDragging?: boolean;
  cursorX?: number;
  cursorY?: number;
}

interface CursorPosition {
  socketId: string;
  userId: number;
  userName: string;
  x: number;
  y: number;
  avatarColor: string;
}

export const PresenceIndicators: React.FC = () => {
  const [activeUsers, setActiveUsers] = useState<Map<string, ActiveUser>>(new Map());
  const [cursors, setCursors] = useState<Map<string, CursorPosition>>(new Map());
  const [showUserList, setShowUserList] = useState(false);

  const { user } = useAuthStore();
  const { users } = useBoardStore();

  useEffect(() => {
    // Socket listeners
    socket.on('user:joined', handleUserJoined);
    socket.on('user:left', handleUserLeft);
    socket.on('presence:updated', handlePresenceUpdate);
    socket.on('presence:cursor', handleCursorUpdate);

    // Send initial presence
    if (user) {
      socket.emit('presence:update', {
        userId: user.id,
        userName: user.name,
        email: user.email,
        avatarColor: user.avatarColor || '#3B82F6',
        isActive: true
      });
    }

    // Track mouse movement
    const handleMouseMove = (e: MouseEvent) => {
      if (user) {
        socket.emit('presence:cursor', {
          userId: user.id,
          userName: user.name,
          x: e.clientX,
          y: e.clientY,
          avatarColor: user.avatarColor || '#3B82F6'
        });
      }
    };

    // Throttle mouse movement events
    let throttleTimer: NodeJS.Timeout;
    const throttledMouseMove = (e: MouseEvent) => {
      if (!throttleTimer) {
        throttleTimer = setTimeout(() => {
          handleMouseMove(e);
          throttleTimer = null as any;
        }, 50);
      }
    };

    document.addEventListener('mousemove', throttledMouseMove);

    return () => {
      socket.off('user:joined', handleUserJoined);
      socket.off('user:left', handleUserLeft);
      socket.off('presence:updated', handlePresenceUpdate);
      socket.off('presence:cursor', handleCursorUpdate);
      document.removeEventListener('mousemove', throttledMouseMove);
    };
  }, [user]);

  const handleUserJoined = (data: { socketId: string; timestamp: string }) => {
    console.log('User joined:', data);
  };

  const handleUserLeft = (data: { socketId: string; timestamp: string }) => {
    setActiveUsers(prev => {
      const newMap = new Map(prev);
      newMap.delete(data.socketId);
      return newMap;
    });

    setCursors(prev => {
      const newMap = new Map(prev);
      newMap.delete(data.socketId);
      return newMap;
    });
  };

  const handlePresenceUpdate = (data: any) => {
    if (data.userId !== user?.id) {
      setActiveUsers(prev => {
        const newMap = new Map(prev);
        newMap.set(data.socketId, {
          socketId: data.socketId,
          userId: data.userId,
          name: data.userName,
          email: data.email,
          avatarColor: data.avatarColor,
          isActive: data.isActive,
          isDragging: data.isDragging
        });
        return newMap;
      });
    }
  };

  const handleCursorUpdate = (data: any) => {
    if (data.userId !== user?.id) {
      setCursors(prev => {
        const newMap = new Map(prev);
        newMap.set(data.socketId, {
          socketId: data.socketId,
          userId: data.userId,
          userName: data.userName,
          x: data.x,
          y: data.y,
          avatarColor: data.avatarColor
        });
        return newMap;
      });

      // Remove cursor after inactivity
      setTimeout(() => {
        setCursors(prev => {
          const newMap = new Map(prev);
          const cursor = newMap.get(data.socketId);
          if (cursor && cursor.x === data.x && cursor.y === data.y) {
            newMap.delete(data.socketId);
          }
          return newMap;
        });
      }, 5000);
    }
  };

  const activeUsersList = Array.from(activeUsers.values());

  return (
    <>
      {/* Active Users in Header */}
      <div className="relative">
        <button
          onClick={() => setShowUserList(!showUserList)}
          className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <Users className="w-5 h-5 text-gray-600" />
          <span className="text-sm text-gray-700">
            {activeUsersList.length + 1} active
          </span>

          {/* Avatar Stack */}
          <div className="flex -space-x-2">
            {/* Current User */}
            <div
              className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-white text-xs font-semibold z-10"
              style={{ backgroundColor: user?.avatarColor || '#3B82F6' }}
              title={user?.name}
            >
              {user?.name?.[0].toUpperCase()}
            </div>

            {/* Other Active Users */}
            {activeUsersList.slice(0, 3).map((activeUser) => (
              <div
                key={activeUser.socketId}
                className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-white text-xs font-semibold"
                style={{ backgroundColor: activeUser.avatarColor }}
                title={activeUser.name}
              >
                {activeUser.name[0].toUpperCase()}
              </div>
            ))}

            {activeUsersList.length > 3 && (
              <div className="w-8 h-8 rounded-full border-2 border-white bg-gray-300 flex items-center justify-center text-gray-700 text-xs font-semibold">
                +{activeUsersList.length - 3}
              </div>
            )}
          </div>
        </button>

        {/* User List Dropdown */}
        <AnimatePresence>
          {showUserList && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border z-50"
            >
              <div className="p-3 border-b">
                <h3 className="text-sm font-semibold text-gray-700">Active Users</h3>
              </div>

              <div className="max-h-80 overflow-y-auto">
                {/* Current User */}
                <div className="px-3 py-2 flex items-center gap-3 hover:bg-gray-50">
                  <div className="relative">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                      style={{ backgroundColor: user?.avatarColor || '#3B82F6' }}
                    >
                      {user?.name?.[0].toUpperCase()}
                    </div>
                    <Circle className="absolute bottom-0 right-0 w-3 h-3 text-green-500 fill-current" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {user?.name} (You)
                    </p>
                    <p className="text-xs text-gray-500">Active now</p>
                  </div>
                </div>

                {/* Other Users */}
                {activeUsersList.map((activeUser) => (
                  <div
                    key={activeUser.socketId}
                    className="px-3 py-2 flex items-center gap-3 hover:bg-gray-50"
                  >
                    <div className="relative">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                        style={{ backgroundColor: activeUser.avatarColor }}
                      >
                        {activeUser.name[0].toUpperCase()}
                      </div>
                      <Circle className="absolute bottom-0 right-0 w-3 h-3 text-green-500 fill-current" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {activeUser.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {activeUser.isDragging ? 'Dragging a card' : 'Active now'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Live Cursors */}
      <AnimatePresence>
        {Array.from(cursors.values()).map((cursor) => (
          <motion.div
            key={cursor.socketId}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            className="fixed pointer-events-none z-50"
            style={{
              left: cursor.x - 10,
              top: cursor.y - 10
            }}
          >
            <div className="relative">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M5.5 3.5L16.5 14.5L11.5 14.5L8.5 18.5L8.5 14.5L5.5 14.5L5.5 3.5Z"
                  fill={cursor.avatarColor}
                  stroke="white"
                  strokeWidth="1"
                />
              </svg>
              <div
                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-white"
                style={{ backgroundColor: cursor.avatarColor }}
              >
                {cursor.userName[0].toUpperCase()}
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </>
  );
};