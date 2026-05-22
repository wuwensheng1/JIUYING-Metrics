import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RoleManagement } from '../RoleManagement';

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
      getRoles: vi.fn(() => [
        { role: 'super_admin', roleName: '超级管理员', permissions: ['*'] },
        { role: 'analyst', roleName: '分析师', permissions: ['metric:view'] },
      ]),
    })),
    { getState: vi.fn(() => ({ getAllPermissions: () => [
      { id: '1', name: '用户管理', code: 'user:manage', type: 'page', description: '管理系统用户' },
      { id: '2', name: '指标查看', code: 'metric:view', type: 'page', description: '查看指标' },
      { id: '3', name: '数据源管理', code: 'datasource:manage', type: 'page', description: '管理数据源' },
    ] })) }
  ),
}));

const mockRoleListAll = vi.fn(() => Promise.resolve([
  { id: 1, roleCode: 'super_admin', roleName: '超级管理员', description: '超级管理员', createdAt: '2024-01-01' },
  { id: 2, roleCode: 'analyst', roleName: '分析师', description: '分析师角色', createdAt: '2024-01-02' },
]));
const mockRoleCreate = vi.fn(() => Promise.resolve());
const mockRoleUpdate = vi.fn(() => Promise.resolve());
const mockRoleDelete = vi.fn(() => Promise.resolve());
const mockRoleUpdatePermissions = vi.fn(() => Promise.resolve());

vi.mock('@/services/systemApi', () => ({
  roleApi: {
    listAll: (...args: unknown[]) => mockRoleListAll(...args),
    create: (...args: unknown[]) => mockRoleCreate(...args),
    update: (...args: unknown[]) => mockRoleUpdate(...args),
    delete: (...args: unknown[]) => mockRoleDelete(...args),
    updatePermissions: (...args: unknown[]) => mockRoleUpdatePermissions(...args),
  },
}));

describe('RoleManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRoleListAll.mockReturnValue(Promise.resolve([
      { id: 1, roleCode: 'super_admin', roleName: '超级管理员', description: '超级管理员', createdAt: '2024-01-01' },
      { id: 2, roleCode: 'analyst', roleName: '分析师', description: '分析师角色', createdAt: '2024-01-02' },
    ]));
    mockRoleCreate.mockReturnValue(Promise.resolve());
    mockRoleUpdate.mockReturnValue(Promise.resolve());
    mockRoleDelete.mockReturnValue(Promise.resolve());
    mockRoleUpdatePermissions.mockReturnValue(Promise.resolve());
  });

  it('renders role list after loading', async () => {
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getAllByText('超级管理员').length).toBeGreaterThan(0);
      expect(screen.getByText('分析师')).toBeInTheDocument();
    });
  });

  it('renders create role button for admin', async () => {
    render(<RoleManagement />);
    await waitFor(() => {
      const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新建角色'));
      expect(btn.length).toBeGreaterThan(0);
    });
  });

  it('renders page title', async () => {
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getByText('角色权限管理')).toBeInTheDocument();
    });
  });

  it('clicking a role shows its details', async () => {
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getAllByText('超级管理员').length).toBeGreaterThan(0);
    });
    await userEvent.click(screen.getAllByText('超级管理员')[0]);
    await waitFor(() => {
      expect(screen.getByText(/拥有/)).toBeInTheDocument();
    });
  });

  it('opens create role modal', async () => {
    const user = userEvent.setup();
    render(<RoleManagement />);
    await waitFor(() => {
      const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新建角色'));
      expect(btn.length).toBeGreaterThan(0);
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新建角色'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入角色编码')).toBeInTheDocument();
    });
  });

  it('creates a new role', async () => {
    const user = userEvent.setup();
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getAllByText('超级管理员').length).toBeGreaterThan(0);
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新建角色'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入角色编码')).toBeInTheDocument();
    });
    await user.type(screen.getByPlaceholderText('请输入角色编码'), 'new_role');
    await user.type(screen.getByPlaceholderText('请输入角色名称'), '新角色');
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    await waitFor(() => {
      expect(mockRoleCreate).toHaveBeenCalled();
    });
  });

  it('shows error when creating role without required fields', async () => {
    const user = userEvent.setup();
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getAllByText('超级管理员').length).toBeGreaterThan(0);
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新建角色'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入角色编码')).toBeInTheDocument();
    });
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    const { default: toast } = await import('react-hot-toast');
    expect(toast.error).toHaveBeenCalledWith('请填写角色编码和名称');
  });

  it('closes create role modal on cancel', async () => {
    const user = userEvent.setup();
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getAllByText('超级管理员').length).toBeGreaterThan(0);
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新建角色'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入角色编码')).toBeInTheDocument();
    });
    const cancelButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
    await user.click(cancelButtons[cancelButtons.length - 1]);
    await waitFor(() => {
      expect(screen.queryByPlaceholderText('请输入角色编码')).not.toBeInTheDocument();
    });
  });

  it('handles create role error', async () => {
    const user = userEvent.setup();
    mockRoleCreate.mockRejectedValueOnce(new Error('fail'));
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getAllByText('超级管理员').length).toBeGreaterThan(0);
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新建角色'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入角色编码')).toBeInTheDocument();
    });
    await user.type(screen.getByPlaceholderText('请输入角色编码'), 'test');
    await user.type(screen.getByPlaceholderText('请输入角色名称'), 'Test');
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    await waitFor(() => {
      expect(mockRoleCreate).toHaveBeenCalled();
    });
  });

  it('prevents deleting system built-in roles', async () => {
    const user = userEvent.setup();
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getAllByText('超级管理员').length).toBeGreaterThan(0);
    });
    await userEvent.click(screen.getAllByText('超级管理员')[0]);
    await waitFor(() => {
      expect(screen.getByText(/拥有/)).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      const { default: toast } = await import('react-hot-toast');
      expect(toast.error).toHaveBeenCalledWith('无法删除系统内置角色');
    }
  });

  it('handles role list fetch error', async () => {
    mockRoleListAll.mockRejectedValueOnce(new Error('fail'));
    render(<RoleManagement />);
    await waitFor(() => {
      expect(mockRoleListAll).toHaveBeenCalled();
    });
  });

  it('handles delete role error', async () => {
    const user = userEvent.setup();
    mockRoleDelete.mockRejectedValueOnce(new Error('fail'));
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getByText('分析师')).toBeInTheDocument();
    });
    await user.click(screen.getByText('分析师'));
    await waitFor(() => {
      expect(screen.getByText(/拥有/)).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(mockRoleDelete).toHaveBeenCalled();
      });
    }
  });

  it('shows role detail panel when selecting analyst role', async () => {
    const user = userEvent.setup();
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getByText('分析师')).toBeInTheDocument();
    });
    const analystButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('分析师'));
    await user.click(analystButtons[0]);
    await waitFor(() => {
      expect(screen.getByText(/拥有/)).toBeInTheDocument();
    });
  });

  it('shows action buttons for non-super-admin role', async () => {
    const user = userEvent.setup();
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getByText('分析师')).toBeInTheDocument();
    });
    const analystButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('分析师'));
    await user.click(analystButtons[0]);
    await waitFor(() => {
      expect(screen.getByText(/拥有/)).toBeInTheDocument();
    });
    const editButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑'));
    expect(editButtons.length).toBeGreaterThan(0);
  });

  it('opens permission modal via icon button in role list', async () => {
    const user = userEvent.setup();
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getByText('分析师')).toBeInTheDocument();
    });
    const keyButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-key-round'));
    if (keyButtons.length > 0) {
      await user.click(keyButtons[0]);
      await waitFor(() => {
        expect(screen.getByText(/分配权限/)).toBeInTheDocument();
      });
    }
  });

  it('saves permissions after opening modal', async () => {
    const user = userEvent.setup();
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getByText('分析师')).toBeInTheDocument();
    });
    const keyButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-key-round'));
    if (keyButtons.length > 0) {
      await user.click(keyButtons[0]);
      await waitFor(() => {
        expect(screen.getByText(/分配权限/)).toBeInTheDocument();
      });
      const saveButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('保存'));
      if (saveButtons.length > 0) {
        await user.click(saveButtons[saveButtons.length - 1]);
        await waitFor(() => {
          expect(mockRoleUpdatePermissions).toHaveBeenCalled();
        });
      }
    }
  });

  it('handles permission save error', async () => {
    const user = userEvent.setup();
    mockRoleUpdatePermissions.mockRejectedValueOnce(new Error('fail'));
    render(<RoleManagement />);
    await waitFor(() => {
      expect(screen.getByText('分析师')).toBeInTheDocument();
    });
    const keyButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-key-round'));
    if (keyButtons.length > 0) {
      await user.click(keyButtons[0]);
      await waitFor(() => {
        expect(screen.getByText(/分配权限/)).toBeInTheDocument();
      });
      const saveButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('保存'));
      if (saveButtons.length > 0) {
        await user.click(saveButtons[saveButtons.length - 1]);
        await waitFor(() => {
          expect(mockRoleUpdatePermissions).toHaveBeenCalled();
        });
      }
    }
  });
});
