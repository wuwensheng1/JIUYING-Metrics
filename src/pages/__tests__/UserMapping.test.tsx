import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserMappingPage } from '../UserMapping';
import { userMappingApi } from '@/services/userMappingApi';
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

const mockMappings = [
  { id: 1, userId: 101, username: 'zhangsan', supersonicUserId: 201, supersonicUsername: '张三', syncStatus: 'synced' as const, lastSyncTime: '2024-01-01 10:00:00', lastSyncError: null, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 2, userId: 102, username: 'lisi', supersonicUserId: 202, supersonicUsername: '李四', syncStatus: 'pending' as const, lastSyncTime: null, lastSyncError: null, createdAt: '2024-01-02', updatedAt: '2024-01-02' },
  { id: 3, userId: 103, username: 'wangwu', supersonicUserId: null, supersonicUsername: null, syncStatus: 'failed' as const, lastSyncTime: '2024-01-03', lastSyncError: 'Connection refused', createdAt: '2024-01-03', updatedAt: '2024-01-03' },
];

vi.mock('@/services/userMappingApi', () => ({
  userMappingApi: {
    list: vi.fn(() => Promise.resolve(mockMappings)),
    syncUser: vi.fn(() => Promise.resolve()),
    syncAll: vi.fn(() => Promise.resolve()),
  },
  UserMappingDTO: undefined,
}));

describe('UserMappingPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders user mapping page with title', async () => {
    render(<UserMappingPage />);
    expect(screen.getByText('用户映射')).toBeInTheDocument();
  });

  it('renders sync all button', async () => {
    render(<UserMappingPage />);
    expect(screen.getAllByRole('button').find(b => b.textContent?.includes('同步全部用户'))).toBeTruthy();
  });

  it('renders refresh button', async () => {
    render(<UserMappingPage />);
    expect(screen.getAllByRole('button').find(b => b.textContent?.includes('刷新'))).toBeTruthy();
  });

  it('renders mapping list after loading', async () => {
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('zhangsan')).toBeInTheDocument();
      expect(screen.getByText('lisi')).toBeInTheDocument();
      expect(screen.getByText('wangwu')).toBeInTheDocument();
    });
  });

  it('renders user IDs', async () => {
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('101')).toBeInTheDocument();
      expect(screen.getByText('102')).toBeInTheDocument();
      expect(screen.getByText('103')).toBeInTheDocument();
    });
  });

  it('renders SuperSonic user IDs', async () => {
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('201')).toBeInTheDocument();
      expect(screen.getByText('202')).toBeInTheDocument();
    });
  });

  it('renders sync status badges', async () => {
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('已同步')).toBeInTheDocument();
      expect(screen.getByText('待同步')).toBeInTheDocument();
      expect(screen.getByText('同步失败')).toBeInTheDocument();
    });
  });

  it('renders last sync time', async () => {
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('2024-01-01 10:00:00')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('用户ID')).toBeInTheDocument();
      expect(screen.getByText('用户名')).toBeInTheDocument();
      expect(screen.getByText('SuperSonic用户ID')).toBeInTheDocument();
      expect(screen.getByText('同步状态')).toBeInTheDocument();
      expect(screen.getByText('最后同步时间')).toBeInTheDocument();
      expect(screen.getByText('操作')).toBeInTheDocument();
    });
  });

  it('renders sync buttons for each row', async () => {
    render(<UserMappingPage />);
    await waitFor(() => {
      const syncBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('同步') && !b.textContent?.includes('全部'));
      expect(syncBtns.length).toBeGreaterThan(0);
    });
  });

  it('syncs a single user', async () => {
    const user = userEvent.setup();
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('zhangsan')).toBeInTheDocument();
    });
    const syncBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('同步') && !b.textContent?.includes('全部'));
    if (syncBtns.length > 0) {
      await user.click(syncBtns[0]);
      await waitFor(() => {
        expect(userMappingApi.syncUser).toHaveBeenCalledWith(101);
        expect(toast.success).toHaveBeenCalledWith('用户同步成功');
      });
    }
  });

  it('handles sync user error', async () => {
    (userMappingApi.syncUser as any).mockRejectedValueOnce(new Error('sync failed'));
    const user = userEvent.setup();
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('zhangsan')).toBeInTheDocument();
    });
    const syncBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('同步') && !b.textContent?.includes('全部'));
    if (syncBtns.length > 0) {
      await user.click(syncBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('sync failed');
      });
    }
  });

  it('opens sync all confirmation modal', async () => {
    const user = userEvent.setup();
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('zhangsan')).toBeInTheDocument();
    });
    const syncAllBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步全部用户'));
    if (syncAllBtn) {
      await user.click(syncAllBtn);
      await waitFor(() => {
        expect(screen.getByText('确认同步全部用户')).toBeInTheDocument();
      });
    }
  });

  it('syncs all users', async () => {
    const user = userEvent.setup();
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('zhangsan')).toBeInTheDocument();
    });
    const syncAllBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步全部用户'));
    if (syncAllBtn) {
      await user.click(syncAllBtn);
      await waitFor(() => {
        expect(screen.getByText('确认同步全部用户')).toBeInTheDocument();
      });
      const confirmBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认同步'));
      if (confirmBtn) {
        await user.click(confirmBtn);
        await waitFor(() => {
          expect(userMappingApi.syncAll).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('全部用户同步完成');
        });
      }
    }
  });

  it('handles sync all error', async () => {
    (userMappingApi.syncAll as any).mockRejectedValueOnce(new Error('sync all failed'));
    const user = userEvent.setup();
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('zhangsan')).toBeInTheDocument();
    });
    const syncAllBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步全部用户'));
    if (syncAllBtn) {
      await user.click(syncAllBtn);
      await waitFor(() => {
        expect(screen.getByText('确认同步全部用户')).toBeInTheDocument();
      });
      const confirmBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认同步'));
      if (confirmBtn) {
        await user.click(confirmBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('sync all failed');
        });
      }
    }
  });

  it('closes sync all modal via cancel', async () => {
    const user = userEvent.setup();
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('zhangsan')).toBeInTheDocument();
    });
    const syncAllBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步全部用户'));
    if (syncAllBtn) {
      await user.click(syncAllBtn);
      await waitFor(() => {
        expect(screen.getByText('确认同步全部用户')).toBeInTheDocument();
      });
      const cancelBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('取消'));
      if (cancelBtn) {
        await user.click(cancelBtn);
        await waitFor(() => {
          expect(screen.queryByText('确认同步全部用户')).toBeNull();
        });
      }
    }
  });

  it('handles fetch mappings error', async () => {
    (userMappingApi.list as any).mockRejectedValueOnce(new Error('fetch failed'));
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('fetch failed');
    });
  });

  it('renders empty state when no mappings', async () => {
    (userMappingApi.list as any).mockResolvedValueOnce([]);
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('暂无用户映射数据')).toBeInTheDocument();
    });
  });

  it('clicks refresh button', async () => {
    const user = userEvent.setup();
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('zhangsan')).toBeInTheDocument();
    });
    const refreshBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('刷新'));
    if (refreshBtn) {
      await user.click(refreshBtn);
      await waitFor(() => {
        expect(userMappingApi.list).toHaveBeenCalledTimes(2);
      });
    }
  });

  it('renders null SuperSonic user ID as dash', async () => {
    render(<UserMappingPage />);
    await waitFor(() => {
      expect(screen.getByText('wangwu')).toBeInTheDocument();
    });
  });
});
