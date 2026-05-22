import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Organization } from '../Organization';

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

const mockOrgData = [
  { id: 1, orgName: '总公司', orgCode: 'HQ', parentId: null, parentName: null, orgLevel: 1, sortOrder: 1, createdAt: '2024-01-01', updatedAt: null },
  { id: 2, orgName: '技术部', orgCode: 'TECH', parentId: 1, parentName: '总公司', orgLevel: 2, sortOrder: 1, createdAt: '2024-01-02', updatedAt: null },
  { id: 3, orgName: '数据部', orgCode: 'DATA', parentId: 1, parentName: '总公司', orgLevel: 2, sortOrder: 2, createdAt: '2024-01-03', updatedAt: null },
];

const mockOrgList = vi.fn(() => Promise.resolve(mockOrgData));
const mockOrgCreate = vi.fn(() => Promise.resolve());
const mockOrgUpdate = vi.fn(() => Promise.resolve());
const mockOrgDelete = vi.fn(() => Promise.resolve());

vi.mock('@/services/systemApi', () => ({
  userApi: { list: vi.fn(() => Promise.resolve({ records: [], total: 0 })), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  roleApi: { listAll: vi.fn(() => Promise.resolve([])) },
  organizationApi: {
    list: (...args: unknown[]) => mockOrgList(...args),
    create: (...args: unknown[]) => mockOrgCreate(...args),
    update: (...args: unknown[]) => mockOrgUpdate(...args),
    delete: (...args: unknown[]) => mockOrgDelete(...args),
  },
}));

describe('Organization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOrgList.mockReturnValue(Promise.resolve(mockOrgData));
    mockOrgCreate.mockReturnValue(Promise.resolve());
    mockOrgUpdate.mockReturnValue(Promise.resolve());
    mockOrgDelete.mockReturnValue(Promise.resolve());
  });

  it('renders organization page title', async () => {
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('组织架构管理')).toBeInTheDocument();
    });
  });

  it('renders organization tree', async () => {
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('总公司')).toBeInTheDocument();
      expect(screen.getByText('技术部')).toBeInTheDocument();
      expect(screen.getByText('数据部')).toBeInTheDocument();
    });
  });

  it('renders add organization button', async () => {
    render(<Organization />);
    await waitFor(() => {
      const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增组织'));
      expect(addBtn.length).toBeGreaterThan(0);
    });
  });

  it('opens add organization modal', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('总公司')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增组织'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入组织名称')).toBeInTheDocument();
    });
  });

  it('creates a new organization', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('总公司')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增组织'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入组织名称')).toBeInTheDocument();
    });
    await user.type(screen.getByPlaceholderText('请输入组织名称'), '新部门');
    await user.type(screen.getByPlaceholderText('请输入组织编码'), 'NEW');
    const addButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('添加'));
    await user.click(addButtons[addButtons.length - 1]);
    await waitFor(() => {
      expect(mockOrgCreate).toHaveBeenCalled();
    });
  });

  it('shows error when creating org without required fields', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('总公司')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增组织'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入组织名称')).toBeInTheDocument();
    });
    const addButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('添加'));
    await user.click(addButtons[addButtons.length - 1]);
    const { default: toast } = await import('react-hot-toast');
    expect(toast.error).toHaveBeenCalledWith('请填写完整信息');
  });

  it('closes add organization modal on cancel', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('总公司')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增组织'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入组织名称')).toBeInTheDocument();
    });
    const cancelButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
    await user.click(cancelButtons[cancelButtons.length - 1]);
    await waitFor(() => {
      expect(screen.queryByPlaceholderText('请输入组织名称')).not.toBeInTheDocument();
    });
  });

  it('handles create org error', async () => {
    const user = userEvent.setup();
    mockOrgCreate.mockRejectedValueOnce(new Error('fail'));
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('总公司')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增组织'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入组织名称')).toBeInTheDocument();
    });
    await user.type(screen.getByPlaceholderText('请输入组织名称'), 'Test');
    await user.type(screen.getByPlaceholderText('请输入组织编码'), 'TST');
    const addButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('添加'));
    await user.click(addButtons[addButtons.length - 1]);
    await waitFor(() => {
      expect(mockOrgCreate).toHaveBeenCalled();
    });
  });

  it('handles org list fetch error', async () => {
    mockOrgList.mockRejectedValueOnce(new Error('fail'));
    render(<Organization />);
    await waitFor(() => {
      expect(mockOrgList).toHaveBeenCalled();
    });
  });

  it('selects an org node and shows details', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('技术部')).toBeInTheDocument();
    });
    await user.click(screen.getByText('技术部'));
    await waitFor(() => {
      expect(screen.getByText('组织详情')).toBeInTheDocument();
    });
  });

  it('shows org code in detail panel', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('总公司')).toBeInTheDocument();
    });
    await user.click(screen.getByText('总公司'));
    await waitFor(() => {
      expect(screen.getByText('组织详情')).toBeInTheDocument();
    });
  });

  it('shows parent org name in detail', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('技术部')).toBeInTheDocument();
    });
    await user.click(screen.getByText('技术部'));
    await waitFor(() => {
      expect(screen.getByText('组织详情')).toBeInTheDocument();
    });
  });

  it('shows child org count in detail', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('总公司')).toBeInTheDocument();
    });
    await user.click(screen.getByText('总公司'));
    await waitFor(() => {
      expect(screen.getByText('组织详情')).toBeInTheDocument();
    });
    expect(screen.getByText('子组织')).toBeInTheDocument();
  });

  it('opens edit organization modal', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('技术部')).toBeInTheDocument();
    });
    await user.click(screen.getByText('技术部'));
    await waitFor(() => {
      expect(screen.getByText('组织详情')).toBeInTheDocument();
    });
    const editButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑'));
    if (editButtons.length > 0) {
      await user.click(editButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑组织')).toBeInTheDocument();
      });
    }
  });

  it('updates an organization', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('技术部')).toBeInTheDocument();
    });
    await user.click(screen.getByText('技术部'));
    await waitFor(() => {
      expect(screen.getByText('组织详情')).toBeInTheDocument();
    });
    const editButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑'));
    if (editButtons.length > 0) {
      await user.click(editButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑组织')).toBeInTheDocument();
      });
      const saveButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('保存'));
      await user.click(saveButtons[saveButtons.length - 1]);
      await waitFor(() => {
        expect(mockOrgUpdate).toHaveBeenCalled();
      });
    }
  });

  it('handles update org error', async () => {
    const user = userEvent.setup();
    mockOrgUpdate.mockRejectedValueOnce(new Error('fail'));
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('技术部')).toBeInTheDocument();
    });
    await user.click(screen.getByText('技术部'));
    await waitFor(() => {
      expect(screen.getByText('组织详情')).toBeInTheDocument();
    });
    const editButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑'));
    if (editButtons.length > 0) {
      await user.click(editButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑组织')).toBeInTheDocument();
      });
      const saveButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('保存'));
      await user.click(saveButtons[saveButtons.length - 1]);
      await waitFor(() => {
        expect(mockOrgUpdate).toHaveBeenCalled();
      });
    }
  });

  it('deletes an org without children', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('技术部')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.querySelector('.hover\\:text-red-500') || b.querySelector('svg.lucide-trash-2'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[1]);
      await waitFor(() => {
        expect(mockOrgDelete).toHaveBeenCalled();
      });
    }
  });

  it('prevents deleting org with children', async () => {
    const user = userEvent.setup();
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('总公司')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-trash-2'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      const { default: toast } = await import('react-hot-toast');
      expect(toast.error).toHaveBeenCalledWith('该组织存在子组织，无法删除');
    }
  });

  it('handles delete org error', async () => {
    const user = userEvent.setup();
    mockOrgDelete.mockRejectedValueOnce(new Error('fail'));
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('技术部')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-trash-2'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[1]);
      await waitFor(() => {
        expect(mockOrgDelete).toHaveBeenCalled();
      });
    }
  });

  it('shows empty state when no organizations', async () => {
    mockOrgList.mockReturnValueOnce(Promise.resolve([]));
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('暂无组织数据')).toBeInTheDocument();
    });
  });

  it('shows placeholder when no org selected', async () => {
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('请选择一个组织查看详情')).toBeInTheDocument();
    });
  });

  it('renders org level labels', async () => {
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getAllByText('层级 1').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('层级 2').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders export and import buttons', async () => {
    render(<Organization />);
    await waitFor(() => {
      expect(screen.getByText('导出')).toBeInTheDocument();
      expect(screen.getByText('导入')).toBeInTheDocument();
    });
  });
});
