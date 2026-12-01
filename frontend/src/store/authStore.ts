import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '../lib/api';

interface User {
  id: string;
  username: string;
  email: string;
  displayName?: string;
  isAdmin: boolean;
  profile?: {
    bio?: string;
    interests?: string[];
    avatarUrl?: string;
  };
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  login: (username: string, password: string) => Promise<void>;
  register: (data: { username: string; email: string; password: string; displayName?: string }) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  updateProfile: (data: { bio?: string; interests?: string[]; avatarUrl?: string }) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,

      setUser: (user) => set({ user, isAuthenticated: !!user, isLoading: false }),
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),

      login: async (username, password) => {
        set({ isLoading: true, error: null });
        try {
          const { user, accessToken } = await api.login(username, password);
          api.setToken(accessToken);
          set({ user, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
          const message = error.response?.data?.error || 'Login failed';
          set({ error: message, isLoading: false, isAuthenticated: false, user: null });
          throw error;
        }
      },

      register: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const { user, accessToken } = await api.register(data);
          api.setToken(accessToken);
          set({ user, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
          const message = error.response?.data?.error || 'Registration failed';
          set({ error: message, isLoading: false, isAuthenticated: false, user: null });
          throw error;
        }
      },

      logout: async () => {
        set({ isLoading: true });
        try {
          await api.logout();
        } catch {
          // Ignore logout errors
        } finally {
          api.clearToken();
          set({ user: null, isAuthenticated: false, isLoading: false });
        }
      },

      checkAuth: async () => {
        set({ isLoading: true });
        try {
          const { user } = await api.getMe();
          set({ user, isAuthenticated: true, isLoading: false });
        } catch {
          api.clearToken();
          set({ user: null, isAuthenticated: false, isLoading: false });
        }
      },

      updateProfile: async (data: { bio?: string; interests?: string[]; avatarUrl?: string }) => {
        const { user } = get();
        if (!user) return;
        try {
          const { profile } = await api.updateProfile(data);
          set({ user: { ...user, profile } });
        } catch (error: any) {
          throw error;
        }
      },
    }),
       {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setLoading(false);
      },
    }
  )
);