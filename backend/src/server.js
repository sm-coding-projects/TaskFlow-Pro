import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import authRouter from './auth.js';
import boardRouter from './routes/board.js';
import cardRouter from './routes/cards.js';
import userRouter from './routes/users.js';
import analyticsRouter from './routes/analytics.js';
import labelsRouter from './routes/labels.js';
import commentsRouter from './routes/comments.js';
import activitiesRouter from './routes/activities.js';
import { setupSocketHandlers } from './socket/handlers.js';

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

const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

app.use((req, res, next) => {
  req.app.set('io', io);
  next();
});

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

app.use('/api/auth', authRouter);
app.use('/api', boardRouter);
app.use('/api', cardRouter);
app.use('/api', userRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api', labelsRouter);
app.use('/api', commentsRouter);
app.use('/api', activitiesRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

setupSocketHandlers(io);

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

httpServer.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log('🔌 WebSocket server ready for connections');
  console.log('📝 Available endpoints:');
  console.log('  - POST /api/auth/login');
  console.log('  - POST /api/auth/register');
  console.log('  - GET  /api/auth/me (requires token)');
  console.log('  - GET  /api/board');
  console.log('  - GET  /api/users');
  console.log('  - POST /api/cards');
  console.log('  - PUT  /api/cards/:id');
  console.log('  - DELETE /api/cards/:id');
  console.log('  - PUT  /api/cards/:id/move');
  console.log('  - GET  /api/analytics/distribution');
  console.log('  - GET  /api/analytics/velocity');
  console.log('  - GET  /api/analytics/team');
  console.log('  - GET  /api/analytics/summary');
  console.log('  - GET  /api/health');
});

export { io };
export default app;