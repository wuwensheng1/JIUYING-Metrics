import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricsMarket } from '../MetricsMarket';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate, useSearchParams: () => [new URLSearchParams()] };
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

const mockMetricsData = {
  records: [
    { id: 1, metricCode: 'FIN_001', metricName: '月度营收', metricType: 'atomic', businessDomain: 'finance', category: '财务', description: '月度营收指标', viewCount: 200, subscribeCount: 15, rating: 4.5, ratingCount: 10, businessOwner: '张三', tagNames: ['核心指标'], status: 1 },
    { id: 2, metricCode: 'USR_001', metricName: '活跃用户数', metricType: 'atomic', businessDomain: 'user', category: '用户', description: '日活用户数', viewCount: 150, subscribeCount: 8, rating: 3.8, ratingCount: 5, businessOwner: '李四', tagNames: ['运营指标'], status: 1 },
  ],
};

const mockMetricList = vi.fn(() => Promise.resolve(mockMetricsData));
const mockSubscribe = vi.fn(() => Promise.resolve());
const mockGetMyRatings = vi.fn(() => Promise.resolve([]));
const mockSubmitRating = vi.fn(() => Promise.resolve());

vi.mock('@/services/metricApi', () => ({
  metricApi: {
    list: (...args: unknown[]) => mockMetricList(...args),
    subscribe: (...args: unknown[]) => mockSubscribe(...args),
    getMyRatings: (...args: unknown[]) => mockGetMyRatings(...args),
    submitRating: (...args: unknown[]) => mockSubmitRating(...args),
  },
  catalogApi: {},
}));

const mockListMyApplies = vi.fn(() => Promise.resolve({ records: [] }));

vi.mock('@/services/metricApplyApi', () => ({
  metricApplyApi: {
    listMyApplies: (...args: unknown[]) => mockListMyApplies(...args),
  },
}));

describe('MetricsMarket', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMetricList.mockReturnValue(Promise.resolve(mockMetricsData));
    mockSubscribe.mockReturnValue(Promise.resolve());
    mockGetMyRatings.mockReturnValue(Promise.resolve([]));
    mockSubmitRating.mockReturnValue(Promise.resolve());
    mockListMyApplies.mockReturnValue(Promise.resolve({ records: [] }));
  });

  it('renders metrics market page', async () => {
    render(<MetricsMarket />);
    await waitFor(() => {
      const elements = screen.getAllByText('指标市场');
      expect(elements.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders market metrics', async () => {
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('月度营收').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('活跃用户数').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders search input', async () => {
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索指标名称或编码...')).toBeInTheDocument();
    });
  });

  it('renders tab buttons', async () => {
    render(<MetricsMarket />);
    await waitFor(() => {
      const marketTab = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('指标市场'));
      expect(marketTab.length).toBeGreaterThan(0);
    });
  });

  it('renders hot metrics section', async () => {
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getByText('热门指标')).toBeInTheDocument();
    });
  });

  it('renders business domain section', async () => {
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getByText('业务域分类')).toBeInTheDocument();
    });
  });

  it('switches to applied tab', async () => {
    const user = userEvent.setup();
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('指标市场').length).toBeGreaterThanOrEqual(1);
    });
    const appliedTab = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('我的申请'));
    await user.click(appliedTab[0]);
    await waitFor(() => {
      expect(screen.getByText('我的已申请指标')).toBeInTheDocument();
    });
  });

  it('shows empty applied metrics state', async () => {
    const user = userEvent.setup();
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('指标市场').length).toBeGreaterThanOrEqual(1);
    });
    const appliedTab = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('我的申请'));
    await user.click(appliedTab[0]);
    await waitFor(() => {
      expect(screen.getByText('暂无申请记录')).toBeInTheDocument();
    });
  });

  it('switches to ratings tab', async () => {
    const user = userEvent.setup();
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('指标市场').length).toBeGreaterThanOrEqual(1);
    });
    const ratingsTab = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('我的评价'));
    await user.click(ratingsTab[0]);
    await waitFor(() => {
      expect(screen.getByText('暂无评价记录')).toBeInTheDocument();
    });
  });

  it('shows empty ratings state', async () => {
    const user = userEvent.setup();
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('指标市场').length).toBeGreaterThanOrEqual(1);
    });
    const ratingsTab = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('我的评价'));
    await user.click(ratingsTab[0]);
    await waitFor(() => {
      expect(screen.getByText('暂无评价记录')).toBeInTheDocument();
    });
  });

  it('filters metrics by search keyword', async () => {
    const user = userEvent.setup();
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('月度营收').length).toBeGreaterThanOrEqual(1);
    });
    const searchInput = screen.getByPlaceholderText('搜索指标名称或编码...');
    await user.type(searchInput, '月度');
    await waitFor(() => {
      expect(screen.getAllByText('月度营收').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('shows no results when search matches nothing', async () => {
    const user = userEvent.setup();
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('月度营收').length).toBeGreaterThanOrEqual(1);
    });
    const searchInput = screen.getByPlaceholderText('搜索指标名称或编码...');
    await user.type(searchInput, 'nonexistent');
    await waitFor(() => {
      expect(screen.getByText('未找到匹配的指标')).toBeInTheDocument();
    });
  });

  it('opens metric detail modal on click', async () => {
    const user = userEvent.setup();
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('月度营收').length).toBeGreaterThanOrEqual(1);
    });
    const metricCards = screen.getAllByText('月度营收');
    await user.click(metricCards[0]);
    await waitFor(() => {
      expect(screen.getByText('指标详情')).toBeInTheDocument();
    });
  });

  it('handles metric list fetch error', async () => {
    mockMetricList.mockRejectedValueOnce(new Error('fail'));
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(mockMetricList).toHaveBeenCalled();
    });
  });

  it('handles applied metrics fetch error', async () => {
    const user = userEvent.setup();
    mockListMyApplies.mockRejectedValueOnce(new Error('fail'));
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('指标市场').length).toBeGreaterThanOrEqual(1);
    });
    const appliedTab = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('我的申请'));
    await user.click(appliedTab[0]);
    await waitFor(() => {
      expect(mockListMyApplies).toHaveBeenCalled();
    });
  });

  it('handles ratings fetch error', async () => {
    const user = userEvent.setup();
    mockGetMyRatings.mockRejectedValueOnce(new Error('fail'));
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('指标市场').length).toBeGreaterThanOrEqual(1);
    });
    const ratingsTab = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('我的评价'));
    await user.click(ratingsTab[0]);
    await waitFor(() => {
      expect(mockGetMyRatings).toHaveBeenCalled();
    });
  });

  it('displays metric tags', async () => {
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
  });

  it('displays domain labels', async () => {
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getByText('财务域')).toBeInTheDocument();
    });
  });

  it('renders restricted access level badge', async () => {
    mockMetricList.mockReturnValueOnce(Promise.resolve({
      records: [
        { id: 3, metricCode: 'SEC_001', metricName: '敏感数据', metricType: 'atomic', businessDomain: 'finance', category: '财务', description: '敏感数据指标', viewCount: 10, subscribeCount: 0, rating: 0, ratingCount: 0, businessOwner: '', tagNames: [], status: 0 },
      ],
    }));
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getByText('受限')).toBeInTheDocument();
    });
  });

  it('renders public access level badge', async () => {
    render(<MetricsMarket />);
    await waitFor(() => {
      expect(screen.getAllByText('公开').length).toBeGreaterThanOrEqual(1);
    });
  });
});
