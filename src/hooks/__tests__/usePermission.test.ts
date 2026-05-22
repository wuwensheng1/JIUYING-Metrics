import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePermission } from '../../hooks/usePermission';
import { useAuthStore } from '../../stores/authStore';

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

  it('hasPermission returns true when user has wildcard permission', () => {
    useAuthStore.setState({
      user: {
        id: '1',
        username: 'admin',
        name: 'Admin',
        role: 'admin',
        permissions: ['*'],
      },
      token: 'token',
      refreshToken: null,
      isAuthenticated: true,
    });

    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission('any:permission')).toBe(true);
    expect(result.current.hasPermission('system:config')).toBe(true);
  });

  it('hasPermission returns true for specific permission', () => {
    useAuthStore.setState({
      user: {
        id: '2',
        username: 'analyst',
        name: 'Analyst',
        role: 'analyst',
        permissions: ['metric:view', 'metric:export'],
      },
      token: 'token',
      refreshToken: null,
      isAuthenticated: true,
    });

    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission('metric:view')).toBe(true);
    expect(result.current.hasPermission('metric:export')).toBe(true);
    expect(result.current.hasPermission('metric:delete')).toBe(false);
  });

  it('hasAnyPermission returns true if any permission matches', () => {
    useAuthStore.setState({
      user: {
        id: '3',
        username: 'user1',
        name: 'User',
        role: 'business_user',
        permissions: ['metric:view'],
      },
      token: 'token',
      refreshToken: null,
      isAuthenticated: true,
    });

    const { result } = renderHook(() => usePermission());
    expect(result.current.hasAnyPermission(['metric:view', 'metric:delete'])).toBe(true);
    expect(result.current.hasAnyPermission(['metric:delete', 'user:manage'])).toBe(false);
  });

  it('hasAllPermissions returns true only if all permissions match', () => {
    useAuthStore.setState({
      user: {
        id: '4',
        username: 'user2',
        name: 'User2',
        role: 'data_admin',
        permissions: ['metric:view', 'metric:export'],
      },
      token: 'token',
      refreshToken: null,
      isAuthenticated: true,
    });

    const { result } = renderHook(() => usePermission());
    expect(result.current.hasAllPermissions(['metric:view', 'metric:export'])).toBe(true);
    expect(result.current.hasAllPermissions(['metric:view', 'metric:delete'])).toBe(false);
  });

  it('hasRole returns true for admin regardless of requested role', () => {
    useAuthStore.setState({
      user: {
        id: '5',
        username: 'admin',
        name: 'Admin',
        role: 'admin',
        permissions: ['*'],
      },
      token: 'token',
      refreshToken: null,
      isAuthenticated: true,
    });

    const { result } = renderHook(() => usePermission());
    expect(result.current.hasRole('admin')).toBe(true);
    expect(result.current.hasRole('data_admin')).toBe(true);
    expect(result.current.hasRole('analyst')).toBe(true);
  });

  it('isAdmin returns true only for admin role', () => {
    useAuthStore.setState({
      user: {
        id: '5',
        username: 'admin',
        name: 'Admin',
        role: 'admin',
        permissions: ['*'],
      },
      token: 'token',
      refreshToken: null,
      isAuthenticated: true,
    });

    const { result } = renderHook(() => usePermission());
    expect(result.current.isAdmin()).toBe(true);

    useAuthStore.setState({
      user: {
        id: '6',
        username: 'analyst',
        name: 'Analyst',
        role: 'analyst',
        permissions: [],
      },
    });

    const { result: result2 } = renderHook(() => usePermission());
    expect(result2.current.isAdmin()).toBe(false);
  });

  it('canWrite, canDelete, canApprove return true for admin', () => {
    useAuthStore.setState({
      user: {
        id: '5',
        username: 'admin',
        name: 'Admin',
        role: 'admin',
        permissions: ['*'],
      },
      token: 'token',
      refreshToken: null,
      isAuthenticated: true,
    });

    const { result } = renderHook(() => usePermission());
    expect(result.current.canWrite()).toBe(true);
    expect(result.current.canDelete()).toBe(true);
    expect(result.current.canApprove()).toBe(true);
    expect(result.current.canManageUsers()).toBe(true);
    expect(result.current.canExport()).toBe(true);
  });
});
