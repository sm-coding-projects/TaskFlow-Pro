import express from 'express';
import { PrismaClient } from '@prisma/client';
import { verifyToken } from '../auth.js';

const prisma = new PrismaClient();

const router = express.Router();

// Get comments for a card
router.get('/cards/:cardId/comments', verifyToken, async (req, res) => {
  try {
    const { cardId } = req.params;

    const comments = await prisma.comment.findMany({
      where: { cardId: parseInt(cardId) },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarColor: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(comments);
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// Create a new comment
router.post('/cards/:cardId/comments', verifyToken, async (req, res) => {
  try {
    const { cardId } = req.params;
    const { content, mentions } = req.body;
    console.log('User object from JWT:', req.user);
    const userId = req.user.userId;

    const comment = await prisma.comment.create({
      data: {
        cardId: parseInt(cardId),
        userId,
        content,
        mentions: mentions ? JSON.stringify(mentions) : null
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarColor: true
          }
        }
      }
    });

    // Create activity for comment
    await prisma.activity.create({
      data: {
        boardId: 1, // For now, using default board
        userId,
        cardId: parseInt(cardId),
        type: 'comment_added',
        description: `${req.user.name} commented on a card`
      }
    });

    // Emit socket event for real-time update
    const io = req.app.get('io');
    io.emit('comment:created', comment);
    io.emit('activity:created', {
      type: 'comment_added',
      userId,
      cardId: parseInt(cardId),
      userName: req.user.name,
      comment
    });

    res.status(201).json(comment);
  } catch (error) {
    console.error('Error creating comment:', error);
    res.status(500).json({ error: 'Failed to create comment' });
  }
});

// Update a comment
router.put('/comments/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { content, mentions } = req.body;
    const userId = req.user.userId;

    // Check if user owns the comment
    const existingComment = await prisma.comment.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingComment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (existingComment.userId !== userId) {
      return res.status(403).json({ error: 'Unauthorized to edit this comment' });
    }

    const comment = await prisma.comment.update({
      where: { id: parseInt(id) },
      data: {
        content,
        mentions: mentions ? JSON.stringify(mentions) : null,
        editedAt: new Date()
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarColor: true
          }
        }
      }
    });

    // Emit socket event for real-time update
    const io = req.app.get('io');
    io.emit('comment:updated', comment);

    res.json(comment);
  } catch (error) {
    console.error('Error updating comment:', error);
    res.status(500).json({ error: 'Failed to update comment' });
  }
});

// Delete a comment
router.delete('/comments/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Check if user owns the comment
    const existingComment = await prisma.comment.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingComment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (existingComment.userId !== userId) {
      return res.status(403).json({ error: 'Unauthorized to delete this comment' });
    }

    await prisma.comment.delete({
      where: { id: parseInt(id) }
    });

    // Emit socket event for real-time update
    const io = req.app.get('io');
    io.emit('comment:deleted', { id: parseInt(id), cardId: existingComment.cardId });

    res.status(204).end();
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

export default router;