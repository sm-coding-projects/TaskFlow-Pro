import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../auth.js';

const router = express.Router();

const prisma = new PrismaClient();

// Cache for analytics data
const analyticsCache = new Map();
const CACHE_TTL = 60 * 1000; // 1 minute

// Helper function to get cached data
const getCachedData = (key) => {
  const cached = analyticsCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  return null;
};

// Helper function to set cached data
const setCachedData = (key, data) => {
  analyticsCache.set(key, { data, timestamp: Date.now() });
  return data;
};

// GET /api/analytics/distribution - Cards per column
router.get('/distribution', authenticateToken, async (req, res) => {
  try {
    const cacheKey = `distribution-${req.user.id}`;
    const cached = getCachedData(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const columns = await prisma.column.findMany({
      where: {
        board: {
          users: {
            some: {
              id: req.user.id
            }
          }
        }
      },
      include: {
        cards: {
          select: {
            id: true,
            priority: true
          }
        }
      },
      orderBy: {
        position: 'asc'
      }
    });

    const distribution = columns.map(column => ({
      columnId: column.id,
      columnTitle: column.title,
      count: column.cards.length,
      cards: column.cards
    }));

    setCachedData(cacheKey, distribution);
    res.json(distribution);
  } catch (error) {
    console.error('Failed to fetch distribution:', error);
    res.status(500).json({ error: 'Failed to fetch distribution data' });
  }
});

// GET /api/analytics/velocity - Completion rate over time
router.get('/velocity', authenticateToken, async (req, res) => {
  try {
    const { start = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), end = new Date() } = req.query;
    const startDate = new Date(start);
    const endDate = new Date(end);

    const cacheKey = `velocity-${req.user.id}-${startDate.toISOString()}-${endDate.toISOString()}`;
    const cached = getCachedData(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    // Get all cards with their history
    const cards = await prisma.card.findMany({
      where: {
        column: {
          board: {
            users: {
              some: {
                id: req.user.id
              }
            }
          }
        },
        OR: [
          {
            createdAt: {
              gte: startDate,
              lte: endDate
            }
          },
          {
            updatedAt: {
              gte: startDate,
              lte: endDate
            }
          }
        ]
      },
      include: {
        column: true
      }
    });

    // Group by date
    const velocityMap = new Map();
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const dateKey = currentDate.toISOString().split('T')[0];
      velocityMap.set(dateKey, { date: dateKey, completed: 0, created: 0 });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    cards.forEach(card => {
      const createdDate = card.createdAt.toISOString().split('T')[0];
      const updatedDate = card.updatedAt.toISOString().split('T')[0];

      if (velocityMap.has(createdDate)) {
        velocityMap.get(createdDate).created++;
      }

      if (card.column.title === 'Done' && velocityMap.has(updatedDate)) {
        velocityMap.get(updatedDate).completed++;
      }
    });

    const velocity = Array.from(velocityMap.values());
    setCachedData(cacheKey, velocity);
    res.json(velocity);
  } catch (error) {
    console.error('Failed to fetch velocity:', error);
    res.status(500).json({ error: 'Failed to fetch velocity data' });
  }
});

// GET /api/analytics/team - Stats per team member
router.get('/team', authenticateToken, async (req, res) => {
  try {
    const cacheKey = `team-${req.user.id}`;
    const cached = getCachedData(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const users = await prisma.user.findMany({
      where: {
        boards: {
          some: {
            users: {
              some: {
                id: req.user.id
              }
            }
          }
        }
      },
      include: {
        assignedCards: {
          include: {
            column: true
          }
        }
      }
    });

    const teamStats = users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      avatarColor: user.avatarColor,
      assignedTasks: user.assignedCards.length,
      completedTasks: user.assignedCards.filter(card => card.column.title === 'Done').length,
      inProgressTasks: user.assignedCards.filter(card => card.column.title === 'In Progress').length,
      todoTasks: user.assignedCards.filter(card => card.column.title === 'To Do').length
    }));

    setCachedData(cacheKey, teamStats);
    res.json(teamStats);
  } catch (error) {
    console.error('Failed to fetch team stats:', error);
    res.status(500).json({ error: 'Failed to fetch team statistics' });
  }
});

// GET /api/analytics/summary - Overview statistics
router.get('/summary', authenticateToken, async (req, res) => {
  try {
    const cacheKey = `summary-${req.user.id}`;
    const cached = getCachedData(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Get total tasks
    const totalTasks = await prisma.card.count({
      where: {
        column: {
          board: {
            users: {
              some: {
                id: req.user.id
              }
            }
          }
        }
      }
    });

    // Get completed this week
    const completedThisWeek = await prisma.card.count({
      where: {
        column: {
          title: 'Done',
          board: {
            users: {
              some: {
                id: req.user.id
              }
            }
          }
        },
        updatedAt: {
          gte: oneWeekAgo
        }
      }
    });

    // Calculate average completion time (in hours)
    const completedCards = await prisma.card.findMany({
      where: {
        column: {
          title: 'Done',
          board: {
            users: {
              some: {
                id: req.user.id
              }
            }
          }
        }
      },
      select: {
        createdAt: true,
        updatedAt: true
      }
    });

    let totalCompletionTime = 0;
    completedCards.forEach(card => {
      const timeDiff = card.updatedAt - card.createdAt;
      totalCompletionTime += timeDiff;
    });

    const averageCompletionTime = completedCards.length > 0
      ? Math.round(totalCompletionTime / completedCards.length / (1000 * 60 * 60)) // Convert to hours
      : 0;

    // Calculate team velocity (cards completed per day in the last week)
    const teamVelocity = Math.round(completedThisWeek / 7 * 10) / 10;

    const summary = {
      totalTasks,
      completedThisWeek,
      averageCompletionTime,
      teamVelocity
    };

    setCachedData(cacheKey, summary);
    res.json(summary);
  } catch (error) {
    console.error('Failed to fetch summary:', error);
    res.status(500).json({ error: 'Failed to fetch summary statistics' });
  }
});

export default router;