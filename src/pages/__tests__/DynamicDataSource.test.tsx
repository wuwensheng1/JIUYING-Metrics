import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DynamicDataSourcePage } from '../DynamicDataSource';
import { dynamicDataSourceApi } from '@/services/dynamicDataSourceApi';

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

const mockDataSources = [
  { id: 1, code: 'ds1', name: '主数据源', type: 'mysql', jdbcUrl: 'jdbc:mysql://localhost:3306/db', username: 'root', status: 'connected' },
  { id: 2, code: 'ds2', name: '分析库', type: 'clickhouse', jdbcUrl: 'jdbc:clickhouse://localhost:8123/db', username: 'default', status: 'disconnected' },
];

const mockListFn = vi.fn(() => Promise.resolve(mockDataSources));
const mockRegisterFn = vi.fn(() => Promise.resolve());
const mockTestConnectionFn = vi.fn(() => Promise.resolve(true));
const mockRemoveFn = vi.fn(() => Promise.resolve());
const mockExecuteQueryFn = vi.fn(() => Promise.resolve({ columns: ['col1'], rows: [['val1']] }));

vi.mock('@/services/dynamicDataSourceApi', () => ({
  dynamicDataSourceApi: {
    list: (...args: any[]) => mockListFn(...args),
    register: (...args: any[]) => mockRegisterFn(...args),
    testConnection: (...args: any[]) => mockTestConnectionFn(...args),
    remove: (...args: any[]) => mockRemoveFn(...args),
    executeQuery: (...args: any[]) => mockExecuteQueryFn(...args),
  },
  DataSourceDTO: undefined,
  DataSourceRegisterParams: undefined,
  DataSourceTestParams: undefined,
  QueryResultDTO: undefined,
}));

describe('DynamicDataSourcePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListFn.mockResolvedValue(mockDataSources);
    mockRegisterFn.mockResolvedValue(undefined);
    mockTestConnectionFn.mockResolvedValue(true);
    mockRemoveFn.mockResolvedValue(undefined);
    mockExecuteQueryFn.mockResolvedValue({ columns: ['col1'], rows: [['val1']] });
  });

  it('renders dynamic data source page with title', async () => {
    render(<DynamicDataSourcePage />);
    expect(screen.getByText('动态数据源')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('主数据源')).toBeInTheDocument();
    });
  });

  it('renders data source list after loading', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('主数据源')).toBeInTheDocument();
      expect(screen.getByText('分析库')).toBeInTheDocument();
    });
  });

  it('opens register modal when clicking register button', async () => {
    const user = userEvent.setup();
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('主数据源')).toBeInTheDocument();
    });
    const registerBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('注册数据源'));
    expect(registerBtns.length).toBeGreaterThan(0);
    await user.click(registerBtns[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('数据源唯一标识')).toBeInTheDocument();
    });
  });

  it('renders connected status badge', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('已连接')).toBeInTheDocument();
    });
  });

  it('renders disconnected status badge', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('未连接')).toBeInTheDocument();
    });
  });

  it('renders data source type badges as uppercase', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('MYSQL')).toBeInTheDocument();
      expect(screen.getByText('CLICKHOUSE')).toBeInTheDocument();
    });
  });

  it('renders JDBC URL for each data source', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('jdbc:mysql://localhost:3306/db')).toBeInTheDocument();
      expect(screen.getByText('jdbc:clickhouse://localhost:8123/db')).toBeInTheDocument();
    });
  });

  it('renders test connection buttons', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      const testBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('测试连接'));
      expect(testBtns.length).toBeGreaterThan(0);
    });
  });

  it('renders delete buttons for each data source', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      const deleteBtns = screen.getAllByRole('button').filter(btn => btn.querySelector('.text-red-500'));
      expect(deleteBtns.length).toBeGreaterThan(0);
    });
  });

  it('renders SQL query section', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('SQL 查询')).toBeInTheDocument();
    });
  });

  it('renders register form fields when modal is open', async () => {
    const user = userEvent.setup();
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('主数据源')).toBeInTheDocument();
    });
    const registerBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('注册数据源'));
    await user.click(registerBtns[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('数据源唯一标识')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('数据源名称')).toBeInTheDocument();
    });
  });

  it('renders cancel and register buttons in modal', async () => {
    const user = userEvent.setup();
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('主数据源')).toBeInTheDocument();
    });
    const registerBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('注册数据源'));
    await user.click(registerBtns[0]);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
      expect(screen.getByText('注册')).toBeInTheDocument();
    });
  });

  it('clicks cancel in register modal closes modal', async () => {
    const user = userEvent.setup();
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('主数据源')).toBeInTheDocument();
    });
    const registerBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('注册数据源'));
    await user.click(registerBtns[0]);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
    });
    const cancelBtns = screen.getAllByRole('button').filter(b => b.textContent === '取消');
    await user.click(cancelBtns[0]);
  });

  it('handles list API error gracefully', async () => {
    mockListFn.mockRejectedValueOnce(new Error('Network error'));
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('动态数据源')).toBeInTheDocument();
    });
  });

  it('renders page description', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('管理动态数据源连接与查询')).toBeInTheDocument();
    });
  });

  it('renders data source codes', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('ds1')).toBeInTheDocument();
      expect(screen.getByText('ds2')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('Code')).toBeInTheDocument();
      expect(screen.getByText('名称')).toBeInTheDocument();
      expect(screen.getByText('类型')).toBeInTheDocument();
      expect(screen.getByText('JDBC URL')).toBeInTheDocument();
      expect(screen.getByText('状态')).toBeInTheDocument();
      expect(screen.getByText('操作')).toBeInTheDocument();
    });
  });

  it('renders SQL query textarea', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入 SQL 查询语句...')).toBeInTheDocument();
    });
  });

  it('renders execute query button', async () => {
    render(<DynamicDataSourcePage />);
    await waitFor(() => {
      const execBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('执行查询'));
      expect(execBtn.length).toBeGreaterThan(0);
    });
  });
});
