import { create } from 'zustand';
import { Socket } from 'socket.io-client';

interface User {
  id: string;
  email: string;
  name: string;
  avatarColor: string;
}

interface Card {
  id: string;
  columnId: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigneeId: string | null;
  assignee?: User;
  position: number;
  createdAt: string;
  updatedAt: string;
}

interface Column {
  id: string;
  boardId: string;
  title: string;
  position: number;
  cards?: Card[];
}

interface Board {
  id: string;
  name: string;
  createdAt: string;
  columns?: Column[];
}

interface BoardState {
  board: Board | null;
  columns: Column[];
  cards: Card[];
  users: User[];
  searchQuery: string;
  loading: boolean;
  error: string | null;
  socket: Socket | null;

  setSocket: (socket: Socket) => void;
  setSearchQuery: (query: string) => void;
  fetchBoard: (boardId: string, token: string) => Promise<void>;
  createCard: (card: Partial<Card>) => Promise<void>;
  updateCard: (cardId: string, updates: Partial<Card>) => Promise<void>;
  deleteCard: (cardId: string) => Promise<void>;
  moveCard: (cardId: string, targetColumnId: string, targetPosition: number) => Promise<void>;

  handleCardCreated: (card: Card) => void;
  handleCardUpdated: (card: Card) => void;
  handleCardMoved: (data: { cardId: string; columnId: string; position: number }) => void;
  handleCardDeleted: (cardId: string) => void;
}

const API_URL = 'http://localhost:3001/api';

export const useBoardStore = create<BoardState>((set, get) => ({
  board: null,
  columns: [],
  cards: [],
  users: [],
  searchQuery: '',
  loading: false,
  error: null,
  socket: null,

  setSocket: (socket) => {
    const currentSocket = get().socket;

    // Remove old listeners if socket already exists
    if (currentSocket) {
      currentSocket.off('card:created');
      currentSocket.off('card:updated');
      currentSocket.off('card:moved');
      currentSocket.off('card:deleted');
    }

    set({ socket });

    // Add new listeners
    socket.on('card:created', get().handleCardCreated);
    socket.on('card:updated', get().handleCardUpdated);
    socket.on('card:moved', get().handleCardMoved);
    socket.on('card:deleted', get().handleCardDeleted);
  },

  setSearchQuery: (query) => set({ searchQuery: query }),

  fetchBoard: async (boardId, token) => {
    set({ loading: true, error: null });
    try {
      const boardResponse = await fetch(`${API_URL}/board`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!boardResponse.ok) throw new Error('Failed to fetch board');
      const response = await boardResponse.json();
      const boardData = response.data;

      // Extract cards from nested columns
      const allCards: Card[] = [];
      const columns = boardData.columns || [];

      columns.forEach((column: Column) => {
        if (column.cards) {
          allCards.push(...column.cards);
        }
      });

      // Fetch users for assignment
      const usersResponse = await fetch(`${API_URL}/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const usersData = await usersResponse.json();
      const users = usersData.data || [];

      set({
        board: boardData,
        columns: columns,
        cards: allCards,
        users: users,
        loading: false
      });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  createCard: async (cardData) => {
    const { socket } = get();
    const token = localStorage.getItem('token');

    const tempId = `temp-${Date.now()}`;
    const newCard: Card = {
      id: tempId,
      columnId: cardData.columnId!,
      title: cardData.title || '',
      description: cardData.description || '',
      priority: cardData.priority || 'medium',
      assigneeId: cardData.assigneeId || null,
      position: cardData.position || 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    set((state) => ({
      cards: [...state.cards, newCard],
    }));

    try {
      const response = await fetch(`${API_URL}/cards`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(cardData),
      });

      if (!response.ok) throw new Error('Failed to create card');
      const responseData = await response.json();
      const createdCard = responseData.data;

      set((state) => ({
        cards: state.cards.map(card =>
          card.id === tempId ? createdCard : card
        ),
      }));
    } catch (error) {
      set((state) => ({
        cards: state.cards.filter(card => card.id !== tempId),
        error: (error as Error).message,
      }));
    }
  },

  updateCard: async (cardId, updates) => {
    const { socket, cards } = get();
    const token = localStorage.getItem('token');

    const originalCard = cards.find(c => c.id === cardId);
    if (!originalCard) return;

    set((state) => ({
      cards: state.cards.map(card =>
        card.id === cardId ? { ...card, ...updates } : card
      ),
    }));

    try {
      const response = await fetch(`${API_URL}/cards/${cardId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) throw new Error('Failed to update card');
      const responseData = await response.json();
      const updatedCard = responseData.data;

      set((state) => ({
        cards: state.cards.map(card =>
          card.id === cardId ? updatedCard : card
        ),
      }));
    } catch (error) {
      set((state) => ({
        cards: state.cards.map(card =>
          card.id === cardId ? originalCard : card
        ),
        error: (error as Error).message,
      }));
    }
  },

  deleteCard: async (cardId) => {
    const { socket, cards } = get();
    const token = localStorage.getItem('token');

    const originalCards = cards;

    set((state) => ({
      cards: state.cards.filter(card => card.id !== cardId),
    }));

    try {
      const response = await fetch(`${API_URL}/cards/${cardId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to delete card');
    } catch (error) {
      set({ cards: originalCards, error: (error as Error).message });
    }
  },

  moveCard: async (cardId, targetColumnId, targetPosition) => {
    const { socket, cards } = get();
    const token = localStorage.getItem('token');

    const originalCards = [...cards];
    const card = cards.find(c => c.id === cardId);
    if (!card) return;

    const sourceColumnCards = cards
      .filter(c => c.columnId === card.columnId && c.id !== cardId)
      .sort((a, b) => a.position - b.position);

    const targetColumnCards = card.columnId === targetColumnId
      ? sourceColumnCards
      : cards
          .filter(c => c.columnId === targetColumnId)
          .sort((a, b) => a.position - b.position);

    sourceColumnCards.forEach((c, index) => {
      c.position = index;
    });

    targetColumnCards.splice(targetPosition, 0, card);
    targetColumnCards.forEach((c, index) => {
      c.position = index;
      if (c.id === cardId) {
        c.columnId = targetColumnId;
      }
    });

    set({ cards: [...cards] });

    try {
      const response = await fetch(`${API_URL}/cards/${cardId}/move`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ columnId: targetColumnId, position: targetPosition }),
      });

      if (!response.ok) throw new Error('Failed to move card');
      const responseData = await response.json();
      const movedCard = responseData.data;
    } catch (error) {
      set({ cards: originalCards, error: (error as Error).message });
    }
  },

  handleCardCreated: (card) => {
    set((state) => {
      const exists = state.cards.some(c => c.id === card.id);
      if (!exists) {
        return { cards: [...state.cards, card] };
      }
      return state;
    });
  },

  handleCardUpdated: (card) => {
    set((state) => ({
      cards: state.cards.map(c => c.id === card.id ? card : c),
    }));
  },

  handleCardMoved: ({ cardId, columnId, position }) => {
    set((state) => {
      const cards = [...state.cards];
      const card = cards.find(c => c.id === cardId);
      if (!card) return state;

      card.columnId = columnId;
      card.position = position;

      return { cards };
    });
  },

  handleCardDeleted: (cardId) => {
    set((state) => ({
      cards: state.cards.filter(c => c.id !== cardId),
    }));
  },
}));