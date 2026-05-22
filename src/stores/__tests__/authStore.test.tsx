import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAuthStore, authService, getRoleDisplayName, usePermission, PermissionGuard } from '../authStore';
import { authApi } from '@/services/authApi';
import React from 'react';
import { render, screen } from '@testing-library/react';

vi.mock('@/services/authApi', () => ({
  authApi: {
    login: vi.fn(() => Promise.resolve({
      accessToken: 'test-token',
      refreshToken: 'test-refresh',
      userInfo: {
        id: 1,
        username: 'testuser',
        name: 'Test User',
        role: 'admin',
        permissions: ['*'],
      },
    })),
    refreshToken: vi.fn(() => Promise.resolve({
      accessToken: 'new-token',
      refreshToken: 'new-refresh',
    })),
    getMe: vi.fn(() => Promise.resolve({
      id: 1,
      username: 'testuser',
      name: 'Test User',
      role: 'admin',
      permissions: ['*'],
    })),
  },
}));

describe('authStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  });

  it('login action sets user, token, and isAuthenticated', () => {
    const user = {
      id: '1',
      username: 'testuser',
      name: 'Test User',
      role: 'admin' as const,
      permissions: ['*'],
    };

    useAuthStore.getState().login(user, 'test-token', 'test-refresh-token');

    const state = useAuthStore.getState();
    expect(state.user).toEqual(user);
    expect(state.token).toBe('test-token');
    expect(state.refreshToken).toBe('test-refresh-token');
    expect(state.isAuthenticated).toBe(true);
  });

  it('logout action clears user, token, and isAuthenticated', () => {
    const user = {
      id: '1',
      username: 'testuser',
      name: 'Test User',
      role: 'admin' as const,
      permissions: ['*'],
    };

    useAuthStore.getState().login(user, 'test-token', 'test-refresh-token');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);

    delete (window as any).location;
    (window as any).location = { href: '' };

    useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it('token persistence via zustand persist', () => {
    const user = {
      id: '1',
      username: 'testuser',
      name: 'Test User',
      role: 'data_admin' as const,
      permissions: ['metric:view'],
    };

    useAuthStore.getState().login(user, 'persisted-token', 'persisted-refresh');

    const stored = localStorage.getItem('auth-storage');
    expect(stored).not.toBeNull();

    const parsed = JSON.parse(stored!);
    expect(parsed.state.token).toBe('persisted-token');
    expect(parsed.state.refreshToken).toBe('persisted-refresh');
    expect(parsed.state.isAuthenticated).toBe(true);
  });

  it('updateToken action updates token and refreshToken', () => {
    const user = {
      id: '1',
      username: 'testuser',
      name: 'Test User',
      role: 'analyst' as const,
      permissions: [],
    };

    useAuthStore.getState().login(user, 'old-token', 'old-refresh');
    useAuthStore.getState().updateToken('new-token', 'new-refresh');

    const state = useAuthStore.getState();
    expect(state.token).toBe('new-token');
    expect(state.refreshToken).toBe('new-refresh');
  });

  it('updateUser action merges partial user data', () => {
    const user = {
      id: '1',
      username: 'testuser',
      name: 'Test User',
      role: 'business_user' as const,
      permissions: [],
    };

    useAuthStore.getState().login(user, 'token');
    useAuthStore.getState().updateUser({ name: 'Updated Name' });

    const state = useAuthStore.getState();
    expect(state.user?.name).toBe('Updated Name');
    expect(state.user?.username).toBe('testuser');
  });

  it('updateUser does nothing when no user is set', () => {
    useAuthStore.getState().updateUser({ name: 'Updated' });
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('updateToken without refreshToken keeps existing refreshToken', () => {
    const user = { id: '1', username: 'testuser', name: 'Test', role: 'admin' as const, permissions: ['*'] };
    useAuthStore.getState().login(user, 'old-token', 'old-refresh');
    useAuthStore.getState().updateToken('new-token');
    expect(useAuthStore.getState().token).toBe('new-token');
    expect(useAuthStore.getState().refreshToken).toBe('old-refresh');
  });

  it('login without refreshToken sets refreshToken to null', () => {
    const user = { id: '1', username: 'testuser', name: 'Test', role: 'admin' as const, permissions: ['*'] };
    useAuthStore.getState().login(user, 'token');
    expect(useAuthStore.getState().refreshToken).toBeNull();
  });
});

describe('authService', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
    });
    vi.clearAllMocks();
  });

  it('login succeeds with valid credentials', async () => {
    const result = await authService.login('testuser', 'password');
    expect(result.success).toBe(true);
    expect(result.token).toBe('test-token');
    expect(result.refreshToken).toBe('test-refresh');
    expect(result.user).toBeDefined();
    expect(result.user?.username).toBe('testuser');
  });

  it('login fails with error message', async () => {
    (authApi.login as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Invalid credentials'));
    const result = await authService.login('wrong', 'wrong');
    expect(result.success).toBe(false);
    expect(result.message).toBe('Invalid credentials');
  });

  it('login fails with default message for non-Error', async () => {
    (authApi.login as ReturnType<typeof vi.fn>).mockRejectedValueOnce('string error');
    const result = await authService.login('wrong', 'wrong');
    expect(result.success).toBe(false);
    expect(result.message).toBe('登录失败，请检查用户名和密码');
  });

  it('logout clears auth state', async () => {
    const user = { id: '1', username: 'testuser', name: 'Test', role: 'admin' as const, permissions: ['*'] };
    useAuthStore.getState().login(user, 'token', 'refresh');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);

    delete (window as any).location;
    (window as any).location = { href: '' };

    await authService.logout();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('refreshToken succeeds', async () => {
    const result = await authService.refreshToken('old-refresh');
    expect(result.success).toBe(true);
    expect(result.token).toBe('new-token');
    expect(result.refreshToken).toBe('new-refresh');
  });

  it('refreshToken fails with error', async () => {
    (authApi.refreshToken as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Expired'));
    const result = await authService.refreshToken('expired');
    expect(result.success).toBe(false);
    expect(result.message).toBe('Expired');
  });

  it('refreshToken fails with default message', async () => {
    (authApi.refreshToken as ReturnType<typeof vi.fn>).mockRejectedValueOnce('string');
    const result = await authService.refreshToken('expired');
    expect(result.success).toBe(false);
    expect(result.message).toBe('Token刷新失败');
  });

  it('getCurrentUser returns user', async () => {
    const user = await authService.getCurrentUser();
    expect(user).not.toBeNull();
    expect(user?.username).toBe('testuser');
  });

  it('getCurrentUser returns null on error', async () => {
    (authApi.getMe as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
    const user = await authService.getCurrentUser();
    expect(user).toBeNull();
  });
});

describe('getRoleDisplayName', () => {
  it('returns Chinese display name for admin', () => {
    expect(getRoleDisplayName('admin')).toBe('管理员');
  });

  it('returns Chinese display name for data_admin', () => {
    expect(getRoleDisplayName('data_admin')).toBe('数据管理员');
  });

  it('returns Chinese display name for analyst', () => {
    expect(getRoleDisplayName('analyst')).toBe('分析师');
  });

  it('returns Chinese display name for business_user', () => {
    expect(getRoleDisplayName('business_user')).toBe('业务用户');
  });

  it('returns original role for unknown role', () => {
    expect(getRoleDisplayName('unknown')).toBe('unknown');
  });
});

describe('usePermission', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  });

  it('hasPermission returns false when no user', () => {
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission('metric:view')).toBe(false);
  });

  it('hasPermission returns true for wildcard permission', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'admin', name: 'Admin', role: 'admin', permissions: ['*'] },
      'token'
    );
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission('any:permission')).toBe(true);
  });

  it('hasPermission returns true for specific permission', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'analyst', permissions: ['metric:view', 'metric:edit'] },
      'token'
    );
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission('metric:view')).toBe(true);
    expect(result.current.hasPermission('metric:delete')).toBe(false);
  });

  it('hasPermission returns false when user has no permissions', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'business_user', permissions: [] },
      'token'
    );
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission('metric:view')).toBe(false);
  });

  it('hasAnyPermission returns true if any permission matches', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'analyst', permissions: ['metric:view'] },
      'token'
    );
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasAnyPermission(['metric:delete', 'metric:view'])).toBe(true);
    expect(result.current.hasAnyPermission(['metric:delete', 'metric:edit'])).toBe(false);
  });

  it('hasAllPermissions returns true if all permissions match', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'analyst', permissions: ['metric:view', 'metric:edit'] },
      'token'
    );
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasAllPermissions(['metric:view', 'metric:edit'])).toBe(true);
    expect(result.current.hasAllPermissions(['metric:view', 'metric:delete'])).toBe(false);
  });

  it('hasRole returns true for admin with any role check', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'admin', name: 'Admin', role: 'admin', permissions: ['*'] },
      'token'
    );
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasRole('analyst')).toBe(true);
    expect(result.current.hasRole('admin')).toBe(true);
  });

  it('hasRole returns true for matching role', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'analyst', permissions: [] },
      'token'
    );
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasRole('analyst')).toBe(true);
    expect(result.current.hasRole('admin')).toBe(false);
  });

  it('hasRole returns false when no user', () => {
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasRole('admin')).toBe(false);
  });
});

describe('PermissionGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  });

  it('renders children when permission is satisfied', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'admin', name: 'Admin', role: 'admin', permissions: ['*'] },
      'token'
    );
    render(<PermissionGuard permission="metric:view"><div>Protected Content</div></PermissionGuard>);
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('renders fallback when permission is not satisfied', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'business_user', permissions: [] },
      'token'
    );
    render(
      <PermissionGuard permission="metric:view" fallback={<div>No Access</div>}>
        <div>Protected Content</div>
      </PermissionGuard>
    );
    expect(screen.getByText('No Access')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).toBeNull();
  });

  it('renders children when any permission matches', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'analyst', permissions: ['metric:view'] },
      'token'
    );
    render(
      <PermissionGuard permissions={['metric:edit', 'metric:view']}>
        <div>Protected Content</div>
      </PermissionGuard>
    );
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('renders children when all permissions match with requireAll', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'analyst', permissions: ['metric:view', 'metric:edit'] },
      'token'
    );
    render(
      <PermissionGuard permissions={['metric:view', 'metric:edit']} requireAll>
        <div>Protected Content</div>
      </PermissionGuard>
    );
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('renders fallback when not all permissions match with requireAll', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'analyst', permissions: ['metric:view'] },
      'token'
    );
    render(
      <PermissionGuard permissions={['metric:view', 'metric:edit']} requireAll fallback={<div>No Access</div>}>
        <div>Protected Content</div>
      </PermissionGuard>
    );
    expect(screen.getByText('No Access')).toBeInTheDocument();
  });

  it('renders children when role matches', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'admin', name: 'Admin', role: 'admin', permissions: ['*'] },
      'token'
    );
    render(
      <PermissionGuard roles={['admin', 'data_admin']}>
        <div>Protected Content</div>
      </PermissionGuard>
    );
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('renders fallback when no conditions match', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'business_user', permissions: [] },
      'token'
    );
    render(
      <PermissionGuard roles={['admin']} fallback={<div>No Access</div>}>
        <div>Protected Content</div>
      </PermissionGuard>
    );
    expect(screen.getByText('No Access')).toBeInTheDocument();
  });

  it('renders nothing when no access and no fallback', () => {
    useAuthStore.getState().login(
      { id: '1', username: 'user', name: 'User', role: 'business_user', permissions: [] },
      'token'
    );
    const { container } = render(
      <PermissionGuard roles={['admin']}>
        <div>Protected Content</div>
      </PermissionGuard>
    );
    expect(container.innerHTML).toBe('');
  });
});
