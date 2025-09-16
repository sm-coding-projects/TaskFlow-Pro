import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  name: string;
  avatarColor: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  loading: boolean;
  error: string | null;

  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  setToken: (token: string, user: User) => void;
  clearError: () => void;
}

const API_URL = 'http://localhost:3001/api';

const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      loading: false,
      error: null,

      login: async (email, password) => {
        set({ loading: true, error: null });
        try {
          const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Login failed');
          }

          const { token, user } = await response.json();

          set({
            token,
            user,
            loading: false,
            error: null,
          });

          localStorage.setItem('token', token);
          return true;
        } catch (error) {
          set({
            loading: false,
            error: (error as Error).message,
            token: null,
            user: null,
          });
          localStorage.removeItem('token');
          return false;
        }
      },

      logout: () => {
        set({
          token: null,
          user: null,
          error: null,
        });
        localStorage.removeItem('token');
        localStorage.removeItem('auth-storage');
      },

      setToken: (token, user) => {
        set({ token, user });
        localStorage.setItem('token', token);
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);

export default useAuthStore;
export { useAuthStore };