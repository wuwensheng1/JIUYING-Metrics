import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi, LoginResponse, UserInfo } from '@/services/authApi';
import { User } from '@/types';

export type { User };

export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  login: (user: User, token: string, refreshToken?: string) => void;
  logout: () => void;
  updateToken: (token: string, refreshToken?: string) => void;
  updateUser: (user: Partial<User>) => void;
}

const mapUserInfoToUser = (info: UserInfo): User => ({
  id: String(info.id),
  username: info.username,
  name: info.name,
  email: info.email || undefined,
  avatar: info.avatar || undefined,
  department: info.department || undefined,
  role: info.roles?.includes('admin') ? 'admin' : info.roles?.includes('data_admin') ? 'data_admin' : info.roles?.includes('analyst') ? 'analyst' : 'business_user',
  permissions: info.permissions || [],
});

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,

      login: (user, token, refreshToken) => {
        set({
          user,
          token,
          refreshToken: refreshToken || null,
          isAuthenticated: true,
        });
      },

      logout: () => {
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
        });
        localStorage.removeItem('auth-storage');
        window.location.href = '/login';
      },

      updateToken: (token, refreshToken) => {
        set({
          token,
          refreshToken: refreshToken || get().refreshToken || null,
        });
      },

      updateUser: (userData) => {
        const currentUser = get().user;
        if (currentUser) {
          set({
            user: { ...currentUser, ...userData },
          });
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export const authService = {
  async login(username: string, password: string): Promise<{
    success: boolean;
    user?: User;
    token?: string;
    refreshToken?: string;
    message?: string;
  }> {
    try {
      const result: LoginResponse = await authApi.login({ username, password });
      const user = mapUserInfoToUser(result.userInfo);

      return {
        success: true,
        user,
        token: result.accessToken,
        refreshToken: result.refreshToken,
      };
    } catch (error: unknown) {
      return {
        success: false,
        message: (error instanceof Error ? error.message : undefined) || '登录失败，请检查用户名和密码',
      };
    }
  },

  async logout(): Promise<void> {
    const state = useAuthStore.getState();
    state.logout();
  },

  async refreshToken(token: string): Promise<{
    success: boolean;
    token?: string;
    refreshToken?: string;
    message?: string;
  }> {
    try {
      const result = await authApi.refreshToken(token);
      return {
        success: true,
        token: result.accessToken,
        refreshToken: result.refreshToken,
      };
    } catch (error: unknown) {
      return {
        success: false,
        message: (error instanceof Error ? error.message : undefined) || 'Token刷新失败',
      };
    }
  },

  async getCurrentUser(): Promise<User | null> {
    try {
      const info = await authApi.getMe();
      return mapUserInfoToUser(info);
    } catch (error) {
      console.error('[AuthService] getCurrentUser failed:', error);
      return null;
    }
  },
};

export const getRoleDisplayName = (role: string): string => {
  const roleMap: Record<string, string> = {
    admin: '管理员',
    data_admin: '数据管理员',
    analyst: '分析师',
    business_user: '业务用户',
  };
  return roleMap[role] || role;
};

export const usePermission = () => {
  const { user } = useAuthStore();

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    if (!user.permissions) return false;
    if (user.permissions.includes('*')) return true;
    return user.permissions.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    if (!user || !user.permissions) return false;
    return permissions.some(p => hasPermission(p));
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    if (!user || !user.permissions) return false;
    return permissions.every(p => hasPermission(p));
  };

  const hasRole = (role: 'admin' | 'data_admin' | 'analyst' | 'business_user'): boolean => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return user.role === role;
  };

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasRole,
  };
};

export const PermissionGuard: React.FC<{
  permission?: string;
  permissions?: string[];
  requireAll?: boolean;
  roles?: ('admin' | 'data_admin' | 'analyst' | 'business_user')[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}> = ({ permission, permissions, requireAll = false, roles, fallback = null, children }) => {
  const { hasPermission, hasAnyPermission, hasAllPermissions, hasRole } = usePermission();

  const hasAccess = (() => {
    if (permission && hasPermission(permission)) return true;
    if (permissions && requireAll && hasAllPermissions(permissions)) return true;
    if (permissions && !requireAll && hasAnyPermission(permissions)) return true;
    if (roles && roles.some(r => hasRole(r))) return true;
    return false;
  })();

  return hasAccess ? <>{children}</> : <>{fallback}</>;
};
