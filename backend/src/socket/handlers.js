export function setupSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`✅ Client connected: ${socket.id}`);

    socket.on('join:board', (boardId) => {
      const room = `board:${boardId}`;
      socket.join(room);
      console.log(`📌 Socket ${socket.id} joined room: ${room}`);

      io.to(room).emit('user:joined', {
        socketId: socket.id,
        timestamp: new Date().toISOString()
      });
    });

    socket.on('leave:board', (boardId) => {
      const room = `board:${boardId}`;
      socket.leave(room);
      console.log(`📤 Socket ${socket.id} left room: ${room}`);

      io.to(room).emit('user:left', {
        socketId: socket.id,
        timestamp: new Date().toISOString()
      });
    });

    socket.on('card:create', (data) => {
      console.log(`📝 Card creation event from ${socket.id}:`, data);
      socket.broadcast.emit('card:created', data);
    });

    socket.on('card:update', (data) => {
      console.log(`✏️ Card update event from ${socket.id}:`, data);
      socket.broadcast.emit('card:updated', data);
    });

    socket.on('card:move', (data) => {
      console.log(`🔄 Card move event from ${socket.id}:`, data);
      socket.broadcast.emit('card:moved', data);
    });

    socket.on('card:delete', (data) => {
      console.log(`🗑️ Card delete event from ${socket.id}:`, data);
      socket.broadcast.emit('card:deleted', data);
    });

    socket.on('column:rename', (data) => {
      console.log(`📝 Column rename event from ${socket.id}:`, data);
      socket.broadcast.emit('column:renamed', data);
    });

    // Comment events
    socket.on('comment:create', (data) => {
      console.log(`💬 Comment creation event from ${socket.id}:`, data);
      socket.broadcast.emit('comment:created', data);
    });

    socket.on('comment:update', (data) => {
      console.log(`✏️ Comment update event from ${socket.id}:`, data);
      socket.broadcast.emit('comment:updated', data);
    });

    socket.on('comment:delete', (data) => {
      console.log(`🗑️ Comment delete event from ${socket.id}:`, data);
      socket.broadcast.emit('comment:deleted', data);
    });

    // Activity events
    socket.on('activity:create', (data) => {
      console.log(`📊 Activity creation event from ${socket.id}:`, data);
      socket.broadcast.emit('activity:created', data);
    });

    // Presence events
    socket.on('presence:update', (data) => {
      console.log(`👤 Presence update from ${socket.id}:`, data);
      socket.broadcast.emit('presence:updated', {
        ...data,
        socketId: socket.id
      });
    });

    socket.on('presence:typing', (data) => {
      console.log(`⌨️ Typing indicator from ${socket.id}:`, data);
      socket.broadcast.emit('presence:typing', {
        ...data,
        socketId: socket.id
      });
    });

    socket.on('presence:cursor', (data) => {
      console.log(`🖱️ Cursor position from ${socket.id}:`, data);
      socket.broadcast.emit('presence:cursor', {
        ...data,
        socketId: socket.id
      });
    });

    socket.on('error', (error) => {
      console.error(`❌ Socket error from ${socket.id}:`, error);
    });

    socket.on('disconnect', (reason) => {
      console.log(`❌ Client disconnected: ${socket.id} (${reason})`);

      const rooms = Array.from(socket.rooms);
      rooms.forEach(room => {
        if (room.startsWith('board:')) {
          io.to(room).emit('user:left', {
            socketId: socket.id,
            timestamp: new Date().toISOString()
          });
        }
      });
    });
  });

  io.on('error', (error) => {
    console.error('❌ Socket.IO server error:', error);
  });

  console.log('🔌 Socket.IO handlers initialized');
}