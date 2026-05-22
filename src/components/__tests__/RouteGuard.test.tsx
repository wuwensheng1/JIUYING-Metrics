import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  ProtectedRoute,
  AdminRoute,
  GuestRoute,
  PermissionButton,
  AuthGuard,
  RoleRoute,
  PermissionRoute,
} from '../RouteGuard';

let mockIsAuthenticated = false;
let mockUser: any = null;

vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: mockUser,
    token: mockIsAuthenticated ? 'test-token' : null,
    isAuthenticated: mockIsAuthenticated,
    login: vi.fn(),
    logout: vi.fn(),
    updateToken: vi.fn(),
    updateUser: vi.fn(),
  })),
  usePermission: vi.fn(() => {
    const perms = mockUser?.permissions || [];
    const role = mockUser?.role;
    return {
      hasPermission: (p: string) => perms.includes('*') || perms.includes(p),
      hasAnyPermission: (ps: string[]) => ps.some(p => perms.includes('*') || perms.includes(p)),
      hasAllPermissions: (ps: string[]) => ps.every(p => perms.includes('*') || perms.includes(p)),
      hasRole: (r: string) => role === 'admin' || role === r,
      isAdmin: role === 'admin',
    };
  }),
  PermissionGuard: ({ children, fallback }: any) => children,
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    Navigate: ({ to }: { to: string }) => <div data-testid="navigate" data-to={to}>Navigate to {to}</div>,
    useLocation: () => ({ pathname: '/test' }),
  };
});

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));

const renderWithRouter = (ui: React.ReactNode) => {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
};

describe('RouteGuard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsAuthenticated = false;
    mockUser = null;
  });

  describe('ProtectedRoute', () => {
    it('renders children when authenticated', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'admin', role: 'admin', permissions: ['*'] };
      renderWithRouter(
        <ProtectedRoute>
          <div data-testid="child">Protected Content</div>
        </ProtectedRoute>
      );
      expect(screen.getByTestId('child')).toBeInTheDocument();
    });

    it('redirects to /login when not authenticated', () => {
      mockIsAuthenticated = false;
      mockUser = null;
      renderWithRouter(
        <ProtectedRoute>
          <div data-testid="child">Protected Content</div>
        </ProtectedRoute>
      );
      expect(screen.queryByTestId('child')).not.toBeInTheDocument();
      expect(screen.getByTestId('navigate')).toBeInTheDocument();
    });

    it('renders children when required role is satisfied', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'admin', role: 'admin', permissions: ['*'] };
      renderWithRouter(
        <ProtectedRoute requiredRoles={['admin']}>
          <div data-testid="role-child">Role Protected</div>
        </ProtectedRoute>
      );
      expect(screen.getByTestId('role-child')).toBeInTheDocument();
    });

    it('shows error fallback when required role is not satisfied', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'analyst', role: 'analyst', permissions: [] };
      renderWithRouter(
        <ProtectedRoute requiredRoles={['admin']}>
          <div data-testid="role-child">Role Protected</div>
        </ProtectedRoute>
      );
      expect(screen.queryByTestId('role-child')).not.toBeInTheDocument();
    });

    it('renders children when required permission is satisfied', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'test', role: 'analyst', permissions: ['metric:view'] };
      renderWithRouter(
        <ProtectedRoute requiredPermissions={['metric:view']}>
          <div data-testid="perm-child">Perm Protected</div>
        </ProtectedRoute>
      );
      expect(screen.getByTestId('perm-child')).toBeInTheDocument();
    });

    it('shows error fallback when required permission is not satisfied', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'test', role: 'analyst', permissions: [] };
      renderWithRouter(
        <ProtectedRoute requiredPermissions={['metric:view']}>
          <div data-testid="perm-child">Perm Protected</div>
        </ProtectedRoute>
      );
      expect(screen.queryByTestId('perm-child')).not.toBeInTheDocument();
    });
  });

  describe('AdminRoute', () => {
    it('renders children when user has admin role', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'admin', role: 'admin', permissions: ['*'] };
      renderWithRouter(
        <AdminRoute>
          <div data-testid="admin-content">Admin Content</div>
        </AdminRoute>
      );
      expect(screen.getByTestId('admin-content')).toBeInTheDocument();
    });

    it('shows error fallback when user is not admin', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'analyst', role: 'analyst', permissions: [] };
      renderWithRouter(
        <AdminRoute>
          <div data-testid="admin-content">Admin Content</div>
        </AdminRoute>
      );
      expect(screen.queryByTestId('admin-content')).not.toBeInTheDocument();
    });
  });

  describe('GuestRoute', () => {
    it('renders children when not authenticated', () => {
      mockIsAuthenticated = false;
      mockUser = null;
      renderWithRouter(
        <GuestRoute>
          <div data-testid="guest-content">Guest Content</div>
        </GuestRoute>
      );
      expect(screen.getByTestId('guest-content')).toBeInTheDocument();
    });

    it('redirects to home when already authenticated', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'admin', role: 'admin', permissions: ['*'] };
      renderWithRouter(
        <GuestRoute>
          <div data-testid="guest-content">Guest Content</div>
        </GuestRoute>
      );
      expect(screen.queryByTestId('guest-content')).not.toBeInTheDocument();
      expect(screen.getByTestId('navigate')).toBeInTheDocument();
    });
  });

  describe('PermissionButton', () => {
    it('renders children when user has permission', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'test', role: 'analyst', permissions: ['metric:create'] };
      renderWithRouter(
        <PermissionButton permission="metric:create">
          <button data-testid="action-btn">Create</button>
        </PermissionButton>
      );
      expect(screen.getByTestId('action-btn')).toBeInTheDocument();
    });

    it('renders fallback when user lacks permission', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'test', role: 'analyst', permissions: [] };
      renderWithRouter(
        <PermissionButton permission="metric:create" fallback={<span data-testid="no-perm">No Permission</span>}>
          <button data-testid="action-btn">Create</button>
        </PermissionButton>
      );
      expect(screen.queryByTestId('action-btn')).not.toBeInTheDocument();
      expect(screen.getByTestId('no-perm')).toBeInTheDocument();
    });
  });

  describe('AuthGuard', () => {
    it('renders children when user has single permission', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'test', role: 'analyst', permissions: ['metric:view'] };
      renderWithRouter(
        <AuthGuard permission="metric:view">
          <div data-testid="guard-child">Guarded</div>
        </AuthGuard>
      );
      expect(screen.getByTestId('guard-child')).toBeInTheDocument();
    });

    it('renders nothing when user lacks single permission', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'test', role: 'analyst', permissions: [] };
      renderWithRouter(
        <AuthGuard permission="metric:view">
          <div data-testid="guard-child">Guarded</div>
        </AuthGuard>
      );
      expect(screen.queryByTestId('guard-child')).not.toBeInTheDocument();
    });

    it('renders children when user has any permission (requireAll=false)', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'test', role: 'analyst', permissions: ['metric:view'] };
      renderWithRouter(
        <AuthGuard permissions={['metric:view', 'metric:delete']}>
          <div data-testid="guard-child">Guarded</div>
        </AuthGuard>
      );
      expect(screen.getByTestId('guard-child')).toBeInTheDocument();
    });

    it('renders nothing when user lacks all permissions (requireAll=true)', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'test', role: 'analyst', permissions: ['metric:view'] };
      renderWithRouter(
        <AuthGuard permissions={['metric:view', 'metric:delete']} requireAll={true}>
          <div data-testid="guard-child">Guarded</div>
        </AuthGuard>
      );
      expect(screen.queryByTestId('guard-child')).not.toBeInTheDocument();
    });
  });

  describe('PermissionRoute', () => {
    it('renders children when user has permission', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'test', role: 'analyst', permissions: ['metric:view'] };
      renderWithRouter(
        <PermissionRoute permission="metric:view">
          <div data-testid="pr-child">Perm Route</div>
        </PermissionRoute>
      );
      expect(screen.getByTestId('pr-child')).toBeInTheDocument();
    });

    it('renders fallback when user lacks permission', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'test', role: 'analyst', permissions: [] };
      renderWithRouter(
        <PermissionRoute permission="metric:view" fallback={<div data-testid="pr-fallback">No Access</div>}>
          <div data-testid="pr-child">Perm Route</div>
        </PermissionRoute>
      );
      expect(screen.queryByTestId('pr-child')).not.toBeInTheDocument();
      expect(screen.getByTestId('pr-fallback')).toBeInTheDocument();
    });
  });

  describe('RoleRoute', () => {
    it('renders children when user has role', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'admin', role: 'admin', permissions: ['*'] };
      renderWithRouter(
        <RoleRoute roles={['admin']}>
          <div data-testid="rr-child">Role Route</div>
        </RoleRoute>
      );
      expect(screen.getByTestId('rr-child')).toBeInTheDocument();
    });

    it('renders fallback when user lacks role', () => {
      mockIsAuthenticated = true;
      mockUser = { id: '1', username: 'analyst', role: 'analyst', permissions: [] };
      renderWithRouter(
        <RoleRoute roles={['admin']} fallback={<div data-testid="rr-fallback">No Role</div>}>
          <div data-testid="rr-child">Role Route</div>
        </RoleRoute>
      );
      expect(screen.queryByTestId('rr-child')).not.toBeInTheDocument();
      expect(screen.getByTestId('rr-fallback')).toBeInTheDocument();
    });
  });
});
