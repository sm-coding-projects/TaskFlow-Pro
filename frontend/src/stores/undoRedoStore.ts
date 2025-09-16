import { create } from 'zustand';
import { Card } from '../types';

export interface UndoRedoAction {
  id: string;
  type: 'create' | 'update' | 'delete' | 'move' | 'archive';
  description: string;
  timestamp: number;
  entityType: 'card' | 'column' | 'board';
  entityId: string;
  previousState?: any;
  newState?: any;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
}

interface UndoRedoState {
  undoStack: UndoRedoAction[];
  redoStack: UndoRedoAction[];
  maxStackSize: number;

  // Actions
  addAction: (action: UndoRedoAction) => void;
  undo: () => Promise<boolean>;
  redo: () => Promise<boolean>;
  clear: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  getLastAction: () => UndoRedoAction | null;
}

export const useUndoRedoStore = create<UndoRedoState>((set, get) => ({
  undoStack: [],
  redoStack: [],
  maxStackSize: 50,

  addAction: (action: UndoRedoAction) => {
    set((state) => {
      const newUndoStack = [...state.undoStack, action];

      // Limit stack size
      if (newUndoStack.length > state.maxStackSize) {
        newUndoStack.shift();
      }

      return {
        undoStack: newUndoStack,
        redoStack: [], // Clear redo stack when new action is added
      };
    });
  },

  undo: async () => {
    const state = get();
    const action = state.undoStack[state.undoStack.length - 1];

    if (!action) return false;

    try {
      await action.undo();

      set((state) => ({
        undoStack: state.undoStack.slice(0, -1),
        redoStack: [...state.redoStack, action],
      }));

      return true;
    } catch (error) {
      console.error('Failed to undo action:', error);
      return false;
    }
  },

  redo: async () => {
    const state = get();
    const action = state.redoStack[state.redoStack.length - 1];

    if (!action) return false;

    try {
      await action.redo();

      set((state) => ({
        undoStack: [...state.undoStack, action],
        redoStack: state.redoStack.slice(0, -1),
      }));

      return true;
    } catch (error) {
      console.error('Failed to redo action:', error);
      return false;
    }
  },

  clear: () => {
    set({
      undoStack: [],
      redoStack: [],
    });
  },

  canUndo: () => {
    return get().undoStack.length > 0;
  },

  canRedo: () => {
    return get().redoStack.length > 0;
  },

  getLastAction: () => {
    const state = get();
    return state.undoStack[state.undoStack.length - 1] || null;
  },
}));