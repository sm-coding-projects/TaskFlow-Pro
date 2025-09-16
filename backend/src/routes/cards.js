import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

router.post('/cards', async (req, res) => {
  try {
    const { columnId, title, description, priority, assigneeId } = req.body;

    // Convert string IDs to integers
    const numColumnId = parseInt(columnId);

    const maxPosition = await prisma.card.findFirst({
      where: { columnId: numColumnId },
      orderBy: { position: 'desc' },
      select: { position: true }
    });

    const position = maxPosition ? maxPosition.position + 1000 : 1000;

    const card = await prisma.card.create({
      data: {
        columnId: numColumnId,
        title,
        description: description || '',
        priority: priority || 'medium',
        assigneeId: assigneeId ? parseInt(assigneeId) : null,
        position
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarColor: true
          }
        },
        labels: {
          include: {
            label: true
          }
        }
      }
    });

    const transformedCard = {
      ...card,
      id: card.id.toString(),
      columnId: card.columnId.toString(),
      assigneeId: card.assigneeId ? card.assigneeId.toString() : null,
      assignee: card.assignee ? {
        ...card.assignee,
        id: card.assignee.id.toString()
      } : null,
      labels: card.labels ? card.labels.map(cl => ({
        ...cl.label,
        id: cl.label.id.toString(),
        boardId: cl.label.boardId.toString()
      })) : []
    };

    // Don't emit socket events - let clients handle their own updates

    res.json({
      success: true,
      data: transformedCard
    });
  } catch (error) {
    console.error('Error creating card:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create card'
    });
  }
});

router.put('/cards/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, priority, assigneeId } = req.body;

    const numAssigneeId = assigneeId ? parseInt(assigneeId) : null;

    const card = await prisma.card.update({
      where: { id: parseInt(id) },
      data: {
        title,
        description,
        priority,
        assigneeId: numAssigneeId
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarColor: true
          }
        },
        labels: {
          include: {
            label: true
          }
        }
      }
    });

    const transformedCard = {
      ...card,
      id: card.id.toString(),
      columnId: card.columnId.toString(),
      assigneeId: card.assigneeId ? card.assigneeId.toString() : null,
      assignee: card.assignee ? {
        ...card.assignee,
        id: card.assignee.id.toString()
      } : null,
      labels: card.labels ? card.labels.map(cl => ({
        ...cl.label,
        id: cl.label.id.toString(),
        boardId: cl.label.boardId.toString()
      })) : []
    };

    // Don't emit socket events - let clients handle their own updates

    res.json({
      success: true,
      data: transformedCard
    });
  } catch (error) {
    console.error('Error updating card:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update card'
    });
  }
});

router.delete('/cards/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.card.delete({
      where: { id: parseInt(id) }
    });

    // Don't emit socket events - let clients handle their own updates

    res.json({
      success: true,
      message: 'Card deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting card:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete card'
    });
  }
});

router.put('/cards/:id/move', async (req, res) => {
  try {
    const { id } = req.params;
    const { columnId, position } = req.body;

    const cardId = parseInt(id);
    const targetColumnId = parseInt(columnId);
    const targetPosition = position;

    const currentCard = await prisma.card.findUnique({
      where: { id: cardId }
    });

    if (!currentCard) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    const isSameColumn = currentCard.columnId === targetColumnId;

    if (isSameColumn && currentCard.position === targetPosition) {
      return res.json({
        success: true,
        data: currentCard
      });
    }

    await prisma.$transaction(async (tx) => {
      if (isSameColumn) {
        const cardsToUpdate = await tx.card.findMany({
          where: {
            columnId: targetColumnId,
            position: currentCard.position < targetPosition
              ? { gt: currentCard.position, lte: targetPosition }
              : { gte: targetPosition, lt: currentCard.position }
          }
        });

        for (const card of cardsToUpdate) {
          await tx.card.update({
            where: { id: card.id },
            data: {
              position: currentCard.position < targetPosition
                ? card.position - 1000
                : card.position + 1000
            }
          });
        }
      } else {
        const sourceCards = await tx.card.findMany({
          where: {
            columnId: currentCard.columnId,
            position: { gt: currentCard.position }
          }
        });

        for (const card of sourceCards) {
          await tx.card.update({
            where: { id: card.id },
            data: { position: card.position - 1000 }
          });
        }

        const targetCards = await tx.card.findMany({
          where: {
            columnId: targetColumnId,
            position: { gte: targetPosition }
          }
        });

        for (const card of targetCards) {
          await tx.card.update({
            where: { id: card.id },
            data: { position: card.position + 1000 }
          });
        }
      }

      await tx.card.update({
        where: { id: cardId },
        data: {
          columnId: targetColumnId,
          position: targetPosition
        }
      });
    });

    const updatedCard = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarColor: true
          }
        },
        labels: {
          include: {
            label: true
          }
        }
      }
    });

    const transformedCard = {
      ...updatedCard,
      id: updatedCard.id.toString(),
      columnId: updatedCard.columnId.toString(),
      assigneeId: updatedCard.assigneeId ? updatedCard.assigneeId.toString() : null,
      assignee: updatedCard.assignee ? {
        ...updatedCard.assignee,
        id: updatedCard.assignee.id.toString()
      } : null,
      labels: updatedCard.labels ? updatedCard.labels.map(cl => ({
        ...cl.label,
        id: cl.label.id.toString(),
        boardId: cl.label.boardId.toString()
      })) : []
    };

    // Don't emit socket events - let clients handle their own updates

    res.json({
      success: true,
      data: transformedCard
    });
  } catch (error) {
    console.error('Error moving card:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to move card'
    });
  }
});

export default router;