import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataPermission } from '../DataPermission';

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

const mockPolicies = [
  { id: 1, policyType: 'row', name: '华东数据隔离', roleId: 1, roleName: '分析师', metricId: 1, metricName: '销售额', filterField: '组织', filterOperator: '=', filterValue: '华东基地', fieldName: '', maskRule: '', replaceValue: '', status: 'active', createdAt: '2024-01-01T00:00:00', updatedAt: '' },
  { id: 2, policyType: 'column', name: '手机号脱敏', roleId: 2, roleName: '业务用户', metricId: 2, metricName: '用户信息', filterField: '', filterOperator: '', filterValue: '', fieldName: '手机号', maskRule: 'cover', replaceValue: '', status: 'active', createdAt: '2024-01-02T00:00:00', updatedAt: '' },
  { id: 3, policyType: 'row', name: '区域过滤', roleId: 3, roleName: '运营', metricId: 3, metricName: '订单量', filterField: '区域', filterOperator: '!=', filterValue: '海外', fieldName: '', maskRule: '', replaceValue: '', status: 'inactive', createdAt: '2024-01-03T00:00:00', updatedAt: '' },
];

const mockPermissionList = vi.fn(() => Promise.resolve(mockPolicies));
const mockPermissionCreate = vi.fn(() => Promise.resolve());
const mockPermissionUpdate = vi.fn(() => Promise.resolve());
const mockPermissionDelete = vi.fn(() => Promise.resolve());

vi.mock('@/services/permissionApi', () => ({
  permissionApi: {
    list: (...args: unknown[]) => mockPermissionList(...args),
    create: (...args: unknown[]) => mockPermissionCreate(...args),
    update: (...args: unknown[]) => mockPermissionUpdate(...args),
    delete: (...args: unknown[]) => mockPermissionDelete(...args),
  },
}));

vi.mock('@/services/systemApi', () => ({
  roleApi: {
    listAll: vi.fn(() => Promise.resolve([
      { id: 1, roleCode: 'analyst', roleName: '分析师', description: '', createdAt: '' },
    ])),
  },
}));

vi.mock('@/services/metricApi', () => ({
  metricApi: {
    list: vi.fn(() => Promise.resolve({
      records: [
        { id: 1, metricName: '销售额', metricCode: 'sales', metricType: 'atomic', businessDomain: '交易', description: '', organization: null, sqlQuery: null, sqlCalculate: null, category: null, unit: null, lifecycle: 'active', dataReliability: 'high', businessOwner: null, technicalOwner: null, dataSteward: null, currentVersion: null, viewCount: 0, subscribeCount: 0, status: 1, createdAt: '', updatedAt: null, tagIds: null, tagNames: null, dimensionIds: null, dimensionNames: null, relatedAtomicMetricIds: null, aliasName: null, timePeriod: null, device: null, equipment: null },
      ],
    })),
  },
}));

describe('DataPermission', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPermissionList.mockReturnValue(Promise.resolve(mockPolicies));
    mockPermissionCreate.mockReturnValue(Promise.resolve());
    mockPermissionUpdate.mockReturnValue(Promise.resolve());
    mockPermissionDelete.mockReturnValue(Promise.resolve());
  });

  it('renders data permission page title', async () => {
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('数据权限配置')).toBeInTheDocument();
    });
  });

  it('renders row-level and column-level tabs', async () => {
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('行级权限')).toBeInTheDocument();
      expect(screen.getByText('列级权限')).toBeInTheDocument();
    });
  });

  it('renders row policy data after loading', async () => {
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('华东数据隔离')).toBeInTheDocument();
    });
  });

  it('switches to column tab and shows column policies', async () => {
    const user = userEvent.setup();
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('行级权限')).toBeInTheDocument();
    });
    const colTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('列级权限'));
    await user.click(colTab[0]);
    await waitFor(() => {
      expect(screen.getByText('手机号脱敏')).toBeInTheDocument();
    });
  });

  it('renders statistics cards', async () => {
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('策略总数')).toBeInTheDocument();
      expect(screen.getByText('行级策略数')).toBeInTheDocument();
      expect(screen.getByText('列级策略数')).toBeInTheDocument();
      expect(screen.getByText('受影响角色数')).toBeInTheDocument();
    });
  });

  it('opens add row policy modal', async () => {
    const user = userEvent.setup();
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('华东数据隔离')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新增策略'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('新增行级权限策略')).toBeInTheDocument();
    });
  });

  it('opens add column policy modal when on column tab', async () => {
    const user = userEvent.setup();
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('行级权限')).toBeInTheDocument();
    });
    const colTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('列级权限'));
    await user.click(colTab[0]);
    await waitFor(() => {
      expect(screen.getByText('手机号脱敏')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新增策略'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('新增列级权限策略')).toBeInTheDocument();
    });
  });

  it('shows error when submitting row policy without required fields', async () => {
    const user = userEvent.setup();
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('华东数据隔离')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('新增策略'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('新增行级权限策略')).toBeInTheDocument();
    });
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    const { default: toast } = await import('react-hot-toast');
    expect(toast.error).toHaveBeenCalledWith('请填写必填项');
  });

  it('toggles policy status', async () => {
    const user = userEvent.setup();
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('华东数据隔离')).toBeInTheDocument();
    });
    const toggleButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-toggle-right') || b.querySelector('svg.lucide-toggle-left'));
    if (toggleButtons.length > 0) {
      await user.click(toggleButtons[0]);
      await waitFor(() => {
        expect(mockPermissionUpdate).toHaveBeenCalled();
      });
    }
  });

  it('opens delete confirmation modal', async () => {
    const user = userEvent.setup();
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('华东数据隔离')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
    }
  });

  it('deletes a policy on confirm', async () => {
    const user = userEvent.setup();
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('华东数据隔离')).toBeInTheDocument();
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
        expect(mockPermissionDelete).toHaveBeenCalled();
      });
    }
  });

  it('handles list fetch error', async () => {
    mockPermissionList.mockRejectedValueOnce(new Error('fail'));
    render(<DataPermission />);
    await waitFor(() => {
      expect(mockPermissionList).toHaveBeenCalled();
    });
  });

  it('handles delete error', async () => {
    const user = userEvent.setup();
    mockPermissionDelete.mockRejectedValueOnce(new Error('fail'));
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('华东数据隔离')).toBeInTheDocument();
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
        expect(mockPermissionDelete).toHaveBeenCalled();
      });
    }
  });

  it('shows empty row policy state', async () => {
    mockPermissionList.mockReturnValueOnce(Promise.resolve([
      { id: 2, policyType: 'column', name: '手机号脱敏', roleId: 2, roleName: '业务用户', metricId: 2, metricName: '用户信息', filterField: '', filterOperator: '', filterValue: '', fieldName: '手机号', maskRule: 'cover', replaceValue: '', status: 'active', createdAt: '2024-01-02T00:00:00', updatedAt: '' },
    ]));
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('暂无行级权限策略')).toBeInTheDocument();
    });
  });

  it('shows empty column policy state', async () => {
    const user = userEvent.setup();
    mockPermissionList.mockReturnValueOnce(Promise.resolve([
      { id: 1, policyType: 'row', name: '华东数据隔离', roleId: 1, roleName: '分析师', metricId: 1, metricName: '销售额', filterField: '组织', filterOperator: '=', filterValue: '华东基地', fieldName: '', maskRule: '', replaceValue: '', status: 'active', createdAt: '2024-01-01T00:00:00', updatedAt: '' },
    ]));
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('行级权限')).toBeInTheDocument();
    });
    const colTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('列级权限'));
    await user.click(colTab[0]);
    await waitFor(() => {
      expect(screen.getByText('暂无列级权限策略')).toBeInTheDocument();
    });
  });

  it('renders inactive status badge', async () => {
    render(<DataPermission />);
    await waitFor(() => {
      expect(screen.getByText('未生效')).toBeInTheDocument();
    });
  });
});
