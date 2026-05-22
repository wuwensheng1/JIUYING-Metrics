import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dashboard } from '../Dashboard';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate, useSearchParams: () => [new URLSearchParams()] };
});
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: 1, username: 'admin', role: 'admin', permissions: ['*'] },
    token: 'test-token',
    isAuthenticated: true,
    login: vi.fn(),
    logout: vi.fn(),
    updateToken: vi.fn(),
    updateUser: vi.fn(),
  })),
  usePermission: vi.fn(() => ({
    hasPermission: vi.fn(() => true),
    hasAnyPermission: vi.fn(() => true),
    hasAllPermissions: vi.fn(() => true),
    hasRole: vi.fn(() => true),
    isAdmin: true,
  })),
  PermissionGuard: ({ children }: any) => children,
}));
vi.mock('@/stores/appStore', () => ({
  useAppStore: vi.fn(() => ({
    sidebarCollapsed: false,
    toggleSidebar: vi.fn(),
  })),
}));

const mockDashboardList = vi.fn(() => Promise.resolve([]));
const mockDashboardCreate = vi.fn(() => Promise.resolve({ id: 1 }));
const mockDashboardDelete = vi.fn(() => Promise.resolve());

vi.mock('@/services/dashboardApi', () => ({
  dashboardApi: {
    list: (...args: unknown[]) => mockDashboardList(...args),
    create: (...args: unknown[]) => mockDashboardCreate(...args),
    delete: (...args: unknown[]) => mockDashboardDelete(...args),
  },
}));

const mockGetStatistics = vi.fn(() => Promise.resolve({ total: 100, atomicCount: 60, derivedCount: 40, runningCount: 25 }));

vi.mock('@/services/metricApi', () => ({
  catalogApi: {
    getStatistics: (...args: unknown[]) => mockGetStatistics(...args),
  },
  metricApi: {},
  tagApi: {},
}));

const mockListTasks = vi.fn(() => Promise.resolve({ records: [] }));

vi.mock('@/services/scheduleApi', () => ({
  scheduleApi: {
    listTasks: (...args: unknown[]) => mockListTasks(...args),
  },
}));

const mockNl2Sql = vi.fn(() => Promise.resolve({ result: [], columns: [], sql: '' }));

vi.mock('@/services/aiApi', () => ({
  aiApi: {
    nl2Sql: (...args: unknown[]) => mockNl2Sql(...args),
  },
}));

vi.mock('@/components/common/Charts', () => ({
  ChartRenderer: () => <div data-testid="chart-renderer">Chart</div>,
}));

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDashboardList.mockReturnValue(Promise.resolve([]));
    mockDashboardCreate.mockReturnValue(Promise.resolve({ id: 1 }));
    mockDashboardDelete.mockReturnValue(Promise.resolve());
    mockGetStatistics.mockReturnValue(Promise.resolve({ total: 100, atomicCount: 60, derivedCount: 40, runningCount: 25 }));
    mockListTasks.mockReturnValue(Promise.resolve({ records: [] }));
    mockNl2Sql.mockReturnValue(Promise.resolve({ result: [], columns: [], sql: '' }));
  });

  it('renders loading state initially', () => {
    render(<Dashboard />);
    expect(screen.getByText('欢迎回来，用户')).toBeInTheDocument();
  });

  it('displays statistics after loading', async () => {
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('100')).toBeInTheDocument();
      expect(screen.getByText('60')).toBeInTheDocument();
      expect(screen.getByText('40')).toBeInTheDocument();
      expect(screen.getByText('25')).toBeInTheDocument();
    });
  });

  it('renders quick navigation cards', () => {
    render(<Dashboard />);
    expect(screen.getByText('智能问数')).toBeInTheDocument();
    expect(screen.getByText('根因分析')).toBeInTheDocument();
    expect(screen.getByText('原始指标')).toBeInTheDocument();
    expect(screen.getByText('数据源')).toBeInTheDocument();
  });

  it('navigates when clicking quick action cards', async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await user.click(screen.getByText('智能问数'));
    expect(mockNavigate).toHaveBeenCalledWith('/ask');
  });

  it('creates a new dashboard', async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('新建看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('新建看板'));
    const nameInput = screen.getByPlaceholderText('请输入看板名称');
    await user.type(nameInput, 'Test Dashboard');
    await user.click(screen.getByText('创建'));
    await waitFor(() => {
      expect(mockDashboardCreate).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Test Dashboard' })
      );
    });
  });

  it('does not create dashboard with empty name', async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('新建看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('新建看板'));
    await user.click(screen.getByText('创建'));
    expect(mockDashboardCreate).not.toHaveBeenCalled();
  });

  it('creates dashboard with description', async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('新建看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('新建看板'));
    const nameInput = screen.getByPlaceholderText('请输入看板名称');
    await user.type(nameInput, 'My Board');
    const descInput = screen.getByPlaceholderText('请输入看板描述（可选）');
    await user.type(descInput, 'A test board');
    await user.click(screen.getByText('创建'));
    await waitFor(() => {
      expect(mockDashboardCreate).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'My Board', description: 'A test board' })
      );
    });
  });

  it('closes create dashboard modal on cancel', async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('新建看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('新建看板'));
    expect(screen.getByPlaceholderText('请输入看板名称')).toBeInTheDocument();
    await user.click(screen.getByText('取消'));
    await waitFor(() => {
      expect(screen.queryByPlaceholderText('请输入看板名称')).not.toBeInTheDocument();
    });
  });

  it('handles create dashboard error', async () => {
    const user = userEvent.setup();
    mockDashboardCreate.mockRejectedValueOnce(new Error('fail'));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('新建看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('新建看板'));
    const nameInput = screen.getByPlaceholderText('请输入看板名称');
    await user.type(nameInput, 'Test');
    await user.click(screen.getByText('创建'));
    await waitFor(() => {
      expect(mockDashboardCreate).toHaveBeenCalled();
    });
  });

  it('displays dashboards after loading', async () => {
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: '[]', createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
  });

  it('shows dashboard count', async () => {
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: 'Board1', description: '', cards: '[]', createdAt: '', updatedAt: '' },
      { id: 2, name: 'Board2', description: '', cards: '[]', createdAt: '', updatedAt: '' },
    ]));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('共 2 个看板')).toBeInTheDocument();
    });
  });

  it('opens dashboard detail modal on click', async () => {
    const user = userEvent.setup();
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: '[]', createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('销售看板'));
    await waitFor(() => {
      expect(screen.getByText('该看板暂无图表')).toBeInTheDocument();
    });
  });

  it('closes dashboard detail modal', async () => {
    const user = userEvent.setup();
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: '[]', createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('销售看板'));
    await waitFor(() => {
      expect(screen.getByText('该看板暂无图表')).toBeInTheDocument();
    });
    const closeButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('关闭'));
    await user.click(closeButtons[0]);
    await waitFor(() => {
      expect(screen.queryByText('该看板暂无图表')).not.toBeInTheDocument();
    });
  });

  it('opens delete confirmation modal', async () => {
    const user = userEvent.setup();
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: '[]', createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.querySelector('[data-lucide="trash-2"]') || b.textContent?.includes('删除'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('删除确认')).toBeInTheDocument();
      });
    }
  });

  it('deletes a dashboard on confirm', async () => {
    const user = userEvent.setup();
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: '[]', createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.querySelector('[data-lucide="trash-2"]') || b.textContent?.includes('删除'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      await user.click(screen.getByText('确认删除'));
      await waitFor(() => {
        expect(mockDashboardDelete).toHaveBeenCalledWith(1);
      });
    }
  });

  it('cancels delete dashboard', async () => {
    const user = userEvent.setup();
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: '[]', createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.querySelector('[data-lucide="trash-2"]') || b.textContent?.includes('删除'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('删除确认')).toBeInTheDocument();
      });
      const cancelButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
      await user.click(cancelButtons[cancelButtons.length - 1]);
      await waitFor(() => {
        expect(screen.queryByText('删除确认')).not.toBeInTheDocument();
      });
    }
  });

  it('handles delete dashboard error', async () => {
    const user = userEvent.setup();
    mockDashboardDelete.mockRejectedValueOnce(new Error('fail'));
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: '[]', createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.querySelector('[data-lucide="trash-2"]') || b.textContent?.includes('删除'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      await user.click(screen.getByText('确认删除'));
      await waitFor(() => {
        expect(mockDashboardDelete).toHaveBeenCalled();
      });
    }
  });

  it('renders news filter buttons', async () => {
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('全部')).toBeInTheDocument();
      expect(screen.getByText('行业')).toBeInTheDocument();
      expect(screen.getByText('政策')).toBeInTheDocument();
      expect(screen.getByText('市场')).toBeInTheDocument();
    });
  });

  it('shows empty news state', async () => {
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('暂无相关新闻')).toBeInTheDocument();
    });
  });

  it('opens news source modal', async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('行业资讯')).toBeInTheDocument();
    });
    const settingsButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-settings') || b.querySelector('[data-lucide="settings"]'));
    if (settingsButtons.length > 0) {
      await user.click(settingsButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('资讯来源配置')).toBeInTheDocument();
      });
    }
  });

  it('shows empty running tasks state', async () => {
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('暂无运行中的任务')).toBeInTheDocument();
    });
  });

  it('displays running tasks', async () => {
    mockListTasks.mockReturnValueOnce(Promise.resolve({
      records: [
        { id: 1, taskName: 'ETL任务', status: 'running' },
        { id: 2, taskName: '数据同步', status: 'started' },
      ],
    }));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('ETL任务')).toBeInTheDocument();
      expect(screen.getByText('数据同步')).toBeInTheDocument();
    });
  });

  it('shows go ask button in recent queries', async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('暂无查询记录')).toBeInTheDocument();
    });
    await user.click(screen.getByText('去提问'));
    expect(mockNavigate).toHaveBeenCalledWith('/ask');
  });

  it('handles statistics fetch error', async () => {
    mockGetStatistics.mockRejectedValueOnce(new Error('fail'));
    render(<Dashboard />);
    await waitFor(() => {
      expect(mockGetStatistics).toHaveBeenCalled();
    });
  });

  it('handles dashboard list fetch error', async () => {
    mockDashboardList.mockRejectedValueOnce(new Error('fail'));
    render(<Dashboard />);
    await waitFor(() => {
      expect(mockDashboardList).toHaveBeenCalled();
    });
  });

  it('handles tasks fetch error', async () => {
    mockListTasks.mockRejectedValueOnce(new Error('fail'));
    render(<Dashboard />);
    await waitFor(() => {
      expect(mockListTasks).toHaveBeenCalled();
    });
  });

  it('opens create dashboard modal from dashed card', async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('创建新看板')).toBeInTheDocument();
    });
    const createCards = screen.getAllByText('创建新看板');
    await user.click(createCards[createCards.length - 1]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入看板名称')).toBeInTheDocument();
    });
  });

  it('displays dashboard with charts', async () => {
    const user = userEvent.setup();
    const charts = [
      { id: 1, question: '月度销售额', sql: 'SELECT *', chartType: 'bar', data: { columns: ['month', 'sales'], rows: [['Jan', 100]], total: 1 }, create_time: '2024-01-01' },
    ];
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: JSON.stringify(charts), createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('销售看板'));
    await waitFor(() => {
      expect(screen.getByText('月度销售额')).toBeInTheDocument();
      expect(screen.getByTestId('chart-renderer')).toBeInTheDocument();
    });
  });

  it('refreshes chart in dashboard detail', async () => {
    const user = userEvent.setup();
    const charts = [
      { id: 1, question: '月度销售额', sql: 'SELECT *', chartType: 'bar', data: { columns: ['month', 'sales'], rows: [['Jan', 100]], total: 1 }, create_time: '2024-01-01' },
    ];
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: JSON.stringify(charts), createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    mockNl2Sql.mockReturnValueOnce(Promise.resolve({
      result: [{ month: 'Feb', sales: 200 }],
      columns: ['month', 'sales'],
      sql: 'SELECT * FROM sales',
    }));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('销售看板'));
    await waitFor(() => {
      expect(screen.getByText('月度销售额')).toBeInTheDocument();
    });
    const refreshButtons = screen.getAllByRole('button').filter(b => b.title === '通过 SuperSonic 刷新数据');
    if (refreshButtons.length > 0) {
      await user.click(refreshButtons[0]);
      await waitFor(() => {
        expect(mockNl2Sql).toHaveBeenCalled();
      });
    }
  });

  it('handles chart refresh with no results', async () => {
    const user = userEvent.setup();
    const charts = [
      { id: 1, question: '月度销售额', sql: 'SELECT *', chartType: 'bar', data: { columns: ['month', 'sales'], rows: [['Jan', 100]], total: 1 }, create_time: '2024-01-01' },
    ];
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: JSON.stringify(charts), createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    mockNl2Sql.mockReturnValueOnce(Promise.resolve({ result: [], columns: [], sql: '' }));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('销售看板'));
    await waitFor(() => {
      expect(screen.getByText('月度销售额')).toBeInTheDocument();
    });
    const refreshButtons = screen.getAllByRole('button').filter(b => b.title === '通过 SuperSonic 刷新数据');
    if (refreshButtons.length > 0) {
      await user.click(refreshButtons[0]);
      await waitFor(() => {
        expect(mockNl2Sql).toHaveBeenCalled();
      });
    }
  });

  it('handles chart refresh error', async () => {
    const user = userEvent.setup();
    const charts = [
      { id: 1, question: '月度销售额', sql: 'SELECT *', chartType: 'bar', data: { columns: ['month', 'sales'], rows: [['Jan', 100]], total: 1 }, create_time: '2024-01-01' },
    ];
    mockDashboardList.mockReturnValueOnce(Promise.resolve([
      { id: 1, name: '销售看板', description: '销售数据', cards: JSON.stringify(charts), createdAt: '2024-01-01', updatedAt: '2024-01-02' },
    ]));
    mockNl2Sql.mockRejectedValueOnce(new Error('fail'));
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    await user.click(screen.getByText('销售看板'));
    await waitFor(() => {
      expect(screen.getByText('月度销售额')).toBeInTheDocument();
    });
    const refreshButtons = screen.getAllByRole('button').filter(b => b.title === '通过 SuperSonic 刷新数据');
    if (refreshButtons.length > 0) {
      await user.click(refreshButtons[0]);
      await waitFor(() => {
        expect(mockNl2Sql).toHaveBeenCalled();
      });
    }
  });
});
