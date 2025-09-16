import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Import routes
import boardRoutes from './routes/board.js';
import cardRoutes from './routes/cards.js';
import userRoutes from './routes/users.js';
import authRoutes from './auth.js';
import commentRoutes from './routes/comments.js';
import activityRoutes from './routes/activities.js';
import labelRoutes from './routes/labels.js';
import timeRoutes from './routes/time.js';
import templateRoutes from './routes/templates.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }
});

const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

app.use(helmet({
  contentSecurityPolicy: false,
}));
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Make socket.io available to routes
app.set('io', io);

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Mount API routes
app.use('/api', boardRoutes);
app.use('/api', cardRoutes);
app.use('/api', userRoutes);
app.use('/api/auth', authRoutes);
app.use('/api', commentRoutes);
app.use('/api', activityRoutes);
app.use('/api', labelRoutes);
app.use('/api', timeRoutes);
app.use('/api', templateRoutes);

io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  socket.on('join:board', (boardId) => {
    socket.join(`board:${boardId}`);
    console.log(`Socket ${socket.id} joined board:${boardId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});