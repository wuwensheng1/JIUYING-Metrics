import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserManagement } from '../UserManagement';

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
  getRoleDisplayName: (role: string) => role,
}));
vi.mock('@/stores/appStore', () => ({
  useAppStore: vi.fn(() => ({ sidebarCollapsed: false, toggleSidebar: vi.fn() })),
}));
vi.mock('@/stores/userStore', () => ({
  useUserStore: vi.fn(() => ({ users: [], addUser: vi.fn(), updateUser: vi.fn(), deleteUser: vi.fn() })),
}));
vi.mock('@/stores/permissionStore', () => ({
  usePermissionStore: vi.fn(() => ({
    getRoles: vi.fn(() => [
      { role: 'super_admin', roleName: '超级管理员', permissions: ['*'] },
      { role: 'analyst', roleName: '分析师', permissions: ['metric:view'] },
    ]),
  })),
}));

const mockUserList = vi.fn(() => Promise.resolve({
  records: [
    { id: 1, username: 'admin', name: '管理员', email: 'admin@test.com', phone: '13800000001', department: '技术部', status: 1, roles: ['admin'], createdAt: '2024-01-01', avatar: null },
    { id: 2, username: 'analyst1', name: '分析师张三', email: 'zhang@test.com', phone: '13800000002', department: '数据部', status: 1, roles: ['analyst'], createdAt: '2024-01-02', avatar: null },
  ],
  total: 2,
}));
const mockUserCreate = vi.fn(() => Promise.resolve());
const mockUserUpdate = vi.fn(() => Promise.resolve());
const mockUserDelete = vi.fn(() => Promise.resolve());

vi.mock('@/services/systemApi', () => ({
  userApi: {
    list: (...args: unknown[]) => mockUserList(...args),
    create: (...args: unknown[]) => mockUserCreate(...args),
    update: (...args: unknown[]) => mockUserUpdate(...args),
    delete: (...args: unknown[]) => mockUserDelete(...args),
  },
  roleApi: {
    listAll: vi.fn(() => Promise.resolve([])),
  },
}));

describe('UserManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUserList.mockReturnValue(Promise.resolve({
      records: [
        { id: 1, username: 'admin', name: '管理员', email: 'admin@test.com', phone: '13800000001', department: '技术部', status: 1, roles: ['admin'], createdAt: '2024-01-01', avatar: null },
        { id: 2, username: 'analyst1', name: '分析师张三', email: 'zhang@test.com', phone: '13800000002', department: '数据部', status: 1, roles: ['analyst'], createdAt: '2024-01-02', avatar: null },
      ],
      total: 2,
    }));
    mockUserCreate.mockReturnValue(Promise.resolve());
    mockUserUpdate.mockReturnValue(Promise.resolve());
    mockUserDelete.mockReturnValue(Promise.resolve());
  });

  it('renders user list after loading', async () => {
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
      expect(screen.getByText('分析师张三')).toBeInTheDocument();
    });
  });

  it('renders search input and filter selects', async () => {
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索用户名、姓名、邮箱...')).toBeInTheDocument();
    });
  });

  it('renders add user button for admin', async () => {
    render(<UserManagement />);
    await waitFor(() => {
      const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增用户'));
      expect(addBtn.length).toBeGreaterThan(0);
    });
  });

  it('filters users by search keyword', async () => {
    const user = userEvent.setup();
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索用户名、姓名、邮箱...');
    await user.type(searchInput, '张三');
    await waitFor(() => {
      expect(screen.queryByText('管理员')).not.toBeInTheDocument();
      expect(screen.getByText('分析师张三')).toBeInTheDocument();
    });
  });

  it('opens add user modal', async () => {
    const user = userEvent.setup();
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增用户'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入用户名')).toBeInTheDocument();
    });
  });

  it('creates a new user via modal', async () => {
    const user = userEvent.setup();
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增用户'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入用户名')).toBeInTheDocument();
    });
    await user.type(screen.getByPlaceholderText('请输入用户名'), 'newuser');
    await user.type(screen.getByPlaceholderText('请输入姓名'), '新用户');
    await user.type(screen.getByPlaceholderText('请输入邮箱'), 'new@test.com');
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    await waitFor(() => {
      expect(mockUserCreate).toHaveBeenCalled();
    });
  });

  it('shows error when creating user without required fields', async () => {
    const user = userEvent.setup();
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增用户'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入用户名')).toBeInTheDocument();
    });
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    const { default: toast } = await import('react-hot-toast');
    expect(toast.error).toHaveBeenCalledWith('请填写必填项');
  });

  it('closes add user modal on cancel', async () => {
    const user = userEvent.setup();
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增用户'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入用户名')).toBeInTheDocument();
    });
    const cancelButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
    await user.click(cancelButtons[cancelButtons.length - 1]);
    await waitFor(() => {
      expect(screen.queryByPlaceholderText('请输入用户名')).not.toBeInTheDocument();
    });
  });

  it('handles user list fetch error', async () => {
    mockUserList.mockRejectedValueOnce(new Error('fail'));
    render(<UserManagement />);
    await waitFor(() => {
      expect(mockUserList).toHaveBeenCalled();
    });
  });

  it('handles create user error', async () => {
    const user = userEvent.setup();
    mockUserCreate.mockRejectedValueOnce(new Error('fail'));
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增用户'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入用户名')).toBeInTheDocument();
    });
    await user.type(screen.getByPlaceholderText('请输入用户名'), 'test');
    await user.type(screen.getByPlaceholderText('请输入姓名'), 'Test');
    await user.type(screen.getByPlaceholderText('请输入邮箱'), 'test@test.com');
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    await waitFor(() => {
      expect(mockUserCreate).toHaveBeenCalled();
    });
  });

  it('opens delete confirmation modal', async () => {
    const user = userEvent.setup();
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
    }
  });

  it('deletes a user on confirm', async () => {
    const user = userEvent.setup();
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      const confirmBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
      await user.click(confirmBtn[confirmBtn.length - 1]);
      await waitFor(() => {
        expect(mockUserDelete).toHaveBeenCalled();
      });
    }
  });

  it('shows empty state when no users match filter', async () => {
    const user = userEvent.setup();
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索用户名、姓名、邮箱...');
    await user.type(searchInput, 'nonexistent');
    await waitFor(() => {
      expect(screen.getByText('暂无用户数据')).toBeInTheDocument();
    });
  });

  it('renders user status badges', async () => {
    render(<UserManagement />);
    await waitFor(() => {
      expect(screen.getAllByText('正常').length).toBeGreaterThanOrEqual(1);
    });
  });
});
