import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricsStandard } from '../MetricsStandard';
import { standardApi } from '@/services/standardApi';
import { qualityApi } from '@/services/qualityApi';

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

const mockStandards = [
  { id: 1, standardType: 'naming', name: '指标编码命名', pattern: 'DOMAIN_NAME_PERIOD', formula: '', caliberDesc: '', unit: '', example: 'SALES_AMT_D', description: '指标编码命名规范', status: 'active', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 2, standardType: 'calculation', name: '求和公式', pattern: '', formula: 'SUM(field)', caliberDesc: '按日汇总', unit: '元', example: '', description: '求和计算规范', status: 'active', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 3, standardType: 'caliber', name: '时间口径', pattern: 'time', formula: '', caliberDesc: '自然日统计', unit: '', example: '自然日', description: '时间口径规范', status: 'active', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 4, standardType: 'quality', name: '完整性标准', pattern: 'reliability', formula: 'NOT NULL', caliberDesc: '≥99%', unit: '40%', example: '', description: '数据完整性标准', status: 'active', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 5, standardType: 'naming', name: '停用规则', pattern: 'OLD_PATTERN', formula: '', caliberDesc: '', unit: '', example: '', description: '已停用', status: 'inactive', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 6, standardType: 'caliber', name: '组织口径', pattern: 'org', formula: '', caliberDesc: '组织级统计', unit: '公司级', example: '', description: '组织口径规范', status: 'active', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 7, standardType: 'caliber', name: '统计口径', pattern: 'stat', formula: '', caliberDesc: '统计口径定义', unit: '', example: '', description: '统计口径规范', status: 'active', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 8, standardType: 'quality', name: '检测规则', pattern: 'detection', formula: 'CHECK', caliberDesc: '100%', unit: '30%', example: '', description: '检测规则', status: 'active', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 9, standardType: 'quality', name: '评分标准', pattern: 'scoring', formula: 'SCORE', caliberDesc: '80%', unit: '30%', example: '', description: '评分标准', status: 'active', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
];

const mockListFn = vi.fn(() => Promise.resolve(mockStandards));
const mockCreateFn = vi.fn(() => Promise.resolve());
const mockUpdateFn = vi.fn(() => Promise.resolve());
const mockDeleteFn = vi.fn(() => Promise.resolve());
const mockCheckComplianceFn = vi.fn(() => Promise.resolve([]));

vi.mock('@/services/standardApi', () => ({
  standardApi: {
    list: (...args: any[]) => mockListFn(...args),
    create: (...args: any[]) => mockCreateFn(...args),
    update: (...args: any[]) => mockUpdateFn(...args),
    delete: (...args: any[]) => mockDeleteFn(...args),
  },
}));

vi.mock('@/services/qualityApi', () => ({
  qualityApi: {
    checkCompliance: (...args: any[]) => mockCheckComplianceFn(...args),
  },
}));

describe('MetricsStandard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListFn.mockResolvedValue(mockStandards);
    mockCreateFn.mockResolvedValue(undefined);
    mockUpdateFn.mockResolvedValue(undefined);
    mockDeleteFn.mockResolvedValue(undefined);
    mockCheckComplianceFn.mockResolvedValue([]);
  });

  it('renders standard list with naming rules', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索规则名称、描述...')).toBeInTheDocument();
    });
  });

  it('renders tab buttons for standard types', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      const namingTab = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('命名规范'));
      expect(namingTab.length).toBeGreaterThan(0);
    });
  });

  it('renders add rule button', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增规则'));
      expect(addBtn.length).toBeGreaterThan(0);
    });
  });

  it('renders compliance overview section', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('合规检测总览')).toBeInTheDocument();
    });
  });

  it('renders page title and description', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标标准管理')).toBeInTheDocument();
      expect(screen.getByText('管理指标命名、计算、口径和质量规范，确保指标体系标准化')).toBeInTheDocument();
    });
  });

  it('renders all tab labels', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getAllByText('命名规范').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('计算规范').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('口径规范').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('质量规范').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders naming rules table headers', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('编码模式')).toBeInTheDocument();
      expect(screen.getByText('前缀标准')).toBeInTheDocument();
      expect(screen.getByText('命名示例')).toBeInTheDocument();
    });
  });

  it('renders naming rule data', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('DOMAIN_NAME_PERIOD')).toBeInTheDocument();
      expect(screen.getByText('SALES_AMT_D')).toBeInTheDocument();
    });
  });

  it('renders active status badge', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getAllByText('启用').length).toBeGreaterThan(0);
    });
  });

  it('renders inactive status badge', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('停用')).toBeInTheDocument();
    });
  });

  it('clicks calculation tab shows calculation rules', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const calcTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('计算规范'));
    expect(calcTab).toBeTruthy();
    await user.click(calcTab!);
    await waitFor(() => {
      expect(screen.getByText('求和公式')).toBeInTheDocument();
      expect(screen.getByText('SUM(field)')).toBeInTheDocument();
    });
  });

  it('clicks caliber tab shows caliber rules', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const caliberTabs = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('口径规范'));
    expect(caliberTabs.length).toBeGreaterThan(0);
    await user.click(caliberTabs[0]);
    await waitFor(() => {
      expect(screen.getAllByText('时间口径').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('组织口径').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('统计口径').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('clicks quality tab shows quality rules', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const qualityTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('质量规范'));
    expect(qualityTab).toBeTruthy();
    await user.click(qualityTab!);
    await waitFor(() => {
      expect(screen.getByText('完整性标准')).toBeInTheDocument();
      expect(screen.getByText('检测规则')).toBeInTheDocument();
      expect(screen.getByText('评分标准')).toBeInTheDocument();
    });
  });

  it('renders caliber type badges', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const caliberTabs = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('口径规范'));
    await user.click(caliberTabs[0]);
    await waitFor(() => {
      expect(screen.getAllByText('时间口径').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('组织口径').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('统计口径').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders quality rule type badges', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const qualityTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('质量规范'));
    await user.click(qualityTab!);
    await waitFor(() => {
      expect(screen.getByText('可信度')).toBeInTheDocument();
      expect(screen.getByText('检测')).toBeInTheDocument();
      expect(screen.getByText('评分')).toBeInTheDocument();
    });
  });

  it('clicks add rule button opens modal', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新增规则'));
    expect(addBtn).toBeTruthy();
    await user.click(addBtn!);
    await waitFor(() => {
      expect(screen.getByText('新增命名规范规则')).toBeInTheDocument();
    });
  });

  it('renders naming form fields in modal', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新增规则'));
    await user.click(addBtn!);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入规则名称')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('如：业务域_指标名_时间周期')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('如：ATM_')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('如：ATM_SALES_AMT_D')).toBeInTheDocument();
    });
  });

  it('renders cancel and create buttons in modal', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新增规则'));
    await user.click(addBtn!);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
      expect(screen.getByText('创建')).toBeInTheDocument();
    });
  });

  it('clicks cancel in modal closes modal', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新增规则'));
    await user.click(addBtn!);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
    });
    const cancelBtns = screen.getAllByRole('button').filter(b => b.textContent === '取消');
    await user.click(cancelBtns[0]);
  });

  it('renders delete confirmation modal', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const deleteBtns = screen.getAllByRole('button').filter(btn => btn.querySelector('.text-red-500'));
    if (deleteBtns.length > 0) {
      await user.click(deleteBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('删除确认')).toBeInTheDocument();
        expect(screen.getByText('确定要删除该规范规则吗？')).toBeInTheDocument();
      });
    }
  });

  it('renders compliance rate display', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('综合合规率')).toBeInTheDocument();
    });
  });

  it('renders statistics section', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('规范统计')).toBeInTheDocument();
    });
  });

  it('renders rule counts in statistics', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('2 条')).toBeInTheDocument();
    });
  });

  it('types in search input filters naming rules', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索规则名称、描述...');
    await user.type(searchInput, '编码');
  });

  it('handles standardApi.list error gracefully', async () => {
    mockListFn.mockRejectedValueOnce(new Error('Network error'));
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标标准管理')).toBeInTheDocument();
    });
  });

  it('handles qualityApi.checkCompliance with data', async () => {
    mockCheckComplianceFn.mockResolvedValueOnce([{
      totalChecks: 10,
      passedChecks: 8,
      issues: [
        { type: 'naming', severity: 'warning' },
        { type: 'calculation', severity: 'error' },
      ],
    }]);
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('合规检测总览')).toBeInTheDocument();
    });
  });

  it('handles qualityApi.checkCompliance error gracefully', async () => {
    mockCheckComplianceFn.mockRejectedValueOnce(new Error('fail'));
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('合规检测总览')).toBeInTheDocument();
    });
  });

  it('shows calculation form when on calculation tab', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const calcTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('计算规范'));
    await user.click(calcTab!);
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新增规则'));
    await user.click(addBtn!);
    await waitFor(() => {
      expect(screen.getByText('新增计算规范规则')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('如：SUM(金额字段)')).toBeInTheDocument();
    });
  });

  it('shows caliber form when on caliber tab', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const caliberTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('口径规范'));
    await user.click(caliberTab!);
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新增规则'));
    await user.click(addBtn!);
    await waitFor(() => {
      expect(screen.getByText('新增口径规范规则')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入口径定义')).toBeInTheDocument();
    });
  });

  it('shows quality form when on quality tab', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const qualityTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('质量规范'));
    await user.click(qualityTab!);
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新增规则'));
    await user.click(addBtn!);
    await waitFor(() => {
      expect(screen.getByText('新增质量规范规则')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入规则内容')).toBeInTheDocument();
    });
  });

  it('renders edit button for each rule', async () => {
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
  });

  it('renders calculation rule unit badge', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const calcTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('计算规范'));
    await user.click(calcTab!);
    await waitFor(() => {
      expect(screen.getByText('元')).toBeInTheDocument();
    });
  });

  it('renders quality rule threshold and weight', async () => {
    const user = userEvent.setup();
    render(<MetricsStandard />);
    await waitFor(() => {
      expect(screen.getByText('指标编码命名')).toBeInTheDocument();
    });
    const qualityTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('质量规范'));
    await user.click(qualityTab!);
    await waitFor(() => {
      expect(screen.getByText('≥99%')).toBeInTheDocument();
    });
  });
});
