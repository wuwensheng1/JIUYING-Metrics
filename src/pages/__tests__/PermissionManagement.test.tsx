import { render, screen, waitFor } from '@testing-library/react';
import { PermissionManagement } from '../PermissionManagement';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => vi.fn(), useSearchParams: () => [new URLSearchParams()] };
});
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: 1, username: 'admin', role: 'admin', permissions: ['*'] },
    token: 'test-token', isAuthenticated: true, login: vi.fn(), logout: vi.fn(), updateToken: vi.fn(), updateUser: vi.fn(),
  })),
  usePermission: vi.fn(() => ({
    hasPermission: vi.fn(() => true), hasAnyPermission: vi.fn(() => true), hasAllPermissions: vi.fn(() => true), hasRole: vi.fn(() => true), isAdmin: true,
  })),
  PermissionGuard: ({ children }: any) => children,
}));
vi.mock('@/stores/appStore', () => ({
  useAppStore: vi.fn(() => ({ sidebarCollapsed: false, toggleSidebar: vi.fn() })),
}));
vi.mock('@/stores/permissionStore', () => ({
  usePermissionStore: Object.assign(
    vi.fn(() => ({
      getRoles: vi.fn(() => []),
    })),
    { getState: vi.fn(() => ({ getAllPermissions: () => [
      { id: '1', name: '用户管理', code: 'user:manage', type: 'page', description: '管理系统用户' },
      { id: '2', name: '指标查看', code: 'metric:view', type: 'page', description: '查看指标' },
      { id: '3', name: '数据源管理', code: 'datasource:manage', type: 'page', description: '管理数据源' },
    ] })) }
  ),
}));
vi.mock('@/services/systemApi', () => ({
  roleApi: {
    listAll: vi.fn(() => Promise.resolve([
      { id: 1, roleCode: 'admin', roleName: '管理员', description: '管理员', createdAt: '2024-01-01' },
    ])),
    updatePermissions: vi.fn(() => Promise.resolve()),
  },
}));
vi.mock('@/services/permissionApi', () => ({
  permissionApi: {
    list: vi.fn(() => Promise.resolve([])),
    create: vi.fn(() => Promise.resolve()),
    update: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
    listPermissions: vi.fn(() => Promise.resolve([])),
    createPermission: vi.fn(() => Promise.resolve()),
    deletePermission: vi.fn(() => Promise.resolve()),
  },
}));

describe('PermissionManagement', () => {
  test('renders permission list after loading', async () => {
    render(<PermissionManagement />);
    await waitFor(() => {
      expect(screen.getAllByText('用户管理').length).toBeGreaterThan(0);
      expect(screen.getByText('指标查看')).toBeInTheDocument();
    });
  });

  test('renders page title', async () => {
    render(<PermissionManagement />);
    await waitFor(() => {
      expect(screen.getByText('权限管理')).toBeInTheDocument();
    });
  });

  test('renders add permission button', async () => {
    render(<PermissionManagement />);
    await waitFor(() => {
      const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新增权限'));
      expect(btn.length).toBeGreaterThan(0);
    });
  });

  test('renders role permission configuration section', async () => {
    render(<PermissionManagement />);
    await waitFor(() => {
      expect(screen.getByText('角色权限配置')).toBeInTheDocument();
    });
  });
});
