import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Template variable substitution utility
function substituteVariables(text, variables = {}) {
  if (!text) return text;

  const defaultVars = {
    date: new Date().toLocaleDateString(),
    time: new Date().toLocaleTimeString(),
    user: variables.userName || 'User',
    sprint: variables.sprint || 'Current Sprint'
  };

  const allVars = { ...defaultVars, ...variables };

  return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return allVars[key] || match;
  });
}

// Get all templates for a board (or global templates)
router.get('/boards/:boardId/templates', async (req, res) => {
  try {
    const { boardId } = req.params;
    const { category, search } = req.query;

    const where = {
      OR: [
        { boardId: parseInt(boardId) },
        { boardId: null, isPublic: true }
      ]
    };

    if (category && category !== 'all') {
      where.category = category;
    }

    if (search) {
      where.OR = [
        ...where.OR.map(condition => ({
          ...condition,
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } }
          ]
        }))
      ];
    }

    const templates = await prisma.cardTemplate.findMany({
      where,
      include: {
        creator: {
          select: { id: true, name: true, avatarColor: true }
        }
      },
      orderBy: [
        { usageCount: 'desc' },
        { createdAt: 'desc' }
      ]
    });

    // Get template categories
    const categories = await prisma.cardTemplate.groupBy({
      by: ['category'],
      where: {
        OR: [
          { boardId: parseInt(boardId) },
          { boardId: null, isPublic: true }
        ]
      }
    });

    res.json({
      templates,
      categories: categories.map(c => c.category)
    });
  } catch (error) {
    console.error('Error fetching templates:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

// Create a new template
router.post('/boards/:boardId/templates', async (req, res) => {
  try {
    const { boardId } = req.params;
    const {
      name,
      description,
      category = 'Task',
      title,
      content,
      priority = 'medium',
      labels = [],
      variables = {},
      isPublic = false,
      createdBy
    } = req.body;

    const template = await prisma.cardTemplate.create({
      data: {
        name,
        description,
        category,
        title,
        content,
        priority,
        labels: JSON.stringify(labels),
        variables: JSON.stringify(variables),
        boardId: isPublic ? null : parseInt(boardId),
        isPublic,
        createdBy: parseInt(createdBy)
      },
      include: {
        creator: {
          select: { id: true, name: true, avatarColor: true }
        }
      }
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(`board:${boardId}`).emit('template:created', template);

    res.status(201).json(template);
  } catch (error) {
    console.error('Error creating template:', error);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

// Create card from template
router.post('/templates/:templateId/create-card', async (req, res) => {
  try {
    const { templateId } = req.params;
    const {
      columnId,
      boardId,
      userId,
      variables = {},
      position
    } = req.body;

    // Get template
    const template = await prisma.cardTemplate.findUnique({
      where: { id: parseInt(templateId) },
      include: {
        creator: {
          select: { name: true }
        }
      }
    });

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    // Get user info for variables
    const user = await prisma.user.findUnique({
      where: { id: parseInt(userId) },
      select: { name: true }
    });

    // Prepare variables for substitution
    const templateVariables = template.variables ? JSON.parse(template.variables) : {};
    const allVariables = {
      ...templateVariables,
      ...variables,
      userName: user?.name || 'User'
    };

    // Substitute variables in title and content
    const title = substituteVariables(template.title, allVariables);
    const description = substituteVariables(template.content, allVariables);

    // Get next position if not provided
    let cardPosition = position;
    if (cardPosition === undefined) {
      const lastCard = await prisma.card.findFirst({
        where: { columnId: parseInt(columnId) },
        orderBy: { position: 'desc' }
      });
      cardPosition = (lastCard?.position || 0) + 1000;
    }

    // Create card
    const card = await prisma.card.create({
      data: {
        title,
        description,
        priority: template.priority,
        columnId: parseInt(columnId),
        assigneeId: parseInt(userId),
        position: cardPosition
      },
      include: {
        assignee: {
          select: { id: true, name: true, avatarColor: true }
        },
        column: {
          select: { title: true }
        }
      }
    });

    // Create labels if specified in template
    if (template.labels) {
      const labelNames = JSON.parse(template.labels);
      for (const labelName of labelNames) {
        // Find or create label
        let label = await prisma.label.findFirst({
          where: {
            boardId: parseInt(boardId),
            name: labelName
          }
        });

        if (!label) {
          // Create new label with random color
          const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'];
          label = await prisma.label.create({
            data: {
              boardId: parseInt(boardId),
              name: labelName,
              color: colors[Math.floor(Math.random() * colors.length)]
            }
          });
        }

        // Associate label with card
        await prisma.cardLabel.create({
          data: {
            cardId: card.id,
            labelId: label.id
          }
        });
      }
    }

    // Increment template usage count
    await prisma.cardTemplate.update({
      where: { id: template.id },
      data: {
        usageCount: {
          increment: 1
        }
      }
    });

    // Get card with labels
    const cardWithLabels = await prisma.card.findUnique({
      where: { id: card.id },
      include: {
        assignee: {
          select: { id: true, name: true, avatarColor: true }
        },
        column: {
          select: { title: true }
        },
        labels: {
          include: {
            label: true
          }
        }
      }
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(`board:${boardId}`).emit('card:created', cardWithLabels);

    res.status(201).json({
      card: cardWithLabels,
      template: {
        id: template.id,
        name: template.name,
        usageCount: template.usageCount + 1
      }
    });
  } catch (error) {
    console.error('Error creating card from template:', error);
    res.status(500).json({ error: 'Failed to create card from template' });
  }
});

// Update template
router.put('/templates/:templateId', async (req, res) => {
  try {
    const { templateId } = req.params;
    const {
      name,
      description,
      category,
      title,
      content,
      priority,
      labels,
      variables,
      isPublic
    } = req.body;

    const template = await prisma.cardTemplate.update({
      where: { id: parseInt(templateId) },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(category && { category }),
        ...(title && { title }),
        ...(content !== undefined && { content }),
        ...(priority && { priority }),
        ...(labels && { labels: JSON.stringify(labels) }),
        ...(variables && { variables: JSON.stringify(variables) }),
        ...(isPublic !== undefined && { isPublic })
      },
      include: {
        creator: {
          select: { id: true, name: true, avatarColor: true }
        }
      }
    });

    res.json(template);
  } catch (error) {
    console.error('Error updating template:', error);
    res.status(500).json({ error: 'Failed to update template' });
  }
});

// Delete template
router.delete('/templates/:templateId', async (req, res) => {
  try {
    const { templateId } = req.params;

    await prisma.cardTemplate.delete({
      where: { id: parseInt(templateId) }
    });

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting template:', error);
    res.status(500).json({ error: 'Failed to delete template' });
  }
});

// Get template analytics
router.get('/templates/analytics', async (req, res) => {
  try {
    const { boardId, period = 'month' } = req.query;

    let startDate;
    if (period === 'week') {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === 'month') {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
    } else if (period === 'year') {
      startDate = new Date();
      startDate.setFullYear(startDate.getFullYear() - 1);
    }

    const where = {
      OR: [
        { boardId: boardId ? parseInt(boardId) : null },
        { boardId: null, isPublic: true }
      ]
    };

    if (startDate) {
      where.createdAt = { gte: startDate };
    }

    // Most used templates
    const mostUsed = await prisma.cardTemplate.findMany({
      where,
      orderBy: { usageCount: 'desc' },
      take: 10,
      include: {
        creator: {
          select: { name: true }
        }
      }
    });

    // Template usage by category
    const categoryStats = await prisma.cardTemplate.groupBy({
      by: ['category'],
      where,
      _count: {
        id: true
      },
      _sum: {
        usageCount: true
      }
    });

    // Recent templates
    const recent = await prisma.cardTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        creator: {
          select: { name: true }
        }
      }
    });

    res.json({
      period,
      mostUsed,
      categoryStats,
      recent,
      totalTemplates: mostUsed.length
    });
  } catch (error) {
    console.error('Error fetching template analytics:', error);
    res.status(500).json({ error: 'Failed to fetch template analytics' });
  }
});

export default router;