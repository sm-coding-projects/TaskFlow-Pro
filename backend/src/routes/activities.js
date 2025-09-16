import express from 'express';
import { PrismaClient } from '@prisma/client';
import { verifyToken } from '../auth.js';

const prisma = new PrismaClient();

const router = express.Router();

// Get activities for a board
router.get('/boards/:boardId/activities', verifyToken, async (req, res) => {
  try {
    const { boardId } = req.params;
    const { limit = 50, offset = 0, filter } = req.query;

    const where = { boardId: parseInt(boardId) };

    // Apply filters
    if (filter) {
      if (filter.type) {
        where.type = filter.type;
      }
      if (filter.userId) {
        where.userId = parseInt(filter.userId);
      }
    }

    const activities = await prisma.activity.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarColor: true
          }
        },
        card: {
          select: {
            id: true,
            title: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset)
    });

    // Group activities by time period
    const groupedActivities = groupActivitiesByTime(activities);

    res.json(groupedActivities);
  } catch (error) {
    console.error('Error fetching activities:', error);
    res.status(500).json({ error: 'Failed to fetch activities' });
  }
});

// Mark activities as read
router.put('/activities/mark-read', verifyToken, async (req, res) => {
  try {
    const { activityIds } = req.body;

    await prisma.activity.updateMany({
      where: {
        id: { in: activityIds.map(id => parseInt(id)) }
      },
      data: { isRead: true }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error marking activities as read:', error);
    res.status(500).json({ error: 'Failed to mark activities as read' });
  }
});

// Mark all activities as read for a board
router.put('/boards/:boardId/activities/mark-all-read', verifyToken, async (req, res) => {
  try {
    const { boardId } = req.params;

    await prisma.activity.updateMany({
      where: { boardId: parseInt(boardId) },
      data: { isRead: true }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error marking all activities as read:', error);
    res.status(500).json({ error: 'Failed to mark all activities as read' });
  }
});

// Helper function to group activities by time period
function groupActivitiesByTime(activities) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const thisWeek = new Date(today);
  thisWeek.setDate(thisWeek.getDate() - 7);

  const groups = {
    today: [],
    yesterday: [],
    thisWeek: [],
    older: []
  };

  activities.forEach(activity => {
    const activityDate = new Date(activity.createdAt);

    if (activityDate >= today) {
      groups.today.push(activity);
    } else if (activityDate >= yesterday) {
      groups.yesterday.push(activity);
    } else if (activityDate >= thisWeek) {
      groups.thisWeek.push(activity);
    } else {
      groups.older.push(activity);
    }
  });

  return groups;
}

export default router;