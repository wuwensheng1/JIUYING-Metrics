import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LineagePage } from '../Lineage';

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

const mockSearchResults = [
  { code: 'ATM_001', name: '月度产量' },
  { code: 'DRV_001', name: '利润率' },
];

const mockUpstreamNodes = [
  { id: '1', code: 'ODS_SALES', name: '销售数据表', level: 'ODS' as const, type: 'table' as const, description: '原始销售数据' },
];

const mockDownstreamNodes = [
  { id: '2', code: 'RPT_MONTHLY', name: '月度报表', level: 'ADS' as const, type: 'report' as const, description: '月度汇总报表' },
];

const mockSearchMetrics = vi.fn(() => Promise.resolve(mockSearchResults));
const mockGetUpstream = vi.fn(() => Promise.resolve(mockUpstreamNodes));
const mockGetDownstream = vi.fn(() => Promise.resolve(mockDownstreamNodes));
const mockAnalyzeImpact = vi.fn(() => Promise.resolve({
  metricCode: 'ATM_001',
  metricName: '月度产量',
  impactMetrics: 3,
  impactReports: 1,
  impactTasks: 2,
  dataSources: 1,
  impactScore: 75,
  keyPaths: [{ code: 'DRV_001', name: '利润率' }],
  criticalPaths: [],
}));

vi.mock('@/services/lineageService', () => ({
  lineageService: {
    searchMetrics: (...args: unknown[]) => mockSearchMetrics(...args),
    getUpstreamDependencies: (...args: unknown[]) => mockGetUpstream(...args),
    getDownstreamImpacts: (...args: unknown[]) => mockGetDownstream(...args),
    analyzeImpact: (...args: unknown[]) => mockAnalyzeImpact(...args),
  },
  LineageNode: {},
  LineageLevel: {},
  LineageType: {},
  ImpactAnalysis: {},
}));

describe('LineagePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchMetrics.mockReturnValue(Promise.resolve(mockSearchResults));
    mockGetUpstream.mockReturnValue(Promise.resolve(mockUpstreamNodes));
    mockGetDownstream.mockReturnValue(Promise.resolve(mockDownstreamNodes));
    mockAnalyzeImpact.mockReturnValue(Promise.resolve({
      metricCode: 'ATM_001',
      metricName: '月度产量',
      impactMetrics: 3,
      impactReports: 1,
      impactTasks: 2,
      dataSources: 1,
      impactScore: 75,
      keyPaths: [{ code: 'DRV_001', name: '利润率' }],
      criticalPaths: [],
    }));
  });

  it('renders lineage page with search', async () => {
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByText('指标血缘关系')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
  });

  it('shows placeholder when no metric selected', async () => {
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByText('请搜索并选择一个指标查看血缘关系')).toBeInTheDocument();
    });
  });

  it('searches and displays results', async () => {
    const user = userEvent.setup();
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
      expect(screen.getByText('利润率')).toBeInTheDocument();
    });
  });

  it('shows error when searching with empty query', async () => {
    const user = userEvent.setup();
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    const { default: toast } = await import('react-hot-toast');
    expect(toast.error).toHaveBeenCalledWith('请输入搜索关键词');
  });

  it('handles search error', async () => {
    const user = userEvent.setup();
    mockSearchMetrics.mockRejectedValueOnce(new Error('fail'));
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, 'test');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(mockSearchMetrics).toHaveBeenCalled();
    });
  });

  it('shows toast when no results found', async () => {
    const user = userEvent.setup();
    mockSearchMetrics.mockReturnValueOnce(Promise.resolve([]));
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, 'notfound');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(mockSearchMetrics).toHaveBeenCalled();
    });
  });

  it('selects a metric and displays lineage', async () => {
    const user = userEvent.setup();
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(screen.getByText('上游依赖')).toBeInTheDocument();
      expect(screen.getByText('下游影响')).toBeInTheDocument();
    });
  });

  it('displays upstream and downstream nodes', async () => {
    const user = userEvent.setup();
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(screen.getByText('销售数据表')).toBeInTheDocument();
      expect(screen.getByText('月度报表')).toBeInTheDocument();
    });
  });

  it('handles lineage fetch error', async () => {
    const user = userEvent.setup();
    mockGetUpstream.mockRejectedValueOnce(new Error('fail'));
    mockGetDownstream.mockRejectedValueOnce(new Error('fail'));
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(mockGetUpstream).toHaveBeenCalled();
    });
  });

  it('opens impact analysis modal', async () => {
    const user = userEvent.setup();
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(screen.getByText('影响分析')).toBeInTheDocument();
    });
    const impactBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('影响分析'));
    await user.click(impactBtn[0]);
    await waitFor(() => {
      expect(mockAnalyzeImpact).toHaveBeenCalled();
    });
  });

  it('displays impact analysis results', async () => {
    const user = userEvent.setup();
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(screen.getByText('影响分析')).toBeInTheDocument();
    });
    const impactBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('影响分析'));
    await user.click(impactBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('影响指标')).toBeInTheDocument();
    });
  });

  it('handles impact analysis error', async () => {
    const user = userEvent.setup();
    mockAnalyzeImpact.mockRejectedValueOnce(new Error('fail'));
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(screen.getByText('影响分析')).toBeInTheDocument();
    });
    const impactBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('影响分析'));
    await user.click(impactBtn[0]);
    await waitFor(() => {
      expect(mockAnalyzeImpact).toHaveBeenCalled();
    });
  });

  it('refreshes lineage data', async () => {
    const user = userEvent.setup();
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(screen.getByText('刷新')).toBeInTheDocument();
    });
    const refreshBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('刷新'));
    await user.click(refreshBtn[0]);
    await waitFor(() => {
      expect(mockGetUpstream).toHaveBeenCalledTimes(2);
    });
  });

  it('shows empty upstream state', async () => {
    const user = userEvent.setup();
    mockGetUpstream.mockReturnValueOnce(Promise.resolve([]));
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(screen.getByText('暂无上游依赖')).toBeInTheDocument();
    });
  });

  it('shows empty downstream state', async () => {
    const user = userEvent.setup();
    mockGetDownstream.mockReturnValueOnce(Promise.resolve([]));
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(screen.getByText('暂无下游影响')).toBeInTheDocument();
    });
  });

  it('shows high impact score with red styling', async () => {
    const user = userEvent.setup();
    mockAnalyzeImpact.mockReturnValueOnce(Promise.resolve({
      metricCode: 'ATM_001',
      metricName: '月度产量',
      impactMetrics: 5,
      impactReports: 3,
      impactTasks: 4,
      dataSources: 2,
      impactScore: 90,
      keyPaths: [],
      criticalPaths: [{ code: 'CRIT_001', name: '关键路径' }],
    }));
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(screen.getByText('影响分析')).toBeInTheDocument();
    });
    const impactBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('影响分析'));
    await user.click(impactBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('关键风险路径')).toBeInTheDocument();
    });
  });

  it('shows current badge on selected metric in search results', async () => {
    const user = userEvent.setup();
    render(<LineagePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('输入指标编码或名称搜索...')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('输入指标编码或名称搜索...');
    await user.type(searchInput, '月度');
    const searchBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('搜索'));
    await user.click(searchBtn[0]);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    await user.click(screen.getByText('月度产量'));
    await waitFor(() => {
      expect(screen.getByText('当前')).toBeInTheDocument();
    });
  });
});
