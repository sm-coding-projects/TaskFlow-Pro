import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

router.get('/board', async (req, res) => {
  try {
    const board = await prisma.board.findFirst({
      include: {
        columns: {
          orderBy: {
            position: 'asc'
          },
          include: {
            cards: {
              orderBy: {
                position: 'asc'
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
            }
          }
        }
      }
    });

    if (!board) {
      const newBoard = await prisma.board.create({
        data: {
          name: 'Main Board',
          columns: {
            create: [
              { title: 'To Do', position: 0 },
              { title: 'In Progress', position: 1 },
              { title: 'In Review', position: 2 },
              { title: 'Done', position: 3 }
            ]
          }
        },
        include: {
          columns: {
            orderBy: {
              position: 'asc'
            },
            include: {
              cards: {
                orderBy: {
                  position: 'asc'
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
              }
            }
          }
        }
      });

      return res.json({
        success: true,
        data: newBoard
      });
    }

    // Transform IDs to strings for frontend compatibility
    const transformedBoard = {
      ...board,
      id: board.id.toString(),
      columns: board.columns.map(column => ({
        ...column,
        id: column.id.toString(),
        boardId: column.boardId.toString(),
        cards: column.cards.map(card => ({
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
        }))
      }))
    };

    res.json({
      success: true,
      data: transformedBoard
    });
  } catch (error) {
    console.error('Error fetching board:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch board'
    });
  }
});

export default router;