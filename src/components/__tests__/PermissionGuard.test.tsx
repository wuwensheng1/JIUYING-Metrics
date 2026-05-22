import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PermissionGuard, useAuthStore } from '../../stores/authStore';

describe('PermissionGuard', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  });

  it('renders children when user has the required permission', () => {
    useAuthStore.setState({
      user: { id: '1', username: 'test', role: 'analyst', permissions: ['metric:view'] },
      token: 'test-token',
      isAuthenticated: true,
    });

    render(
      <PermissionGuard permission="metric:view">
        <div data-testid="protected-content">Protected Content</div>
      </PermissionGuard>
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  it('renders fallback when user lacks the required permission', () => {
    useAuthStore.setState({
      user: { id: '1', username: 'test', role: 'analyst', permissions: ['metric:view'] },
      token: 'test-token',
      isAuthenticated: true,
    });

    render(
      <PermissionGuard permission="user:manage" fallback={<div data-testid="no-access">No Access</div>}>
        <div data-testid="protected-content">Protected Content</div>
      </PermissionGuard>
    );

    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('no-access')).toBeInTheDocument();
  });

  it('renders nothing by default when user lacks permission and no fallback', () => {
    useAuthStore.setState({
      user: { id: '1', username: 'test', role: 'analyst', permissions: [] },
      token: 'test-token',
      isAuthenticated: true,
    });

    const { container } = render(
      <PermissionGuard permission="user:manage">
        <div data-testid="protected-content">Protected Content</div>
      </PermissionGuard>
    );

    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(container.innerHTML).toBe('');
  });

  it('admin wildcard permission passes any permission check', () => {
    useAuthStore.setState({
      user: { id: '1', username: 'admin', role: 'admin', permissions: ['*'] },
      token: 'test-token',
      isAuthenticated: true,
    });

    render(
      <PermissionGuard permission="system:config">
        <div data-testid="admin-content">Admin Content</div>
      </PermissionGuard>
    );

    expect(screen.getByTestId('admin-content')).toBeInTheDocument();
  });

  it('renders children when user has any of the required permissions', () => {
    useAuthStore.setState({
      user: { id: '1', username: 'test', role: 'analyst', permissions: ['metric:view'] },
      token: 'test-token',
      isAuthenticated: true,
    });

    render(
      <PermissionGuard permissions={['metric:view', 'metric:delete']}>
        <div data-testid="protected-content">Protected Content</div>
      </PermissionGuard>
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  it('renders children when user has all required permissions', () => {
    useAuthStore.setState({
      user: { id: '1', username: 'test', role: 'analyst', permissions: ['metric:view', 'metric:export'] },
      token: 'test-token',
      isAuthenticated: true,
    });

    render(
      <PermissionGuard permissions={['metric:view', 'metric:export']} requireAll={true}>
        <div data-testid="protected-content">Protected Content</div>
      </PermissionGuard>
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  it('renders fallback when user lacks some permissions with requireAll=true', () => {
    useAuthStore.setState({
      user: { id: '1', username: 'test', role: 'analyst', permissions: ['metric:view'] },
      token: 'test-token',
      isAuthenticated: true,
    });

    render(
      <PermissionGuard permissions={['metric:view', 'metric:delete']} requireAll={true} fallback={<div data-testid="no-access">No Access</div>}>
        <div data-testid="protected-content">Protected Content</div>
      </PermissionGuard>
    );

    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('no-access')).toBeInTheDocument();
  });

  it('renders children when user has the required role', () => {
    useAuthStore.setState({
      user: { id: '1', username: 'test', role: 'data_admin', permissions: [] },
      token: 'test-token',
      isAuthenticated: true,
    });

    render(
      <PermissionGuard roles={['data_admin', 'admin']}>
        <div data-testid="role-content">Role Content</div>
      </PermissionGuard>
    );

    expect(screen.getByTestId('role-content')).toBeInTheDocument();
  });

  it('admin role passes role-based check for any role', () => {
    useAuthStore.setState({
      user: { id: '1', username: 'admin', role: 'admin', permissions: ['*'] },
      token: 'test-token',
      isAuthenticated: true,
    });

    render(
      <PermissionGuard roles={['analyst']}>
        <div data-testid="admin-role-content">Admin Role Content</div>
      </PermissionGuard>
    );

    expect(screen.getByTestId('admin-role-content')).toBeInTheDocument();
  });

  it('renders nothing when user is null', () => {
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
    });

    const { container } = render(
      <PermissionGuard permission="metric:view">
        <div data-testid="protected-content">Protected Content</div>
      </PermissionGuard>
    );

    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(container.innerHTML).toBe('');
  });
});
