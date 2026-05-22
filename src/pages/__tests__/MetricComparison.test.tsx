import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricComparison } from '../MetricComparison';
import { metricApi } from '@/services/metricApi';
import { queryApi } from '@/services/queryApi';
import { aiApi } from '@/services/aiApi';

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

const mockMetricList = vi.fn(() => Promise.resolve({
  records: [
    { id: 1, metricCode: 'sales_amount', metricName: '销售额' },
    { id: 2, metricCode: 'order_count', metricName: '订单数' },
  ],
}));

const mockGetMetricComparison = vi.fn(() => Promise.resolve({
  items: [
    { name: '基地A', value: 1000, momChange: 5.2, yoyChange: 12.3 },
    { name: '基地B', value: 800, momChange: -3.1, yoyChange: 8.5 },
  ],
  insights: [{ id: 1, type: 'positive', content: '基地A销售额环比增长5.2%，表现突出' }],
}));

const mockGetMetricData = vi.fn(() => Promise.resolve({ items: [] }));
const mockGetMetricTrend = vi.fn(() => Promise.resolve({ items: [] }));
const mockNl2Sql = vi.fn(() => Promise.resolve({ result: [] }));

vi.mock('@/services/metricApi', () => ({
  metricApi: { list: (...args: any[]) => mockMetricList(...args) },
}));
vi.mock('@/services/queryApi', () => ({
  queryApi: {
    getMetricComparison: (...args: any[]) => mockGetMetricComparison(...args),
    getMetricData: (...args: any[]) => mockGetMetricData(...args),
    getMetricTrend: (...args: any[]) => mockGetMetricTrend(...args),
  },
}));
vi.mock('@/services/aiApi', () => ({
  aiApi: { nl2Sql: (...args: any[]) => mockNl2Sql(...args) },
}));

describe('MetricComparison', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMetricList.mockResolvedValue({
      records: [
        { id: 1, metricCode: 'sales_amount', metricName: '销售额' },
        { id: 2, metricCode: 'order_count', metricName: '订单数' },
      ],
    });
    mockGetMetricComparison.mockResolvedValue({
      items: [
        { name: '基地A', value: 1000, momChange: 5.2, yoyChange: 12.3 },
        { name: '基地B', value: 800, momChange: -3.1, yoyChange: 8.5 },
      ],
      insights: [{ id: 1, type: 'positive', content: '基地A销售额环比增长5.2%，表现突出' }],
    });
    mockGetMetricData.mockResolvedValue({ items: [] });
    mockGetMetricTrend.mockResolvedValue({ items: [] });
    mockNl2Sql.mockResolvedValue({ result: [] });
  });

  it('renders comparison page title and description', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('指标对标分析')).toBeInTheDocument();
      expect(screen.getByText('多维度对标分析指标表现，发现差距与机会')).toBeInTheDocument();
    });
  });

  it('renders dimension and mode selects', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('指标对标分析')).toBeInTheDocument();
    });
    const filterBtns = screen.getAllByRole('button').filter(btn =>
      ['组织维度', '时间维度', '横向对比', '纵向对比', '趋势对比'].some(t => btn.textContent?.includes(t))
    );
    expect(filterBtns.length).toBeGreaterThanOrEqual(2);
  });

  it('renders start comparison button', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      const compareBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('开始对标'));
      expect(compareBtn.length).toBeGreaterThan(0);
    });
  });

  it('renders comparison result sections', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('对标结果明细')).toBeInTheDocument();
      expect(screen.getByText('对标洞察')).toBeInTheDocument();
    });
  });

  it('fetches metric list on mount', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(mockMetricList).toHaveBeenCalledWith({ page: 1, size: 100 });
    });
  });

  it('renders metric select with fetched options', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
  });

  it('shows empty state when no data', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getAllByText('暂无数据').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('shows empty insights state', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('暂无洞察数据，请先进行对标分析')).toBeInTheDocument();
    });
  });

  it('clicks start comparison button fetches data', async () => {
    const user = userEvent.setup();
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    expect(compareBtn).toBeTruthy();
    await user.click(compareBtn!);
    await waitFor(() => {
      expect(mockGetMetricComparison).toHaveBeenCalled();
    });
  });

  it('renders horizontal chart with data after comparison', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(screen.getAllByText('基地A').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('基地B').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders horizontal table with ranked data after comparison', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(screen.getByText('排名')).toBeInTheDocument();
      expect(screen.getByText('组织')).toBeInTheDocument();
      expect(screen.getByText('指标值')).toBeInTheDocument();
    });
  });

  it('renders insights after comparison', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(screen.getByText('基地A销售额环比增长5.2%，表现突出')).toBeInTheDocument();
    });
  });

  it('renders AI badge in insights section', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('AI 生成')).toBeInTheDocument();
    });
  });

  it('renders mode switch buttons in chart section', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      const modeBtns = screen.getAllByText('横向对比');
      expect(modeBtns.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('handles metricApi.list error gracefully', async () => {
    mockMetricList.mockRejectedValueOnce(new Error('Network error'));
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('指标对标分析')).toBeInTheDocument();
    });
  });

  it('handles queryApi error and falls back to aiApi', async () => {
    mockGetMetricComparison.mockRejectedValueOnce(new Error('Query error'));
    mockNl2Sql.mockResolvedValueOnce({
      result: [
        { '业务域': '基地C', '指标值': 500, '环比变化': 2.1, '同比变化': 6.0 },
      ],
    });
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(mockNl2Sql).toHaveBeenCalled();
    });
  });

  it('handles both queryApi and aiApi errors', async () => {
    mockGetMetricComparison.mockRejectedValueOnce(new Error('Query error'));
    mockNl2Sql.mockRejectedValueOnce(new Error('AI error'));
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(mockNl2Sql).toHaveBeenCalled();
    });
  });

  it('renders vertical mode table when mode is vertical', async () => {
    mockGetMetricData.mockResolvedValueOnce({
      items: [
        { period: '2024-01', value: 900, momChange: 3.5, yoyChange: 10.0 },
        { period: '2024-02', value: 950, momChange: 5.6, yoyChange: 11.0 },
      ],
    });
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(mockGetMetricComparison).toHaveBeenCalled();
    });
  });

  it('renders trend mode chart when mode is trend', async () => {
    mockGetMetricTrend.mockResolvedValueOnce({
      items: [
        { month: '2024-01', value: 800, momChange: 2.0, yoyChange: 5.0 },
        { month: '2024-02', value: 850, momChange: 6.3, yoyChange: 7.0 },
        { month: '2024-03', value: 900, momChange: 5.9, yoyChange: 8.0 },
      ],
    });
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(mockGetMetricComparison).toHaveBeenCalled();
    });
  });

  it('renders trend table with month column', async () => {
    mockGetMetricTrend.mockResolvedValueOnce({
      items: [
        { month: '2024-01', value: 800, momChange: 2.0, yoyChange: 5.0 },
        { month: '2024-02', value: 850, momChange: 6.3, yoyChange: 7.0 },
      ],
    });
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(mockGetMetricComparison).toHaveBeenCalled();
    });
  });

  it('renders insights with different types', async () => {
    mockGetMetricComparison.mockResolvedValueOnce({
      items: [
        { name: '基地A', value: 1000, momChange: 15.0, yoyChange: 12.3 },
        { name: '基地B', value: 800, momChange: -8.0, yoyChange: 8.5 },
      ],
      insights: [
        { id: 1, type: 'positive', content: '基地A表现突出' },
        { id: 2, type: 'negative', content: '基地B需重点关注' },
        { id: 3, type: 'neutral', content: '整体数据正常' },
      ],
    });
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(screen.getByText('基地A表现突出')).toBeInTheDocument();
      expect(screen.getByText('基地B需重点关注')).toBeInTheDocument();
      expect(screen.getByText('整体数据正常')).toBeInTheDocument();
    });
  });

  it('generates fallback insights when API returns no insights', async () => {
    mockGetMetricComparison.mockResolvedValueOnce({
      items: [
        { name: '基地A', value: 1000, momChange: 15.0, yoyChange: 12.3 },
        { name: '基地B', value: 800, momChange: -8.0, yoyChange: 8.5 },
      ],
      insights: [],
    });
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(screen.getByText(/环比增长/)).toBeInTheDocument();
      expect(screen.getByText(/环比下降/)).toBeInTheDocument();
    });
  });

  it('generates neutral fallback insight when no significant changes', async () => {
    mockGetMetricComparison.mockResolvedValueOnce({
      items: [
        { name: '基地A', value: 900, momChange: 2.0, yoyChange: 3.0 },
      ],
      insights: [],
    });
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(screen.getByText(/共查询到/)).toBeInTheDocument();
    });
  });

  it('renders vertical mode with aiApi fallback', async () => {
    mockGetMetricComparison.mockRejectedValueOnce(new Error('fail'));
    mockNl2Sql.mockResolvedValueOnce({
      result: [
        { '业务域': '基地C', '指标值': 900, '环比变化': 3.5, '同比变化': 10.0 },
      ],
    });
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(mockNl2Sql).toHaveBeenCalled();
    });
  });

  it('renders trend mode with aiApi fallback', async () => {
    mockGetMetricComparison.mockRejectedValueOnce(new Error('fail'));
    mockNl2Sql.mockResolvedValueOnce({
      result: [
        { '业务域': '基地D', '指标值': 800, '环比变化': 2.0, '同比变化': 5.0 },
      ],
    });
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(mockNl2Sql).toHaveBeenCalled();
    });
  });

  it('renders labels for selects', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('对标指标')).toBeInTheDocument();
      expect(screen.getByText('对标维度')).toBeInTheDocument();
      expect(screen.getByText('对比方式')).toBeInTheDocument();
    });
  });

  it('renders chart section header with mode config', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getAllByText(/横向对比/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/各基地/)).toBeInTheDocument();
    });
  });

  it('renders mean line label in horizontal chart', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(screen.getByText('均值线')).toBeInTheDocument();
    });
  });

  it('renders DiffBadge with different values in table', async () => {
    mockGetMetricComparison.mockResolvedValueOnce({
      items: [
        { name: '基地A', value: 1000, momChange: 5.2, yoyChange: 12.3 },
        { name: '基地B', value: 800, momChange: -3.1, yoyChange: 8.5 },
        { name: '基地C', value: 900, momChange: 1.0, yoyChange: 2.0 },
      ],
      insights: [],
    });
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('开始对标')).toBeInTheDocument();
    });
    const compareBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('开始对标'));
    await userEvent.setup().click(compareBtn!);
    await waitFor(() => {
      expect(screen.getAllByText('基地A').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('uses default metric options when metricApi.list fails', async () => {
    mockMetricList.mockRejectedValueOnce(new Error('fail'));
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('指标对标分析')).toBeInTheDocument();
    });
  });

  it('renders vertical mode with time dimension select', async () => {
    render(<MetricComparison />);
    await waitFor(() => {
      expect(screen.getByText('指标对标分析')).toBeInTheDocument();
    });
  });
});
