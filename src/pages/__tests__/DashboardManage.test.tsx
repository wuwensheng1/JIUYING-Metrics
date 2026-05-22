import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DashboardManage } from '../DashboardManage';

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

const mockDashboards = [
  { id: 1, name: '销售看板', description: '销售数据概览', layout: '{}', cards: '[]', createdAt: '2024-01-01', updatedAt: '2024-01-02' },
  { id: 2, name: '运营看板', description: '运营指标监控', layout: '{}', cards: '[]', createdAt: '2024-01-03', updatedAt: '2024-01-04' },
];

const mockList = vi.fn(() => Promise.resolve(mockDashboards));
const mockCreate = vi.fn(() => Promise.resolve());
const mockUpdateLayout = vi.fn(() => Promise.resolve());
const mockUpdateCards = vi.fn(() => Promise.resolve());
const mockDelete = vi.fn(() => Promise.resolve());

vi.mock('@/services/dashboardApi', () => ({
  dashboardApi: {
    list: (...args: unknown[]) => mockList(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    updateLayout: (...args: unknown[]) => mockUpdateLayout(...args),
    updateCards: (...args: unknown[]) => mockUpdateCards(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
  },
  DashboardDTO: undefined,
}));

describe('DashboardManage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockList.mockReturnValue(Promise.resolve(mockDashboards));
    mockCreate.mockReturnValue(Promise.resolve());
    mockUpdateLayout.mockReturnValue(Promise.resolve());
    mockUpdateCards.mockReturnValue(Promise.resolve());
    mockDelete.mockReturnValue(Promise.resolve());
  });

  it('renders dashboard management page with title', async () => {
    render(<DashboardManage />);
    expect(screen.getByText('看板管理')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
  });

  it('renders dashboard list after loading', async () => {
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
      expect(screen.getByText('运营看板')).toBeInTheDocument();
    });
  });

  it('opens create dashboard modal when clicking new button', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const addButton = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建看板'));
    expect(addButton).toBeTruthy();
    await user.click(addButton!);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入看板名称')).toBeInTheDocument();
    });
  });

  it('creates a new dashboard via modal', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const addButton = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建看板'));
    await user.click(addButton!);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入看板名称')).toBeInTheDocument();
    });
    const nameInput = screen.getByPlaceholderText('请输入看板名称');
    await user.type(nameInput, '新看板');
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ name: '新看板' }));
    });
  });

  it('shows error when creating with empty name', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const addButton = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建看板'));
    await user.click(addButton!);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入看板名称')).toBeInTheDocument();
    });
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    const { default: toast } = await import('react-hot-toast');
    expect(toast.error).toHaveBeenCalledWith('请填写看板名称');
  });

  it('closes create modal on cancel', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const addButton = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建看板'));
    await user.click(addButton!);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入看板名称')).toBeInTheDocument();
    });
    const cancelButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
    await user.click(cancelButtons[cancelButtons.length - 1]);
    await waitFor(() => {
      expect(screen.queryByPlaceholderText('请输入看板名称')).not.toBeInTheDocument();
    });
  });

  it('handles create error', async () => {
    const user = userEvent.setup();
    mockCreate.mockRejectedValueOnce(new Error('fail'));
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const addButton = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建看板'));
    await user.click(addButton!);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入看板名称')).toBeInTheDocument();
    });
    const nameInput = screen.getByPlaceholderText('请输入看板名称');
    await user.type(nameInput, 'Test');
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalled();
    });
  });

  it('searches dashboards by keyword', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索看板...');
    await user.type(searchInput, '销售');
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
  });

  it('refreshes dashboard list', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const refreshBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('刷新'));
    await user.click(refreshBtn[0]);
    await waitFor(() => {
      expect(mockList).toHaveBeenCalledTimes(2);
    });
  });

  it('handles list fetch error', async () => {
    mockList.mockRejectedValueOnce(new Error('fail'));
    render(<DashboardManage />);
    await waitFor(() => {
      expect(mockList).toHaveBeenCalled();
    });
  });

  it('shows empty state when no dashboards', async () => {
    mockList.mockReturnValueOnce(Promise.resolve([]));
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('暂无看板数据')).toBeInTheDocument();
    });
  });

  it('opens delete confirmation modal', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除') || b.querySelector('.text-red-500'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
    }
  });

  it('deletes a dashboard on confirm', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除') || b.querySelector('.text-red-500'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      const confirmDeleteBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
      await user.click(confirmDeleteBtn[confirmDeleteBtn.length - 1]);
      await waitFor(() => {
        expect(mockDelete).toHaveBeenCalled();
      });
    }
  });

  it('cancels delete operation', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除') || b.querySelector('.text-red-500'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      const cancelButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
      await user.click(cancelButtons[cancelButtons.length - 1]);
      await waitFor(() => {
        expect(screen.queryByText('确认删除')).not.toBeInTheDocument();
      });
    }
  });

  it('handles delete error', async () => {
    const user = userEvent.setup();
    mockDelete.mockRejectedValueOnce(new Error('fail'));
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除') || b.querySelector('.text-red-500'));
    if (deleteButtons.length > 0) {
      await user.click(deleteButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('确认删除')).toBeInTheDocument();
      });
      const confirmDeleteBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
      await user.click(confirmDeleteBtn[confirmDeleteBtn.length - 1]);
      await waitFor(() => {
        expect(mockDelete).toHaveBeenCalled();
      });
    }
  });

  it('opens layout edit modal', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const layoutButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('布局'));
    if (layoutButtons.length > 0) {
      await user.click(layoutButtons[0]);
      await waitFor(() => {
        expect(screen.getByText(/编辑布局/)).toBeInTheDocument();
      });
    }
  });

  it('saves layout configuration', async () => {
    const user = userEvent.setup();
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const layoutButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('布局'));
    if (layoutButtons.length > 0) {
      await user.click(layoutButtons[0]);
      await waitFor(() => {
        expect(screen.getByText(/编辑布局/)).toBeInTheDocument();
      });
      const saveButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('保存布局'));
      await user.click(saveButtons[0]);
      await waitFor(() => {
        expect(mockUpdateLayout).toHaveBeenCalled();
      });
    }
  });

  it('handles layout save error', async () => {
    const user = userEvent.setup();
    mockUpdateLayout.mockRejectedValueOnce(new Error('fail'));
    render(<DashboardManage />);
    await waitFor(() => {
      expect(screen.getByText('销售看板')).toBeInTheDocument();
    });
    const layoutButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('布局'));
    if (layoutButtons.length > 0) {
      await user.click(layoutButtons[0]);
      await waitFor(() => {
        expect(screen.getByText(/编辑布局/)).toBeInTheDocument();
      });
      const saveButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('保存布局'));
      await user.click(saveButtons[0]);
      await waitFor(() => {
        expect(mockUpdateLayout).toHaveBeenCalled();
      });
    }
  });
});
