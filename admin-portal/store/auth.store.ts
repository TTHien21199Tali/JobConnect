import { create } from 'zustand';
import { User } from '../types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

// Dùng sessionStorage — đóng tab/trình duyệt là mất phiên
function saveTokens(accessToken: string, refreshToken: string) {
  sessionStorage.setItem('access_token', accessToken);
  sessionStorage.setItem('refresh_token', refreshToken);
}

function clearTokens() {
  sessionStorage.removeItem('access_token');
  sessionStorage.removeItem('refresh_token');
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  setAuth: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => void;
  setUser: (user: User) => void;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitialized: false,

  setAuth: (user, accessToken, refreshToken) => {
    saveTokens(accessToken, refreshToken);
    set({ user, accessToken, isAuthenticated: true, isInitialized: true });
  },

  logout: () => {
    clearTokens();
    set({ user: null, accessToken: null, isAuthenticated: false, isInitialized: true });
  },

  setUser: (user) => set({ user }),

  initialize: async () => {
    const token = sessionStorage.getItem('access_token');

    if (!token) {
      set({ isInitialized: true, isAuthenticated: false });
      return;
    }

    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        const role = data.role || data.user_role;
        if (role === 'admin') {
          set({
            user: {
              id: data.id,
              email: data.email,
              role: 'admin',
              isActive: data.isActive ?? true,
              emailVerified: data.emailVerified ?? false,
            },
            accessToken: token,
            isAuthenticated: true,
          });
        } else {
          clearTokens();
          set({ user: null, accessToken: null, isAuthenticated: false });
        }
        return;
      }

      // Token hết hạn → thử refresh
      if (response.status === 401) {
        const refreshToken = sessionStorage.getItem('refresh_token');
        if (!refreshToken) {
          clearTokens();
          set({ user: null, accessToken: null, isAuthenticated: false });
          return;
        }

        const refreshRes = await fetch(`${API_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });

        if (!refreshRes.ok) {
          clearTokens();
          set({ user: null, accessToken: null, isAuthenticated: false });
          return;
        }

        const refreshData = await refreshRes.json();
        const newToken = refreshData.access_token || refreshData.accessToken;
        const newRefresh = refreshData.refresh_token || refreshData.refreshToken;
        saveTokens(newToken, newRefresh);

        const meRes = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${newToken}` },
        });

        if (meRes.ok) {
          const data = await meRes.json();
          const role = data.role || data.user_role;
          if (role === 'admin') {
            set({
              user: {
                id: data.id,
                email: data.email,
                role: 'admin',
                isActive: data.isActive ?? true,
                emailVerified: data.emailVerified ?? false,
              },
              accessToken: newToken,
              isAuthenticated: true,
            });
          } else {
            clearTokens();
            set({ user: null, accessToken: null, isAuthenticated: false });
          }
        } else {
          clearTokens();
          set({ user: null, accessToken: null, isAuthenticated: false });
        }
      }
    } catch {
      // Lỗi mạng — giữ nguyên state
    } finally {
      set({ isInitialized: true });
    }
  },
}));