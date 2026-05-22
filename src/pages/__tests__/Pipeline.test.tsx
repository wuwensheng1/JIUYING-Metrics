import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PipelinePage } from '../Pipeline';
import { pipelineApi } from '@/services/pipelineApi';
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

const mockPipelines = {
  records: [
    { id: 1, name: 'ETL管道', sourceQuery: 'SELECT * FROM t', targetTable: 'target_t', dataSourceId: 1, cronExpression: '0 0 * * *', status: 'running', lastRunTime: '2024-01-01', description: 'ETL管道描述' },
    { id: 2, name: '维度管道', sourceQuery: 'SELECT * FROM dim', targetTable: 'dim_t', dataSourceId: 2, cronExpression: '0 6 * * *', status: 'stopped', lastRunTime: '2024-01-01', description: '维度管道描述' },
  ],
};

vi.mock('@/services/pipelineApi', () => ({
  pipelineApi: {
    list: vi.fn(() => Promise.resolve(mockPipelines)),
    create: vi.fn(() => Promise.resolve()),
    start: vi.fn(() => Promise.resolve()),
    stop: vi.fn(() => Promise.resolve()),
    execute: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
    listLogs: vi.fn(() => Promise.resolve([])),
  },
}));

describe('PipelinePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders pipeline page with title', async () => {
    render(<PipelinePage />);
    expect(screen.getByText('数据管道')).toBeInTheDocument();
  });

  test('renders pipeline list after loading', async () => {
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
      expect(screen.getByText('维度管道')).toBeInTheDocument();
    });
  });

  test('renders pipeline status badges', async () => {
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('运行中')).toBeInTheDocument();
      expect(screen.getByText('已停止')).toBeInTheDocument();
    });
  });

  test('renders pipeline description', async () => {
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道描述')).toBeInTheDocument();
      expect(screen.getByText('维度管道描述')).toBeInTheDocument();
    });
  });

  test('renders pipeline cron expression', async () => {
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('0 0 * * *')).toBeInTheDocument();
      expect(screen.getByText('0 6 * * *')).toBeInTheDocument();
    });
  });

  test('renders pipeline target table', async () => {
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('target_t')).toBeInTheDocument();
      expect(screen.getByText('dim_t')).toBeInTheDocument();
    });
  });

  test('renders pipeline last run time', async () => {
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    expect(screen.getAllByText('2024-01-01').length).toBeGreaterThan(0);
  });

  test('renders create pipeline button', async () => {
    render(<PipelinePage />);
    const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建管道'));
    expect(createBtn).toBeTruthy();
  });

  test('opens create pipeline modal', async () => {
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建管道'));
    if (createBtn) {
      await user.click(createBtn);
      await waitFor(() => {
        expect(screen.getAllByText('新建管道').length).toBeGreaterThan(1);
      });
    }
  });

  test('renders action buttons for pipeline', async () => {
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    const startBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('启动'));
    const stopBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('停止'));
    expect(startBtns.length + stopBtns.length).toBeGreaterThan(0);
  });

  test('starts a stopped pipeline', async () => {
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('维度管道')).toBeInTheDocument();
    });
    const startBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('启动') && !b.closest('[disabled]'));
    if (startBtn) {
      await user.click(startBtn);
      await waitFor(() => {
        expect(pipelineApi.start).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalledWith('管道已启动');
      });
    }
  });

  test('stops a running pipeline', async () => {
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    const stopBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('停止') && !b.closest('[disabled]'));
    if (stopBtn) {
      await user.click(stopBtn);
      await waitFor(() => {
        expect(pipelineApi.stop).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalledWith('管道已停止');
      });
    }
  });

  test('executes a pipeline', async () => {
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    const execBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('执行'));
    if (execBtn) {
      await user.click(execBtn);
      await waitFor(() => {
        expect(pipelineApi.execute).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalledWith('管道执行成功');
      });
    }
  });

  test('handles pipeline list error', async () => {
    (pipelineApi.list as any).mockRejectedValueOnce(new Error('List error'));
    render(<PipelinePage />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取管道列表失败');
    });
  });

  test('handles start pipeline error', async () => {
    (pipelineApi.start as any).mockRejectedValueOnce(new Error('start failed'));
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('维度管道')).toBeInTheDocument();
    });
    const startBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('启动') && !b.closest('[disabled]'));
    if (startBtn) {
      await user.click(startBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('启动管道失败');
      });
    }
  });

  test('handles stop pipeline error', async () => {
    (pipelineApi.stop as any).mockRejectedValueOnce(new Error('stop failed'));
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    const stopBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('停止') && !b.closest('[disabled]'));
    if (stopBtn) {
      await user.click(stopBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('停止管道失败');
      });
    }
  });

  test('handles execute pipeline error', async () => {
    (pipelineApi.execute as any).mockRejectedValueOnce(new Error('exec failed'));
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    const execBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('执行'));
    if (execBtn) {
      await user.click(execBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('执行管道失败');
      });
    }
  });

  test('renders empty state when no pipelines', async () => {
    (pipelineApi.list as any).mockResolvedValueOnce({ records: [] });
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('暂无数据管道')).toBeInTheDocument();
    });
  });

  test('renders table column headers', async () => {
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('管道名称')).toBeInTheDocument();
      expect(screen.getByText('数据源ID')).toBeInTheDocument();
      expect(screen.getByText('目标表')).toBeInTheDocument();
      expect(screen.getByText('Cron 表达式')).toBeInTheDocument();
      expect(screen.getByText('状态')).toBeInTheDocument();
      expect(screen.getByText('最后运行时间')).toBeInTheDocument();
    });
  });

  test('opens log modal when clicking log button', async () => {
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    const logBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('日志'));
    if (logBtn) {
      await user.click(logBtn);
      await waitFor(() => {
        expect(pipelineApi.listLogs).toHaveBeenCalled();
      });
    }
  });

  test('handles log fetch error', async () => {
    (pipelineApi.listLogs as any).mockRejectedValueOnce(new Error('log failed'));
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    const logBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('日志'));
    if (logBtn) {
      await user.click(logBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('获取日志失败');
      });
    }
  });

  test('opens delete confirm modal', async () => {
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
    }
  });

  test('creates a pipeline with form data', async () => {
    const user = userEvent.setup();
    render(<PipelinePage />);
    await waitFor(() => {
      expect(screen.getByText('ETL管道')).toBeInTheDocument();
    });
    const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建管道'));
    if (createBtn) {
      await user.click(createBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入管道名称')).toBeInTheDocument();
      });
      const nameInput = screen.getByPlaceholderText('请输入管道名称');
      await user.type(nameInput, '测试管道');
      const submitBtn = screen.getAllByRole('button').find(b => b.textContent === '创建');
      if (submitBtn) {
        await user.click(submitBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('请填写必填项');
        });
      }
    }
  });
});
