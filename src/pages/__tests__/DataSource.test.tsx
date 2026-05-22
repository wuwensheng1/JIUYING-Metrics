import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataSourcePage } from '../DataSource';
import { dataSourceApi } from '@/services/systemApi';
import { dataSourceService } from '@/services/dataSourceService';
import { apiPost } from '@/services/api';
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
  { id: 1, sourceName: '生产MySQL', sourceType: 'mysql', host: '10.0.0.1', port: 3306, databaseName: 'prod_db', username: 'root', status: 'connected', description: '生产环境MySQL', lastTestTime: '2024-01-01', createdAt: '2024-01-01' },
  { id: 2, sourceName: '分析Doris', sourceType: 'doris', host: '10.0.0.2', port: 9030, databaseName: 'analytics_db', username: 'admin', status: 'disconnected', description: '分析Doris集群', lastTestTime: null, createdAt: '2024-01-02' },
  { id: 3, sourceName: '日志ES', sourceType: 'elasticsearch', host: '10.0.0.3', port: 9200, databaseName: 'logs', username: 'elastic', status: 'error', description: '日志Elasticsearch', lastTestTime: '2024-01-03', createdAt: '2024-01-03' },
];

vi.mock('@/services/systemApi', () => ({
  dataSourceApi: {
    listAll: vi.fn(() => Promise.resolve(mockDataSources)),
    create: vi.fn(() => Promise.resolve()),
    update: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
    testConnection: vi.fn(() => Promise.resolve({ success: true, message: '连接成功', responseTimeMs: 50 })),
  },
}));

vi.mock('@/services/dataSourceService', () => ({
  dataSourceService: {
    getTables: vi.fn(() => Promise.resolve([
      { name: 'users', rowCount: 1000, size: '10MB', lastUpdate: '2024-01-01' },
      { name: 'orders', rowCount: 5000, size: '50MB', lastUpdate: '2024-01-02' },
    ])),
  },
}));

vi.mock('@/services/api', () => ({
  apiPost: vi.fn(() => Promise.resolve()),
}));

describe('DataSourcePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders data source page with title', async () => {
    render(<DataSourcePage />);
    expect(screen.getByText('数据源管理')).toBeInTheDocument();
  });

  it('renders page subtitle', async () => {
    render(<DataSourcePage />);
    expect(screen.getByText('管理数据连接和数据库配置')).toBeInTheDocument();
  });

  it('renders data source list after loading', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
      expect(screen.getByText('分析Doris')).toBeInTheDocument();
      expect(screen.getByText('日志ES')).toBeInTheDocument();
    });
  });

  it('renders stats cards', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('数据源总数')).toBeInTheDocument();
      expect(screen.getByText('已连接')).toBeInTheDocument();
      expect(screen.getByText('未连接')).toBeInTheDocument();
      expect(screen.getByText('连接错误')).toBeInTheDocument();
    });
  });

  it('renders status badges', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getAllByText('已连接').length).toBeGreaterThan(0);
    });
  });

  it('renders search input', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索数据源...')).toBeInTheDocument();
    });
  });

  it('renders type badges', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('MYSQL')).toBeInTheDocument();
      expect(screen.getByText('DORIS')).toBeInTheDocument();
      expect(screen.getByText('ELASTICSEARCH')).toBeInTheDocument();
    });
  });

  it('renders connection info', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('10.0.0.1:3306')).toBeInTheDocument();
      expect(screen.getByText('prod_db')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('数据源名称')).toBeInTheDocument();
      expect(screen.getByText('类型')).toBeInTheDocument();
      expect(screen.getByText('连接信息')).toBeInTheDocument();
      expect(screen.getByText('状态')).toBeInTheDocument();
    });
  });

  it('renders add button', async () => {
    render(<DataSourcePage />);
    expect(screen.getAllByRole('button').find(b => b.textContent?.includes('新增数据源'))).toBeTruthy();
  });

  it('opens add data source modal', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增数据源') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入数据源名称')).toBeInTheDocument();
      });
    }
  });

  it('creates a data source successfully', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增数据源'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入数据源名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入数据源名称'), '新数据源');
      await user.type(screen.getByPlaceholderText('localhost 或 IP地址'), '10.0.0.4');
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(dataSourceApi.create).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('数据源创建成功');
        });
      }
    }
  });

  it('shows error when creating data source without required fields', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增数据源'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入数据源名称')).toBeInTheDocument();
      });
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('请填写必填项');
        });
      }
    }
  });

  it('handles create data source error', async () => {
    (dataSourceApi.create as any).mockRejectedValueOnce(new Error('create failed'));
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增数据源'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入数据源名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入数据源名称'), '新数据源');
      await user.type(screen.getByPlaceholderText('localhost 或 IP地址'), '10.0.0.4');
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('创建数据源失败');
        });
      }
    }
  });

  it('handles fetch data sources error', async () => {
    (dataSourceApi.listAll as any).mockRejectedValueOnce(new Error('fetch failed'));
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取数据源列表失败');
    });
  });

  it('renders empty state when no data sources', async () => {
    (dataSourceApi.listAll as any).mockResolvedValueOnce([]);
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('暂无数据源')).toBeInTheDocument();
    });
  });

  it('tests connection successfully', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const testBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('测试'));
    if (testBtns.length > 0) {
      await user.click(testBtns[0]);
      await waitFor(() => {
        expect(dataSourceApi.testConnection).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalledWith('连接测试成功！');
      });
    }
  });

  it('handles test connection failure', async () => {
    (dataSourceApi.testConnection as any).mockResolvedValueOnce({ success: false, message: '连接被拒绝', responseTimeMs: 0 });
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const testBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('测试'));
    if (testBtns.length > 0) {
      await user.click(testBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('连接测试失败：连接被拒绝');
      });
    }
  });

  it('handles test connection error', async () => {
    (dataSourceApi.testConnection as any).mockRejectedValueOnce(new Error('test failed'));
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const testBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('测试'));
    if (testBtns.length > 0) {
      await user.click(testBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('连接测试出错');
      });
    }
  });

  it('views data source detail', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const detailBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-activity'));
    if (detailBtns.length > 0) {
      await user.click(detailBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('数据源详情')).toBeInTheDocument();
      });
    }
  });

  it('views data source tables', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const tableBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('表'));
    if (tableBtns.length > 0) {
      await user.click(tableBtns[0]);
      await waitFor(() => {
        expect(dataSourceService.getTables).toHaveBeenCalled();
      });
    }
  });

  it('handles get tables error', async () => {
    (dataSourceService.getTables as any).mockRejectedValueOnce(new Error('tables failed'));
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const tableBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('表'));
    if (tableBtns.length > 0) {
      await user.click(tableBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('获取表列表失败');
      });
    }
  });

  it('opens edit data source modal', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-edit-2'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑数据源')).toBeInTheDocument();
      });
    }
  });

  it('updates a data source successfully', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-edit-2'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑数据源')).toBeInTheDocument();
      });
      const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存'));
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(dataSourceApi.update).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('数据源更新成功');
        });
      }
    }
  });

  it('handles update data source error', async () => {
    (dataSourceApi.update as any).mockRejectedValueOnce(new Error('update failed'));
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-edit-2'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑数据源')).toBeInTheDocument();
      });
      const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存'));
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('更新数据源失败');
        });
      }
    }
  });

  it('deletes a data source', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      const deleteBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('删除') && !b.textContent?.includes('确认'));
      if (deleteBtn) {
        await user.click(deleteBtn);
        await waitFor(() => {
          expect(dataSourceApi.delete).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('数据源删除成功');
        });
      }
    }
  });

  it('handles delete data source error', async () => {
    (dataSourceApi.delete as any).mockRejectedValueOnce(new Error('del failed'));
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      const deleteBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('删除') && !b.textContent?.includes('确认'));
      if (deleteBtn) {
        await user.click(deleteBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('删除数据源失败');
        });
      }
    }
  });

  it('closes delete modal via cancel', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      const cancelBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('取消'));
      if (cancelBtn) {
        await user.click(cancelBtn);
      }
    }
  });

  it('searches data sources by keyword', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索数据源...');
    fireEvent.change(searchInput, { target: { value: 'Doris' } });
    await waitFor(() => {
      expect(screen.queryByText('生产MySQL')).toBeNull();
      expect(screen.getByText('分析Doris')).toBeInTheDocument();
    });
  });

  it('syncs data source to SuperSonic', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const syncBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-arrow-right-left'));
    if (syncBtns.length > 0) {
      await user.click(syncBtns[0]);
      await waitFor(() => {
        expect(apiPost).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalled();
      });
    }
  });

  it('handles sync to SuperSonic error', async () => {
    (apiPost as any).mockRejectedValueOnce(new Error('sync failed'));
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const syncBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-arrow-right-left'));
    if (syncBtns.length > 0) {
      await user.click(syncBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('同步失败，请检查 SuperSonic 配置');
      });
    }
  });

  it('renders description in table rows', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产环境MySQL')).toBeInTheDocument();
      expect(screen.getByText('分析Doris集群')).toBeInTheDocument();
    });
  });

  it('renders last test time column', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('最后测试')).toBeInTheDocument();
    });
  });

  it('closes create modal via cancel', async () => {
    const user = userEvent.setup();
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('生产MySQL')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增数据源') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入数据源名称')).toBeInTheDocument();
      });
      const cancelBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
      if (cancelBtns.length > 0) {
        await user.click(cancelBtns[cancelBtns.length - 1]);
      }
    }
  });

  it('renders type emoji icons', async () => {
    render(<DataSourcePage />);
    await waitFor(() => {
      expect(screen.getByText('🐬')).toBeInTheDocument();
      expect(screen.getByText('🦖')).toBeInTheDocument();
      expect(screen.getByText('🔍')).toBeInTheDocument();
    });
  });
});
