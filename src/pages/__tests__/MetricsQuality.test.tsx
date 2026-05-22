import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricsQuality } from '../MetricsQuality';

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

const mockRules = {
  records: [
    { id: 1, ruleName: '完整性检测', metricId: 1, metricName: '月度产量', ruleType: '完整性', frequency: '每天', status: 'active', config: '', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
    { id: 2, ruleName: '范围校验', metricId: 2, metricName: '年度销量', ruleType: '范围', frequency: '每周', status: 'inactive', config: '', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  ],
};

const mockDetections = {
  records: [
    { id: 1, ruleId: 1, metricName: '月度产量', ruleName: '完整性检测', result: '通过', detail: '数据完整', detectTime: '2024-01-01 10:00' },
    { id: 2, ruleId: 2, metricName: '年度销量', ruleName: '范围校验', result: '异常', detail: '超出范围', detectTime: '2024-01-01 11:00' },
  ],
};

const mockTrend = [
  { date: '01-01', passRate: 95 },
  { date: '01-02', passRate: 88 },
  { date: '01-03', passRate: 92 },
];

vi.mock('@/services/qualityApi', () => ({
  qualityApi: {
    listRules: vi.fn(() => Promise.resolve(mockRules)),
    listDetections: vi.fn(() => Promise.resolve(mockDetections)),
    getTrend: vi.fn(() => Promise.resolve(mockTrend)),
    createRule: vi.fn(() => Promise.resolve()),
    updateRule: vi.fn(() => Promise.resolve()),
    deleteRule: vi.fn(() => Promise.resolve()),
    checkCompliance: vi.fn(() => Promise.resolve([])),
  },
}));

vi.mock('@/services/metricApi', () => ({
  metricApi: {
    list: vi.fn(() => Promise.resolve({ records: [{ metricCode: 'ATM_001', metricName: '月度产量' }] })),
  },
}));

describe('MetricsQuality', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders quality rules list', async () => {
    render(<MetricsQuality />);

    await waitFor(() => {
      expect(screen.getAllByText('完整性检测').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('范围校验').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders search input for rules', async () => {
    render(<MetricsQuality />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索规则名称、关联指标...')).toBeInTheDocument();
    });
  });

  it('renders stat cards', async () => {
    render(<MetricsQuality />);

    await waitFor(() => {
      expect(screen.getByText('质量规则总数')).toBeInTheDocument();
      expect(screen.getByText('检测通过率')).toBeInTheDocument();
      expect(screen.getByText('异常指标数')).toBeInTheDocument();
      expect(screen.getByText('待修复数')).toBeInTheDocument();
    });
  });

  it('renders add rule button', async () => {
    render(<MetricsQuality />);

    await waitFor(() => {
      const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增规则'));
      expect(addBtn.length).toBeGreaterThan(0);
    });
  });

  it('renders detection results list', async () => {
    render(<MetricsQuality />);

    await waitFor(() => {
      expect(screen.getByText('检测结果列表')).toBeInTheDocument();
    });
  });
});
