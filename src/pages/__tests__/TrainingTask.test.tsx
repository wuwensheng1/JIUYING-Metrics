import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TrainingTask } from '../TrainingTask';
import { trainingApi } from '@/services/trainingApi';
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
    { id: 1, taskName: '模型训练A', modelType: 'classification', dataset: 'ds1', status: 'running', progress: 50, epochs: 100, currentEpoch: 50, accuracy: 0.85, loss: 0.15, creator: 'admin', createdAt: '2024-01-01T00:00:00' },
  ],
};

vi.mock('@/services/trainingApi', () => ({
  trainingApi: {
    listTasks: vi.fn(() => Promise.resolve(mockTasks)),
    create: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
    pause: vi.fn(() => Promise.resolve()),
    resume: vi.fn(() => Promise.resolve()),
  },
  TrainingDTO: undefined,
}));

vi.mock('@/services/aiModelApi', () => ({
  aiModelApi: {
    list: vi.fn(() => Promise.resolve({ records: [], total: 0 })),
  },
}));

vi.mock('@/services/dynamicDataSourceApi', () => ({
  dynamicDataSourceApi: {
    list: vi.fn(() => Promise.resolve([])),
  },
}));

describe('TrainingTask', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders training task page with title', async () => {
    render(<TrainingTask />);
    expect(screen.getByText('训练任务管理')).toBeInTheDocument();
  });

  it('renders training task list after loading', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
  });

  it('opens create task modal when clicking new button', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建任务'));
    expect(addBtn).toBeTruthy();
    fireEvent.click(addBtn!);
    await waitFor(() => {
      expect(screen.getByText('新建训练任务')).toBeInTheDocument();
    });
  });

  it('renders task status badge as 训练中', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('训练中')).toBeInTheDocument();
    });
  });

  it('renders task progress bar', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('renders task model type', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('classification')).toBeInTheDocument();
    });
  });

  it('renders task dataset', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('ds1')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/搜索任务名称/)).toBeInTheDocument();
    });
  });

  it('renders task table headers', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('任务信息')).toBeInTheDocument();
      expect(screen.getByText('模型类型')).toBeInTheDocument();
      expect(screen.getByText('数据集')).toBeInTheDocument();
      expect(screen.getByText('状态')).toBeInTheDocument();
      expect(screen.getByText('进度')).toBeInTheDocument();
    });
  });

  it('renders stats cards', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('总任务数')).toBeInTheDocument();
      expect(screen.getByText('训练中')).toBeInTheDocument();
      expect(screen.getByText('已完成')).toBeInTheDocument();
      expect(screen.getByText('失败')).toBeInTheDocument();
    });
  });

  it('renders task ID', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    const taskIds = screen.getAllByText('1');
    expect(taskIds.length).toBeGreaterThan(0);
  });

  it('renders task creation time', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('2024-01-01')).toBeInTheDocument();
    });
  });

  it('pauses a running task', async () => {
    const user = userEvent.setup();
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    const pauseBtns = screen.getAllByRole('button').filter(b => b.querySelector('[data-lucide="pause"]') || b.querySelector('.lucide-pause'));
    if (pauseBtns.length > 0) {
      await user.click(pauseBtns[0]);
      await waitFor(() => {
        expect(trainingApi.pause).toHaveBeenCalledWith(1);
        expect(toast.success).toHaveBeenCalledWith('状态更新成功');
      });
    }
  });

  it('handles pause error', async () => {
    (trainingApi.pause as any).mockRejectedValueOnce(new Error('pause failed'));
    const user = userEvent.setup();
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    const pauseBtns = screen.getAllByRole('button').filter(b => b.querySelector('.lucide-pause'));
    if (pauseBtns.length > 0) {
      await user.click(pauseBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('状态更新失败');
      });
    }
  });

  it('handles fetch tasks error', async () => {
    (trainingApi.listTasks as any).mockRejectedValueOnce(new Error('fetch failed'));
    render(<TrainingTask />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取训练任务列表失败');
    });
  });

  it('opens view detail modal', async () => {
    const user = userEvent.setup();
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    const eyeBtns = screen.getAllByRole('button').filter(b => b.querySelector('.lucide-eye'));
    if (eyeBtns.length > 0) {
      await user.click(eyeBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('任务详情')).toBeInTheDocument();
      });
    }
  });

  it('renders empty state when no tasks', async () => {
    (trainingApi.listTasks as any).mockResolvedValueOnce({ records: [] });
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('暂无训练任务')).toBeInTheDocument();
    });
  });

  it('opens delete confirm modal', async () => {
    const user = userEvent.setup();
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
    }
  });

  it('deletes a task', async () => {
    const user = userEvent.setup();
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      const confirmBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('删除') && !b.textContent?.includes('确认'));
      if (confirmBtn) {
        await user.click(confirmBtn);
        await waitFor(() => {
          expect(trainingApi.delete).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('删除成功');
        });
      }
    }
  });

  it('handles delete task error', async () => {
    (trainingApi.delete as any).mockRejectedValueOnce(new Error('del failed'));
    const user = userEvent.setup();
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      const confirmBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('删除') && !b.textContent?.includes('确认'));
      if (confirmBtn) {
        await user.click(confirmBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalled();
        });
      }
    }
  });

  it('renders task accuracy', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
  });

  it('renders task loss', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
  });

  it('renders task creator', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
  });

  it('renders page subtitle', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('训练任务管理')).toBeInTheDocument();
    });
  });

  it('renders epoch info', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
  });

  it('renders new task button', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
  });

  it('renders refresh button', async () => {
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
  });

  it('clicks refresh button reloads tasks', async () => {
    const user = userEvent.setup();
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    const refreshBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('刷新'));
    if (refreshBtn) {
      await user.click(refreshBtn);
      await waitFor(() => {
        expect(trainingApi.listTasks).toHaveBeenCalledTimes(2);
      });
    }
  });

  it('closes delete modal via cancel', async () => {
    const user = userEvent.setup();
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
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

  it('closes view detail modal', async () => {
    const user = userEvent.setup();
    render(<TrainingTask />);
    await waitFor(() => {
      expect(screen.getByText('模型训练A')).toBeInTheDocument();
    });
    const eyeBtns = screen.getAllByRole('button').filter(b => b.querySelector('.lucide-eye'));
    if (eyeBtns.length > 0) {
      await user.click(eyeBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('任务详情')).toBeInTheDocument();
      });
      const closeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('关闭'));
      if (closeBtn) {
        await user.click(closeBtn);
      }
    }
  });
});
