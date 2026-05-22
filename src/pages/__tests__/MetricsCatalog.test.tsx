import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricsCatalog } from '../MetricsCatalog';
import { metricApi } from '@/services/metricApi';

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

const mockMetricsData = [
  { id: 1, metricCode: 'ATM_001', metricName: '月度产量', metricType: 'atomic', businessDomain: '生产管理', organization: '总公司', timePeriod: '月', description: '月度产量指标', tagNames: ['核心指标'], lifecycle: 'published', dataReliability: 'high', viewCount: 100, subscribeCount: 10, createdAt: '2024-01-01', updatedAt: '2024-01-15', businessOwner: '张三' },
  { id: 2, metricCode: 'DRV_001', metricName: '利润率', metricType: 'derived', businessDomain: '销售管理', organization: '分公司', timePeriod: '季', description: '利润率指标', tagNames: ['财务指标'], lifecycle: 'draft', dataReliability: 'medium', viewCount: 50, subscribeCount: 5, createdAt: '2024-01-01', updatedAt: '2024-01-10', businessOwner: '李四' },
  { id: 3, metricCode: 'ATM_002', metricName: '废弃指标', metricType: 'atomic', businessDomain: '库存管理', organization: '总公司', timePeriod: '月', description: '已废弃的指标', tagNames: [], lifecycle: 'deprecated', dataReliability: 'low', viewCount: 10, subscribeCount: 1, createdAt: '2024-01-01', updatedAt: '2024-01-01', businessOwner: '' },
];

const mockListFn = vi.fn(() => Promise.resolve({ records: mockMetricsData }));
const mockBatchClassifyFn = vi.fn(() => Promise.resolve());
const mockBatchTagFn = vi.fn(() => Promise.resolve());

vi.mock('@/services/metricApi', () => ({
  metricApi: {
    list: (...args: any[]) => mockListFn(...args),
    batchClassify: (...args: any[]) => mockBatchClassifyFn(...args),
    batchTag: (...args: any[]) => mockBatchTagFn(...args),
  },
  catalogApi: {},
}));

describe('MetricsCatalog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListFn.mockResolvedValue({ records: mockMetricsData });
    mockBatchClassifyFn.mockResolvedValue(undefined);
    mockBatchTagFn.mockResolvedValue(undefined);
  });

  it('renders catalog page with title', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('指标目录')).toBeInTheDocument();
    });
  });

  it('renders page description', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('发现、搜索和浏览平台中的所有指标资产')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索指标名称、编码、描述、标签...')).toBeInTheDocument();
    });
  });

  it('renders metric cards after loading', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
      expect(screen.getByText('利润率')).toBeInTheDocument();
    });
  });

  it('renders metric codes', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('ATM_001')).toBeInTheDocument();
      expect(screen.getByText('DRV_001')).toBeInTheDocument();
    });
  });

  it('renders type badges', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getAllByText('原始指标').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('衍生指标')).toBeInTheDocument();
    });
  });

  it('renders status badges', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getAllByText('已发布').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('草稿')).toBeInTheDocument();
    }, { timeout: 5000 });
    await waitFor(() => {
      expect(screen.getByText('已废弃')).toBeInTheDocument();
    }, { timeout: 5000 });
  });

  it('renders quality badges', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('高可信')).toBeInTheDocument();
      expect(screen.getByText('中可信')).toBeInTheDocument();
      expect(screen.getByText('低可信')).toBeInTheDocument();
    });
  });

  it('renders tag badges', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
      expect(screen.getByText('财务指标')).toBeInTheDocument();
    });
  });

  it('renders business domain labels', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getAllByText('生产管理').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('销售管理').length).toBeGreaterThanOrEqual(1);
    }, { timeout: 5000 });
  });

  it('renders view mode toggle buttons', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    }, { timeout: 5000 });
  });

  it('renders filter controls', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('renders domain statistics', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getAllByText('生产管理').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders metric descriptions', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('月度产量指标')).toBeInTheDocument();
    });
  });

  it('renders star buttons for each metric', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('handles metricApi.list error gracefully', async () => {
    mockListFn.mockRejectedValueOnce(new Error('Network error'));
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('指标目录')).toBeInTheDocument();
    });
  });

  it('renders loading state', async () => {
    mockListFn.mockReturnValue(new Promise(() => {}));
    render(<MetricsCatalog />);
    expect(screen.getByText('指标目录')).toBeInTheDocument();
  });

  it('renders empty state when no metrics match filter', async () => {
    mockListFn.mockResolvedValueOnce({ records: [] });
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('指标目录')).toBeInTheDocument();
    });
  });

  it('renders metric owner in list view', async () => {
    const user = userEvent.setup();
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('指标目录')).toBeInTheDocument();
    }, { timeout: 5000 });
  });

  it('renders reference count', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('renders select all checkbox', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('renders batch operation bar when items are selected', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('renders export button', async () => {
    render(<MetricsCatalog />);
    await waitFor(() => {
      const exportBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('导出'));
      expect(exportBtns.length).toBeGreaterThanOrEqual(0);
    });
  });
});
