import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

router.get('/boards/:boardId/labels', async (req, res) => {
  try {
    const { boardId } = req.params;
    const labels = await prisma.label.findMany({
      where: { boardId: parseInt(boardId) },
      orderBy: { name: 'asc' }
    });
    res.json({ success: true, labels });
  } catch (error) {
    console.error('Error fetching labels:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch labels' });
  }
});

router.post('/labels', async (req, res) => {
  try {
    const { boardId, name, color } = req.body;

    const label = await prisma.label.create({
      data: {
        boardId: parseInt(boardId),
        name,
        color
      }
    });

    req.app.get('io').emit('label:created', label);
    res.json({ success: true, label });
  } catch (error) {
    console.error('Error creating label:', error);
    res.status(500).json({ success: false, error: 'Failed to create label' });
  }
});

router.put('/labels/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, color } = req.body;

    const label = await prisma.label.update({
      where: { id: parseInt(id) },
      data: { name, color }
    });

    req.app.get('io').emit('label:updated', label);
    res.json({ success: true, label });
  } catch (error) {
    console.error('Error updating label:', error);
    res.status(500).json({ success: false, error: 'Failed to update label' });
  }
});

router.delete('/labels/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.cardLabel.deleteMany({
      where: { labelId: parseInt(id) }
    });

    await prisma.label.delete({
      where: { id: parseInt(id) }
    });

    req.app.get('io').emit('label:deleted', { id: parseInt(id) });
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting label:', error);
    res.status(500).json({ success: false, error: 'Failed to delete label' });
  }
});

router.post('/cards/:cardId/labels', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { labelIds } = req.body;

    await prisma.cardLabel.deleteMany({
      where: { cardId: parseInt(cardId) }
    });

    const cardLabels = await Promise.all(
      labelIds.map(labelId =>
        prisma.cardLabel.create({
          data: {
            cardId: parseInt(cardId),
            labelId: parseInt(labelId)
          },
          include: { label: true }
        })
      )
    );

    const card = await prisma.card.findUnique({
      where: { id: parseInt(cardId) },
      include: {
        labels: {
          include: { label: true }
        }
      }
    });

    req.app.get('io').emit('card:labels:updated', card);
    res.json({ success: true, card });
  } catch (error) {
    console.error('Error updating card labels:', error);
    res.status(500).json({ success: false, error: 'Failed to update card labels' });
  }
});

export default router;