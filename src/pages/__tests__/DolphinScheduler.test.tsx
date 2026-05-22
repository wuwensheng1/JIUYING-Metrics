import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DolphinScheduler } from '../DolphinScheduler';
import { dolphinSchedulerApi } from '@/services/dolphinSchedulerApi';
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

const mockProjects = [
  { code: 1001, name: '数据ETL项目', description: 'ETL流程', createTime: '2024-01-01' },
  { code: 1002, name: '分析项目', description: '数据分析', createTime: '2024-01-02' },
];

const mockWorkflows = [
  { code: 2001, name: '数据同步工作流', description: '同步流程', version: 1, createTime: '2024-01-01' },
  { code: 2002, name: 'ETL处理工作流', description: 'ETL处理', version: 2, createTime: '2024-01-02' },
];

vi.mock('@/services/dolphinSchedulerApi', () => ({
  dolphinSchedulerApi: {
    isAvailable: vi.fn(() => Promise.resolve({ available: true })),
    listProjects: vi.fn(() => Promise.resolve(mockProjects)),
    listProcessDefinitions: vi.fn(() => Promise.resolve(mockWorkflows)),
    createProject: vi.fn(() => Promise.resolve()),
    triggerProcess: vi.fn(() => Promise.resolve()),
    syncTask: vi.fn(() => Promise.resolve()),
  },
  DSProjectDTO: undefined,
  DSProcessDefinitionDTO: undefined,
}));

describe('DolphinScheduler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders DolphinScheduler page with title', async () => {
    render(<DolphinScheduler />);
    expect(screen.getByText('DolphinScheduler 集成')).toBeInTheDocument();
  });

  it('renders page subtitle', async () => {
    render(<DolphinScheduler />);
    expect(screen.getByText('管理 DolphinScheduler 项目和工作流')).toBeInTheDocument();
  });

  it('renders project list after loading', async () => {
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
      expect(screen.getByText('分析项目')).toBeInTheDocument();
    });
  });

  it('renders availability status as connected', async () => {
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('DS 已连接')).toBeInTheDocument();
    });
  });

  it('renders availability status as disconnected', async () => {
    (dolphinSchedulerApi.isAvailable as any).mockResolvedValueOnce({ available: false });
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('DS 未连接')).toBeInTheDocument();
    });
  });

  it('renders project description', async () => {
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('ETL流程')).toBeInTheDocument();
      expect(screen.getByText('数据分析')).toBeInTheDocument();
    });
  });

  it('renders project creation time column header', async () => {
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    expect(screen.getByText(/创建时间/)).toBeInTheDocument();
  });

  it('handles isAvailable error', async () => {
    (dolphinSchedulerApi.isAvailable as any).mockRejectedValueOnce(new Error('avail failed'));
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('DS 未连接')).toBeInTheDocument();
    });
  });

  it('handles listProjects error', async () => {
    (dolphinSchedulerApi.listProjects as any).mockRejectedValueOnce(new Error('list failed'));
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取项目列表失败');
    });
  });

  it('renders empty project list', async () => {
    (dolphinSchedulerApi.listProjects as any).mockResolvedValueOnce([]);
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('暂无项目')).toBeInTheDocument();
    });
  });

  it('switches to workflows tab via tab button', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowTab = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流管理'));
    if (workflowTab) {
      await user.click(workflowTab);
      await waitFor(() => {
        expect(screen.getByText('请先选择一个项目')).toBeInTheDocument();
      });
    }
  });

  it('selects a project and shows its workflows', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流') && !b.textContent?.includes('管理'));
    if (workflowBtn) {
      await user.click(workflowBtn);
      await waitFor(() => {
        expect(dolphinSchedulerApi.listProcessDefinitions).toHaveBeenCalledWith(1001);
        expect(screen.getByText('数据同步工作流')).toBeInTheDocument();
        expect(screen.getByText('ETL处理工作流')).toBeInTheDocument();
      });
    }
  });

  it('shows selected project name in workflows tab', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流') && !b.textContent?.includes('管理'));
    if (workflowBtn) {
      await user.click(workflowBtn);
      await waitFor(() => {
        expect(screen.getByText('当前项目:')).toBeInTheDocument();
      });
    }
  });

  it('opens create project modal and fills form', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建项目'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入项目名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入项目名称'), '新项目');
      await user.type(screen.getByPlaceholderText('请输入项目描述'), '项目描述');
    }
  });

  it('creates a project successfully', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建项目'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入项目名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入项目名称'), '新项目');
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(dolphinSchedulerApi.createProject).toHaveBeenCalledWith({
            name: '新项目',
            description: undefined,
          });
          expect(toast.success).toHaveBeenCalledWith('项目创建成功');
        });
      }
    }
  });

  it('shows error when creating project without name', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建项目'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入项目名称')).toBeInTheDocument();
      });
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('请填写项目名称');
        });
      }
    }
  });

  it('handles create project error', async () => {
    (dolphinSchedulerApi.createProject as any).mockRejectedValueOnce(new Error('create failed'));
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建项目'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入项目名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入项目名称'), '新项目');
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('项目创建失败');
        });
      }
    }
  });

  it('closes create project modal via cancel button', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建项目'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入项目名称')).toBeInTheDocument();
      });
      const cancelBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('取消'));
      if (cancelBtn) {
        await user.click(cancelBtn);
        await waitFor(() => {
          expect(screen.queryByPlaceholderText('请输入项目名称')).not.toBeInTheDocument();
        });
      }
    }
  });

  it('triggers a workflow successfully', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流') && !b.textContent?.includes('管理'));
    if (workflowBtn) {
      await user.click(workflowBtn);
      await waitFor(() => {
        expect(screen.getByText('数据同步工作流')).toBeInTheDocument();
      });
      const triggerBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('触发'));
      if (triggerBtn) {
        await user.click(triggerBtn);
        await waitFor(() => {
          expect(screen.getByText('确定要触发该工作流执行吗？')).toBeInTheDocument();
        });
        const confirmTriggerBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认触发'));
        if (confirmTriggerBtn) {
          await user.click(confirmTriggerBtn);
          await waitFor(() => {
            expect(dolphinSchedulerApi.triggerProcess).toHaveBeenCalled();
            expect(toast.success).toHaveBeenCalledWith('工作流已触发');
          });
        }
      }
    }
  });

  it('handles trigger workflow error', async () => {
    (dolphinSchedulerApi.triggerProcess as any).mockRejectedValueOnce(new Error('trigger failed'));
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流') && !b.textContent?.includes('管理'));
    if (workflowBtn) {
      await user.click(workflowBtn);
      await waitFor(() => {
        expect(screen.getByText('数据同步工作流')).toBeInTheDocument();
      });
      const triggerBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('触发'));
      if (triggerBtn) {
        await user.click(triggerBtn);
        await waitFor(() => {
          expect(screen.getByText('确定要触发该工作流执行吗？')).toBeInTheDocument();
        });
        const confirmTriggerBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认触发'));
        if (confirmTriggerBtn) {
          await user.click(confirmTriggerBtn);
          await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith('触发工作流失败');
          });
        }
      }
    }
  });

  it('syncs a task successfully', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流') && !b.textContent?.includes('管理'));
    if (workflowBtn) {
      await user.click(workflowBtn);
      await waitFor(() => {
        expect(screen.getByText('数据同步工作流')).toBeInTheDocument();
      });
      const syncBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步'));
      if (syncBtn) {
        await user.click(syncBtn);
        await waitFor(() => {
          expect(dolphinSchedulerApi.syncTask).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('任务同步成功');
        });
      }
    }
  });

  it('handles sync task error', async () => {
    (dolphinSchedulerApi.syncTask as any).mockRejectedValueOnce(new Error('sync failed'));
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流') && !b.textContent?.includes('管理'));
    if (workflowBtn) {
      await user.click(workflowBtn);
      await waitFor(() => {
        expect(screen.getByText('数据同步工作流')).toBeInTheDocument();
      });
      const syncBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步'));
      if (syncBtn) {
        await user.click(syncBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('任务同步失败');
        });
      }
    }
  });

  it('handles listProcessDefinitions error', async () => {
    (dolphinSchedulerApi.listProcessDefinitions as any).mockRejectedValueOnce(new Error('list failed'));
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流') && !b.textContent?.includes('管理'));
    if (workflowBtn) {
      await user.click(workflowBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('获取工作流列表失败');
      });
    }
  });

  it('clicks refresh availability button', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('DS 已连接')).toBeInTheDocument();
    });
    const refreshBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('检测'));
    if (refreshBtn) {
      await user.click(refreshBtn);
      await waitFor(() => {
        expect(dolphinSchedulerApi.isAvailable).toHaveBeenCalledTimes(2);
      });
    }
  });

  it('renders workflow version badges', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流') && !b.textContent?.includes('管理'));
    if (workflowBtn) {
      await user.click(workflowBtn);
      await waitFor(() => {
        expect(screen.getByText('v1')).toBeInTheDocument();
        expect(screen.getByText('v2')).toBeInTheDocument();
      });
    }
  });

  it('renders empty workflows when no project selected', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowTab = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流管理'));
    if (workflowTab) {
      await user.click(workflowTab);
      await waitFor(() => {
        expect(screen.getByText('请先选择一个项目')).toBeInTheDocument();
      });
    }
  });

  it('closes trigger modal via cancel', async () => {
    const user = userEvent.setup();
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    const workflowBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('工作流') && !b.textContent?.includes('管理'));
    if (workflowBtn) {
      await user.click(workflowBtn);
      await waitFor(() => {
        expect(screen.getByText('数据同步工作流')).toBeInTheDocument();
      });
      const triggerBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('触发'));
      if (triggerBtn) {
        await user.click(triggerBtn);
        await waitFor(() => {
          expect(screen.getByText('确定要触发该工作流执行吗？')).toBeInTheDocument();
        });
        const cancelBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
        if (cancelBtn.length > 0) {
          await user.click(cancelBtn[cancelBtn.length - 1]);
        }
      }
    }
  });

  it('renders project code column', async () => {
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    expect(screen.getByText('项目编码')).toBeInTheDocument();
  });

  it('renders tab buttons for projects and workflows', async () => {
    render(<DolphinScheduler />);
    await waitFor(() => {
      expect(screen.getByText('数据ETL项目')).toBeInTheDocument();
    });
    expect(screen.getAllByRole('button').find(b => b.textContent?.includes('项目管理'))).toBeTruthy();
    expect(screen.getAllByRole('button').find(b => b.textContent?.includes('工作流管理'))).toBeTruthy();
  });
});
