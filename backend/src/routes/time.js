import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Start time tracking for a card
router.post('/cards/:cardId/time/start', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { userId } = req.body;

    // Check if there's already an active timer for this user
    const activeTimer = await prisma.timeLog.findFirst({
      where: {
        userId: parseInt(userId),
        endTime: null
      }
    });

    if (activeTimer) {
      return res.status(400).json({
        error: 'User already has an active timer running',
        activeTimer
      });
    }

    // Create new time log entry
    const timeLog = await prisma.timeLog.create({
      data: {
        cardId: parseInt(cardId),
        userId: parseInt(userId),
        startTime: new Date()
      },
      include: {
        card: {
          select: { title: true }
        },
        user: {
          select: { name: true }
        }
      }
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(`board:${req.body.boardId}`).emit('timer:started', {
      timeLog,
      cardId: parseInt(cardId),
      userId: parseInt(userId)
    });

    res.json(timeLog);
  } catch (error) {
    console.error('Error starting timer:', error);
    res.status(500).json({ error: 'Failed to start timer' });
  }
});

// Stop time tracking for a card
router.post('/cards/:cardId/time/stop', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { userId } = req.body;

    // Find active timer
    const activeTimer = await prisma.timeLog.findFirst({
      where: {
        cardId: parseInt(cardId),
        userId: parseInt(userId),
        endTime: null
      }
    });

    if (!activeTimer) {
      return res.status(404).json({ error: 'No active timer found for this card' });
    }

    const endTime = new Date();
    const duration = Math.round((endTime - activeTimer.startTime) / 1000); // in seconds

    // Update timer with end time and duration
    const updatedTimer = await prisma.timeLog.update({
      where: { id: activeTimer.id },
      data: {
        endTime,
        duration
      },
      include: {
        card: {
          select: { title: true }
        },
        user: {
          select: { name: true }
        }
      }
    });

    // Update card's total time spent
    await prisma.card.update({
      where: { id: parseInt(cardId) },
      data: {
        timeSpent: {
          increment: duration
        }
      }
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(`board:${req.body.boardId}`).emit('timer:stopped', {
      timeLog: updatedTimer,
      cardId: parseInt(cardId),
      userId: parseInt(userId),
      duration
    });

    res.json(updatedTimer);
  } catch (error) {
    console.error('Error stopping timer:', error);
    res.status(500).json({ error: 'Failed to stop timer' });
  }
});

// Get time logs for a card
router.get('/cards/:cardId/time/logs', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { limit = 20, offset = 0 } = req.query;

    const timeLogs = await prisma.timeLog.findMany({
      where: {
        cardId: parseInt(cardId),
        endTime: { not: null } // Only completed sessions
      },
      include: {
        user: {
          select: { id: true, name: true, avatarColor: true }
        }
      },
      orderBy: { startTime: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset)
    });

    const totalTime = await prisma.timeLog.aggregate({
      where: {
        cardId: parseInt(cardId),
        endTime: { not: null }
      },
      _sum: {
        duration: true
      }
    });

    res.json({
      timeLogs,
      totalTime: totalTime._sum.duration || 0
    });
  } catch (error) {
    console.error('Error fetching time logs:', error);
    res.status(500).json({ error: 'Failed to fetch time logs' });
  }
});

// Get active timer for a user
router.get('/users/:userId/time/active', async (req, res) => {
  try {
    const { userId } = req.params;

    const activeTimer = await prisma.timeLog.findFirst({
      where: {
        userId: parseInt(userId),
        endTime: null
      },
      include: {
        card: {
          select: { id: true, title: true, columnId: true }
        }
      }
    });

    res.json(activeTimer);
  } catch (error) {
    console.error('Error fetching active timer:', error);
    res.status(500).json({ error: 'Failed to fetch active timer' });
  }
});

// Get time summary for user (daily/weekly)
router.get('/users/:userId/time/summary', async (req, res) => {
  try {
    const { userId } = req.params;
    const { period = 'week' } = req.query;

    let startDate;
    if (period === 'day') {
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'week') {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'month') {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      startDate.setHours(0, 0, 0, 0);
    }

    const summary = await prisma.timeLog.groupBy({
      by: ['cardId'],
      where: {
        userId: parseInt(userId),
        endTime: { not: null },
        startTime: { gte: startDate }
      },
      _sum: {
        duration: true
      },
      _count: {
        id: true
      }
    });

    // Get card details for the summary
    const cardIds = summary.map(s => s.cardId);
    const cards = await prisma.card.findMany({
      where: { id: { in: cardIds } },
      select: { id: true, title: true }
    });

    const enrichedSummary = summary.map(s => ({
      ...s,
      card: cards.find(c => c.id === s.cardId)
    }));

    const totalTime = summary.reduce((acc, curr) => acc + (curr._sum.duration || 0), 0);

    res.json({
      period,
      startDate,
      totalTime,
      sessions: summary.reduce((acc, curr) => acc + curr._count.id, 0),
      breakdown: enrichedSummary
    });
  } catch (error) {
    console.error('Error fetching time summary:', error);
    res.status(500).json({ error: 'Failed to fetch time summary' });
  }
});

export default router;