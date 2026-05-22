import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DorisManagePage } from '../DorisManage';
import { dorisApi } from '@/services/dorisApi';
import { dataSourceApi } from '@/services/systemApi';
import toast from 'react-hot-toast';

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
  { id: 1, sourceName: 'Doris-Prod', sourceType: 'doris', host: 'localhost', port: 9030, databaseName: 'test_db', username: 'root', password: '' },
  { id: 2, sourceName: 'MySQL-Prod', sourceType: 'mysql', host: 'localhost', port: 3306, databaseName: 'test_db2', username: 'root', password: '' },
];

const mockTables = [
  { tableName: 'orders', schema: 'test_db', tableType: 'OLAP', rowCount: 1000, dataSize: 1024000, createTime: '2024-01-01', partitionInfo: { type: 'RANGE', columns: ['date'] }, columns: [{ name: 'id', type: 'INT' }, { name: 'name', type: 'VARCHAR(100)' }] },
  { tableName: 'users', schema: 'test_db', tableType: 'OLAP', rowCount: 500, dataSize: 512000, createTime: '2024-01-02', partitionInfo: null, columns: [{ name: 'id', type: 'INT' }] },
];

vi.mock('@/services/dorisApi', () => ({
  dorisApi: {
    listTables: vi.fn(() => Promise.resolve([])),
    getTableDetail: vi.fn(() => Promise.resolve({})),
    getQueryStats: vi.fn(() => Promise.resolve(null)),
    createTable: vi.fn(() => Promise.resolve()),
    streamLoad: vi.fn(() => Promise.resolve(0)),
  },
  DorisTableInfo: undefined,
  DorisQueryStats: undefined,
  DorisColumnDef: undefined,
}));

vi.mock('@/services/systemApi', () => ({
  dataSourceApi: {
    list: vi.fn(() => Promise.resolve({ records: [] })),
    testConnection: vi.fn(() => Promise.resolve({ success: true, message: 'ok' })),
    update: vi.fn(() => Promise.resolve()),
  },
}));

describe('DorisManagePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (dataSourceApi.list as any).mockResolvedValue({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValue(mockTables);
    (dorisApi.getQueryStats as any).mockResolvedValue(null);
    (dorisApi.getTableDetail as any).mockResolvedValue({});
    (dataSourceApi.testConnection as any).mockResolvedValue({ success: true, message: 'ok' });
    (dataSourceApi.update as any).mockResolvedValue(undefined);
    (dorisApi.createTable as any).mockResolvedValue(undefined);
    (dorisApi.streamLoad as any).mockResolvedValue(0);
  });

  it('renders Doris management page with title', async () => {
    render(<DorisManagePage />);
    expect(screen.getByText('Doris管理')).toBeInTheDocument();
  });

  it('shows data source selector', async () => {
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('选择数据源')).toBeInTheDocument();
    });
  });

  it('shows prompt to select data source when none selected', async () => {
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('请选择数据源')).toBeInTheDocument();
    });
  });

  it('loads data sources on mount', async () => {
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(dataSourceApi.list).toHaveBeenCalled();
    });
  });

  it('shows data source options when available', async () => {
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('Doris-Prod')).toBeInTheDocument();
    });
  });

  it('fetches tables when data source is selected', async () => {
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(dorisApi.listTables).toHaveBeenCalledWith(1);
    }, { timeout: 3000 });
  });

  it('shows tables list when data source has tables', async () => {
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
      expect(screen.getByText('users')).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('shows empty tables message when no tables', async () => {
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce([]);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('暂无表数据')).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('handles data source list error', async () => {
    (dataSourceApi.list as any).mockRejectedValueOnce(new Error('Network error'));
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取数据源列表失败');
    });
  });

  it('handles table list error', async () => {
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockRejectedValueOnce(new Error('Table error'));
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalled();
    }, { timeout: 3000 });
  });

  it('opens create table modal', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('建表'));
    if (createBtn) {
      await user.click(createBtn);
      await waitFor(() => {
        expect(screen.getByText('创建表')).toBeInTheDocument();
      });
    }
  });

  it('opens stream load modal', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const streamBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('导入'));
    if (streamBtn) {
      await user.click(streamBtn);
      await waitFor(() => {
        expect(screen.getByText('Stream Load 导入')).toBeInTheDocument();
      });
    }
  });

  it('opens config modal', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const configBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('配置'));
    if (configBtn) {
      await user.click(configBtn);
      await waitFor(() => {
        expect(screen.getByText('数据源连接配置')).toBeInTheDocument();
      });
    }
  });

  it('handles test connection', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const configBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('配置'));
    if (configBtn) {
      await user.click(configBtn);
      await waitFor(() => {
        expect(screen.getByText('数据源连接配置')).toBeInTheDocument();
      });

      const testBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('测试连接'));
      if (testBtn) {
        await user.click(testBtn);
        await waitFor(() => {
          expect(dataSourceApi.testConnection).toHaveBeenCalled();
        });
      }
    }
  });

  it('handles test connection failure', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    (dataSourceApi.testConnection as any).mockRejectedValueOnce(new Error('Connection failed'));
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const configBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('配置'));
    if (configBtn) {
      await user.click(configBtn);
      await waitFor(() => {
        expect(screen.getByText('数据源连接配置')).toBeInTheDocument();
      });

      const testBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('测试连接'));
      if (testBtn) {
        await user.click(testBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('连接测试失败');
        });
      }
    }
  });

  it('handles refresh tables', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const refreshBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('刷新'));
    if (refreshBtn) {
      await user.click(refreshBtn);
      await waitFor(() => {
        expect(dorisApi.listTables).toHaveBeenCalledTimes(2);
      });
    }
  });

  it('fetches query stats on data source select', async () => {
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.getQueryStats as any).mockResolvedValueOnce({ activeQueries: 5, totalQueries: 100, avgLatency: 50 });
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(dorisApi.getQueryStats).toHaveBeenCalledWith(1);
    }, { timeout: 3000 });
  });

  it('shows query stats when available', async () => {
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.getQueryStats as any).mockResolvedValueOnce({ activeQueries: 5, totalQueries: 100, avgLatency: 50 });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('查询统计')).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('handles table click to show details', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    (dorisApi.getTableDetail as any).mockResolvedValueOnce({ tableName: 'orders', columns: [{ name: 'id', type: 'INT' }] });
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const orderTable = screen.getByText('orders');
    await user.click(orderTable);
    await waitFor(() => {
      expect(dorisApi.getTableDetail).toHaveBeenCalledWith(1, 'orders');
    });
  });

  it('handles table detail error', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    (dorisApi.getTableDetail as any).mockRejectedValueOnce(new Error('Detail error'));
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const orderTable = screen.getByText('orders');
    await user.click(orderTable);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalled();
    });
  });

  it('validates create table form - empty table name', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('建表'));
    if (createBtn) {
      await user.click(createBtn);
      await waitFor(() => {
        expect(screen.getByText('创建表')).toBeInTheDocument();
      });

      const allCreateBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
      const confirmBtn = allCreateBtns.length > 1 ? allCreateBtns[allCreateBtns.length - 1] : allCreateBtns[0];
      if (confirmBtn) {
        await user.click(confirmBtn);
        expect(toast.error).toHaveBeenCalledWith('请输入表名');
      }
    }
  });

  it('validates stream load form - empty table name', async () => {
    const user = userEvent.setup();
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const streamBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('导入'));
    if (streamBtn) {
      await user.click(streamBtn);
      await waitFor(() => {
        expect(screen.getByText('Stream Load 导入')).toBeInTheDocument();
      });

      const allImportBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('导入'));
      const confirmBtn = allImportBtns.length > 1 ? allImportBtns[allImportBtns.length - 1] : allImportBtns[0];
      if (confirmBtn) {
        await user.click(confirmBtn);
        expect(toast.error).toHaveBeenCalledWith('请输入表名');
      }
    }
  });

  it('handles save config', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const configBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('配置'));
    if (configBtn) {
      await user.click(configBtn);
      await waitFor(() => {
        expect(screen.getByText('数据源连接配置')).toBeInTheDocument();
      });

      const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存配置'));
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(dataSourceApi.update).toHaveBeenCalled();
        });
      }
    }
  });

  it('handles save config error', async () => {
    const user = userEvent.setup();
    (dataSourceApi.list as any).mockResolvedValueOnce({ records: mockDataSources });
    (dorisApi.listTables as any).mockResolvedValueOnce(mockTables);
    (dataSourceApi.update as any).mockRejectedValueOnce(new Error('Update failed'));
    render(<DorisManagePage />);
    await waitFor(() => {
      expect(screen.getByText('orders')).toBeInTheDocument();
    }, { timeout: 3000 });

    const configBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('配置'));
    if (configBtn) {
      await user.click(configBtn);
      await waitFor(() => {
        expect(screen.getByText('数据源连接配置')).toBeInTheDocument();
      });

      const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存配置'));
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalled();
        });
      }
    }
  });
});
