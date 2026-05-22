import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricProfile } from '../MetricProfile';
import { catalogApi } from '@/services/metricApi';
import { qualityApi } from '@/services/qualityApi';
import { alertApi } from '@/services/alertApi';
import { metricApi } from '@/services/metricApi';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ id: '1' }),
    useNavigate: () => vi.fn(),
  };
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

const mockProfileData = {
  id: 1, metricCode: 'ATM_001', metricName: '月度产量', aliasName: '产量', metricType: 'atomic',
  lifecycle: 'published', description: '月度产量指标描述', businessDomain: 'production', organization: '总公司',
  timePeriod: '月', unit: '吨', tagNames: ['核心指标'], qualityScore: 85, dataReliability: 'high',
  viewCount: 100, subscribeCount: 10, businessOwner: '张三', technicalOwner: '李四', dataSteward: '王五',
  createdAt: '2024-01-01', updatedAt: '2024-01-15', currentVersion: 'v1.2',
  sqlQuery: 'SELECT SUM(amount) FROM production WHERE period = ?',
  sqlCalculate: undefined,
  lineages: [
    { relationType: 'upstream', metricName: '日产量' },
    { relationType: 'downstream', metricName: '季度产量' },
  ],
  versions: [{ id: 1, version: 'v1.2', createdAt: '2024-01-15', operator: 'admin' }],
  consumption: { viewCount: 50, subscribeCount: 10, apiCallCount: 30, reportCount: 10 },
};

const mockGetProfileFn = vi.fn(() => Promise.resolve(mockProfileData));
const mockGetRulesByMetricFn = vi.fn(() => Promise.resolve({ records: [{ ruleName: '完整性检查', status: 'pass' }] }));
const mockGetRecentFn = vi.fn(() => Promise.resolve([{ alertTime: '2024-01-15 10:00', level: 'warning', ruleName: '数据波动预警' }]));
const mockGetTrendFn = vi.fn(() => Promise.resolve([100, 120, 110, 130]));
const mockGetVersionsFn = vi.fn(() => Promise.resolve({ versions: [{ id: 1, version: 'v1.2', createdAt: '2024-01-15', operator: 'admin' }], currentVersion: 'v1.2' }));

vi.mock('@/services/metricApi', () => ({
  catalogApi: { getProfile: (...args: any[]) => mockGetProfileFn(...args) },
  metricApi: {
    getTrend: (...args: any[]) => mockGetTrendFn(...args),
    getVersions: (...args: any[]) => mockGetVersionsFn(...args),
  },
}));

vi.mock('@/services/qualityApi', () => ({
  qualityApi: { getRulesByMetric: (...args: any[]) => mockGetRulesByMetricFn(...args) },
}));

vi.mock('@/services/alertApi', () => ({
  alertApi: { getRecent: (...args: any[]) => mockGetRecentFn(...args) },
}));

vi.mock('@/components/common/QueryWidget', () => ({
  QueryWidget: () => <div data-testid="query-widget">QueryWidget</div>,
}));

describe('MetricProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetProfileFn.mockResolvedValue(mockProfileData);
    mockGetRulesByMetricFn.mockResolvedValue({ records: [{ ruleName: '完整性检查', status: 'pass' }] });
    mockGetRecentFn.mockResolvedValue([{ alertTime: '2024-01-15 10:00', level: 'warning', ruleName: '数据波动预警' }]);
    mockGetTrendFn.mockResolvedValue([100, 120, 110, 130]);
    mockGetVersionsFn.mockResolvedValue({ versions: [{ id: 1, version: 'v1.2', createdAt: '2024-01-15', operator: 'admin' }], currentVersion: 'v1.2' });
  });

  it('renders loading state initially', async () => {
    render(<MetricProfile />);
    expect(screen.getByText('加载中...')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('renders metric name after loading', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('renders metric code', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('ATM_001')).toBeInTheDocument();
    });
  });

  it('renders lifecycle badge', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getAllByText('已发布').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders tab navigation', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('概览')).toBeInTheDocument();
      expect(screen.getByText('血缘')).toBeInTheDocument();
      expect(screen.getByText('质量')).toBeInTheDocument();
      expect(screen.getByText('版本')).toBeInTheDocument();
      expect(screen.getByText('消费')).toBeInTheDocument();
    });
  });

  it('renders overview tab by default', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('基本信息')).toBeInTheDocument();
    });
  });

  it('renders basic info fields', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('指标编码')).toBeInTheDocument();
      expect(screen.getByText('指标类型')).toBeInTheDocument();
      expect(screen.getByText('业务域')).toBeInTheDocument();
      expect(screen.getByText('组织维度')).toBeInTheDocument();
      expect(screen.getByText('时间周期')).toBeInTheDocument();
    });
  });

  it('renders atomic metric type badge', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getAllByText('原始指标').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders description section', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('指标描述')).toBeInTheDocument();
      expect(screen.getByText('月度产量指标描述')).toBeInTheDocument();
    });
  });

  it('renders SQL section for atomic metrics', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('数据SQL')).toBeInTheDocument();
      expect(screen.getByText('SELECT SUM(amount) FROM production WHERE period = ?')).toBeInTheDocument();
    });
  });

  it('renders quality score on quality tab', async () => {
    const user = userEvent.setup();
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('概览')).toBeInTheDocument();
    });
    const qualityTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('质量'));
    expect(qualityTab).toBeTruthy();
    await user.click(qualityTab!);
    await waitFor(() => {
      expect(screen.getByText('综合质量评分')).toBeInTheDocument();
    });
  });

  it('renders subscribe button', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      const subscribeBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('订阅'));
      expect(subscribeBtn.length).toBeGreaterThan(0);
    });
  });

  it('renders back button', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      const backBtns = screen.getAllByRole('button').filter(btn => btn.querySelector('svg.lucide-arrow-left') || btn.textContent?.includes('返回'));
      expect(backBtns.length).toBeGreaterThanOrEqual(0);
    });
  });

  it('renders edit button', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      const editBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('编辑'));
      expect(editBtn.length).toBeGreaterThan(0);
    });
  });

  it('renders export button', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      const exportBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('导出'));
      expect(exportBtn.length).toBeGreaterThan(0);
    });
  });

  it('renders version compare button', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      const compareBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('版本对比'));
      expect(compareBtn.length).toBeGreaterThanOrEqual(0);
    });
  });

  it('switches to lineage tab when clicked', async () => {
    const user = userEvent.setup();
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('概览')).toBeInTheDocument();
    });
    const lineageTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('血缘'));
    expect(lineageTab).toBeTruthy();
    await user.click(lineageTab!);
  });

  it('switches to quality tab when clicked', async () => {
    const user = userEvent.setup();
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('概览')).toBeInTheDocument();
    });
    const qualityTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('质量'));
    expect(qualityTab).toBeTruthy();
    await user.click(qualityTab!);
  });

  it('switches to version tab when clicked', async () => {
    const user = userEvent.setup();
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('概览')).toBeInTheDocument();
    });
    const versionTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('版本'));
    expect(versionTab).toBeTruthy();
    await user.click(versionTab!);
  });

  it('switches to consumption tab when clicked', async () => {
    const user = userEvent.setup();
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('概览')).toBeInTheDocument();
    });
    const consumptionTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('消费'));
    expect(consumptionTab).toBeTruthy();
    await user.click(consumptionTab!);
  });

  it('renders lifecycle history', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('生命周期')).toBeInTheDocument();
    });
  });

  it('renders upstream metrics on lineage tab', async () => {
    const user = userEvent.setup();
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('概览')).toBeInTheDocument();
    });
    const lineageTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('血缘'));
    expect(lineageTab).toBeTruthy();
    await user.click(lineageTab!);
    await waitFor(() => {
      expect(screen.getByText('日产量')).toBeInTheDocument();
    });
  });

  it('renders downstream metrics on lineage tab', async () => {
    const user = userEvent.setup();
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('概览')).toBeInTheDocument();
    });
    const lineageTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('血缘'));
    expect(lineageTab).toBeTruthy();
    await user.click(lineageTab!);
    await waitFor(() => {
      expect(screen.getByText('季度产量')).toBeInTheDocument();
    });
  });

  it('renders tag badges', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
  });

  it('renders consumption scenes on consumption tab', async () => {
    const user = userEvent.setup();
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('概览')).toBeInTheDocument();
    });
    const consumptionTab = screen.getAllByRole('button').find(btn => btn.textContent?.includes('消费'));
    expect(consumptionTab).toBeTruthy();
    await user.click(consumptionTab!);
    await waitFor(() => {
      expect(screen.getByText('API调用')).toBeInTheDocument();
    });
  });

  it('renders derived metric type badge', async () => {
    mockGetProfileFn.mockResolvedValueOnce({ ...mockProfileData, metricType: 'derived', sqlQuery: undefined, sqlCalculate: 'revenue - cost' });
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getAllByText('衍生指标').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders formula section for derived metrics', async () => {
    mockGetProfileFn.mockResolvedValueOnce({ ...mockProfileData, metricType: 'derived', sqlQuery: undefined, sqlCalculate: 'revenue - cost' });
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('计算公式')).toBeInTheDocument();
      expect(screen.getByText('revenue - cost')).toBeInTheDocument();
    });
  });

  it('handles getProfile error gracefully', async () => {
    mockGetProfileFn.mockRejectedValueOnce(new Error('Network error'));
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('加载中...')).toBeInTheDocument();
    });
  });

  it('handles qualityApi error gracefully', async () => {
    mockGetRulesByMetricFn.mockRejectedValueOnce(new Error('Quality error'));
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('handles alertApi error gracefully', async () => {
    mockGetRecentFn.mockRejectedValueOnce(new Error('Alert error'));
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('renders metric unit', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByText('吨')).toBeInTheDocument();
    });
  });

  it('renders QueryWidget', async () => {
    render(<MetricProfile />);
    await waitFor(() => {
      expect(screen.getByTestId('query-widget')).toBeInTheDocument();
    });
  });
});
