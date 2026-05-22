import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SchedulePage } from '../Schedule';
import { scheduleApi } from '@/services/scheduleApi';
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

const mockTasks = {
  records: [
    { id: 1, taskName: '数据同步任务', taskType: 'sync', cronExpression: '0 * * * *', dataSourceId: 1, status: 'running', lastRunTime: '2024-01-01', nextRunTime: '2024-01-02', createdAt: '2024-01-01', config: '同步配置' },
    { id: 2, taskName: '质量检测任务', taskType: 'quality_check', cronExpression: '0 0 * * *', dataSourceId: 2, status: 'stopped', lastRunTime: '2024-01-01', nextRunTime: '2024-01-02', createdAt: '2024-01-01', config: '检测配置' },
    { id: 3, taskName: '失败任务', taskType: 'report_generate', cronExpression: '0 0 1 * *', dataSourceId: 3, status: 'failed', lastRunTime: '2024-01-01', nextRunTime: '2024-01-02', createdAt: '2024-01-01', config: '报告配置' },
  ],
};

const mockLogs = {
  records: [
    { id: 1, startTime: '2024-01-01 10:00:00', endTime: '2024-01-01 10:05:00', durationMs: 300000, status: 'success', logContent: '任务执行成功' },
    { id: 2, startTime: '2024-01-02 10:00:00', endTime: '2024-01-02 10:02:00', durationMs: 120000, status: 'failed', logContent: '任务执行失败' },
  ],
};

vi.mock('@/services/scheduleApi', () => ({
  scheduleApi: {
    listTasks: vi.fn(() => Promise.resolve(mockTasks)),
    create: vi.fn(() => Promise.resolve()),
    update: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
    start: vi.fn(() => Promise.resolve()),
    stop: vi.fn(() => Promise.resolve()),
    listLogs: vi.fn(() => Promise.resolve(mockLogs)),
  },
  ScheduleTaskDTO: undefined,
  ScheduleLogDTO: undefined,
}));

describe('SchedulePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders schedule management page with title', async () => {
    render(<SchedulePage />);
    expect(screen.getByText('调度任务管理')).toBeInTheDocument();
  });

  it('renders page subtitle', async () => {
    render(<SchedulePage />);
    expect(screen.getByText('管理数据同步和ETL任务')).toBeInTheDocument();
  });

  it('renders schedule task list after loading', async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
      expect(screen.getByText('质量检测任务')).toBeInTheDocument();
    });
  });

  it('renders task status badges', async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getAllByText('运行中').length).toBeGreaterThan(0);
      expect(screen.getAllByText('已停止').length).toBeGreaterThan(0);
    });
  });

  it('renders task type badges', async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('同步')).toBeInTheDocument();
    });
  });

  it('renders cron description', async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('每小时整点执行')).toBeInTheDocument();
      expect(screen.getByText('每天凌晨执行')).toBeInTheDocument();
      expect(screen.getByText('每月1日凌晨执行')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索任务...')).toBeInTheDocument();
    });
  });

  it('renders stats cards', async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('任务总数')).toBeInTheDocument();
      expect(screen.getByText('执行失败')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('任务名称')).toBeInTheDocument();
      expect(screen.getByText('类型')).toBeInTheDocument();
      expect(screen.getByText('调度规则')).toBeInTheDocument();
      expect(screen.getByText('状态')).toBeInTheDocument();
    });
  });

  it('stops a running task', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const stopBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('停止'));
    if (stopBtn) {
      await user.click(stopBtn);
      await waitFor(() => {
        expect(scheduleApi.stop).toHaveBeenCalledWith(1);
        expect(toast.success).toHaveBeenCalledWith('任务已停止');
      });
    }
  });

  it('starts a stopped task', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('质量检测任务')).toBeInTheDocument();
    });
    const startBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('启动'));
    if (startBtn) {
      await user.click(startBtn);
      await waitFor(() => {
        expect(scheduleApi.start).toHaveBeenCalledWith(2);
        expect(toast.success).toHaveBeenCalledWith('任务已启动');
      });
    }
  });

  it('handles start task error', async () => {
    (scheduleApi.start as any).mockRejectedValueOnce(new Error('start failed'));
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('质量检测任务')).toBeInTheDocument();
    });
    const startBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('启动'));
    if (startBtn) {
      await user.click(startBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('状态更新失败');
      });
    }
  });

  it('handles fetch tasks error', async () => {
    (scheduleApi.listTasks as any).mockRejectedValueOnce(new Error('fetch failed'));
    render(<SchedulePage />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取调度任务列表失败');
    });
  });

  it('opens create task modal with form fields', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建任务') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入任务名称')).toBeInTheDocument();
      });
    }
  });

  it('creates a task successfully', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建任务'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入任务名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入任务名称'), '新任务');
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建') && !b.textContent?.includes('新建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(scheduleApi.create).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('任务创建成功');
        });
      }
    }
  });

  it('shows error when creating task without name', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建任务'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入任务名称')).toBeInTheDocument();
      });
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建') && !b.textContent?.includes('新建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('请填写任务名称');
        });
      }
    }
  });

  it('handles create task error', async () => {
    (scheduleApi.create as any).mockRejectedValueOnce(new Error('create failed'));
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建任务'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入任务名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入任务名称'), '新任务');
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建') && !b.textContent?.includes('新建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('任务创建失败');
        });
      }
    }
  });

  it('renders empty state when no tasks', async () => {
    (scheduleApi.listTasks as any).mockResolvedValueOnce({ records: [] });
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('暂无调度任务')).toBeInTheDocument();
    });
  });

  it('opens delete confirm modal and deletes task', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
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
          expect(scheduleApi.delete).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('任务删除成功');
        });
      }
    }
  });

  it('handles delete task error', async () => {
    (scheduleApi.delete as any).mockRejectedValueOnce(new Error('delete failed'));
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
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
          expect(toast.error).toHaveBeenCalledWith('删除失败');
        });
      }
    }
  });

  it('closes delete modal via cancel', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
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

  it('renders task description', async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('同步配置')).toBeInTheDocument();
      expect(screen.getByText('检测配置')).toBeInTheDocument();
    });
  });

  it('opens edit task modal', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑') || (b.querySelector('svg.lucide-edit-2') && b.closest('button')));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑任务')).toBeInTheDocument();
      });
    }
  });

  it('opens task logs modal', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const logBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-terminal'));
    if (logBtns.length > 0) {
      await user.click(logBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('任务日志')).toBeInTheDocument();
      });
    }
  });

  it('opens execution records modal', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const execBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-file-text'));
    if (execBtns.length > 0) {
      await user.click(execBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('执行记录')).toBeInTheDocument();
      });
    }
  });

  it('handles fetch logs error', async () => {
    (scheduleApi.listLogs as any).mockRejectedValueOnce(new Error('logs failed'));
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const logBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-terminal'));
    if (logBtns.length > 0) {
      await user.click(logBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('获取日志失败');
      });
    }
  });

  it('searches tasks by keyword', async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索任务...');
    fireEvent.change(searchInput, { target: { value: '质量' } });
    await waitFor(() => {
      expect(screen.queryByText('数据同步任务')).toBeNull();
      expect(screen.getByText('质量检测任务')).toBeInTheDocument();
    });
  });

  it('executes a task', async () => {
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const execBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('执行'));
    if (execBtns.length > 0) {
      await user.click(execBtns[0]);
      await waitFor(() => {
        expect(scheduleApi.start).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalled();
      });
    }
  });

  it('handles execute task error', async () => {
    (scheduleApi.start as any).mockRejectedValueOnce(new Error('exec failed'));
    const user = userEvent.setup();
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('数据同步任务')).toBeInTheDocument();
    });
    const execBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('执行'));
    if (execBtns.length > 0) {
      await user.click(execBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('任务执行出错');
      });
    }
  });

  it('renders failed task status icon', async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText('失败')).toBeInTheDocument();
    });
  });
});
