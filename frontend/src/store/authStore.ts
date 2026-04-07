import { create } from 'zustand';
import { User } from '../types';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  checkAuth: () => Promise<void>;
  logout: () => Promise<void>;
  processSession: (sessionId: string) => Promise<User | null>;
  updateLanguage: (language: string) => Promise<void>;
  togglePremium: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  
  checkAuth: async () => {
    // CRITICAL: If returning from OAuth callback, skip the /me check.
    // AuthCallback will exchange the session_id and establish the session first.
    if (typeof window !== 'undefined' && window.location?.hash?.includes('session_id=')) {
      set({ isLoading: false });
      return;
    }
    
    try {
      set({ isLoading: true, error: null });
      
      const response = await fetch(`${BACKEND_URL}/api/auth/me`, {
        credentials: 'include',
      });
      
      if (response.ok) {
        const user = await response.json();
        set({ user, isAuthenticated: true, isLoading: false });
      } else {
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    } catch (error) {
      console.error('Auth check error:', error);
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },
  
  processSession: async (sessionId: string) => {
    try {
      set({ isLoading: true, error: null });
      
      const response = await fetch(`${BACKEND_URL}/api/auth/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ session_id: sessionId }),
      });
      
      if (response.ok) {
        const data = await response.json();
        set({ user: data.user, isAuthenticated: true, isLoading: false });
        return data.user;
      } else {
        const error = await response.json();
        set({ error: error.detail || 'Authentication failed', isLoading: false });
        return null;
      }
    } catch (error) {
      console.error('Session processing error:', error);
      set({ error: 'Authentication failed', isLoading: false });
      return null;
    }
  },
  
  logout: async () => {
    try {
      await fetch(`${BACKEND_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      set({ user: null, isAuthenticated: false });
    }
  },
  
  updateLanguage: async (language: string) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/user/language?language=${language}`, {
        method: 'PUT',
        credentials: 'include',
      });
      
      if (response.ok) {
        const { user } = get();
        if (user) {
          set({ user: { ...user, language } });
        }
      }
    } catch (error) {
      console.error('Language update error:', error);
    }
  },
  
  togglePremium: async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/user/premium`, {
        method: 'PUT',
        credentials: 'include',
      });
      
      if (response.ok) {
        const data = await response.json();
        const { user } = get();
        if (user) {
          set({ user: { ...user, is_premium: data.is_premium } });
        }
      }
    } catch (error) {
      console.error('Premium toggle error:', error);
    }
  },
}));
