import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SemanticSync } from '../SemanticSync';
import { semanticApi } from '@/services/semanticApi';
import { supersonicApi } from '@/services/supersonicApi';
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

vi.mock('@/services/semanticApi', () => ({
  semanticApi: {
    getSyncStatus: vi.fn(() => Promise.resolve({ lastSyncTime: '2024-01-01', syncedMetrics: 10, syncedDimensions: 5, syncedTags: 3, superSonicAvailable: true })),
    syncAllMetrics: vi.fn(() => Promise.resolve()),
    syncAllDimensions: vi.fn(() => Promise.resolve()),
    syncAllTags: vi.fn(() => Promise.resolve()),
    initSuperSonic: vi.fn(() => Promise.resolve()),
    pullMetrics: vi.fn(() => Promise.resolve()),
    pullDimensions: vi.fn(() => Promise.resolve()),
    fullBidirectionalSync: vi.fn(() => Promise.resolve()),
  },
}));

vi.mock('@/services/supersonicApi', () => ({
  supersonicApi: {
    getSemanticDiff: vi.fn(() => Promise.resolve({ localMetrics: 10, superSonicMetrics: 8, localDimensions: 5, superSonicDimensions: 4, missingInSuperSonic: [] })),
    pullFromSuperSonic: vi.fn(() => Promise.resolve()),
    syncPermissions: vi.fn(() => Promise.resolve()),
    syncAllUsers: vi.fn(() => Promise.resolve()),
    refreshSchemaMappings: vi.fn(() => Promise.resolve()),
  },
  SemanticDiff: undefined,
}));

describe('SemanticSync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders semantic sync page with title', async () => {
    render(<SemanticSync />);
    expect(screen.getByText('语义同步管理')).toBeInTheDocument();
  });

  it('renders sync status after loading', async () => {
    const { container } = render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  it('renders sync buttons', async () => {
    render(<SemanticSync />);
    await waitFor(() => {
      const syncBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('同步指标'));
      expect(syncBtn).toBeTruthy();
    });
  });

  it('displays synced metrics count', async () => {
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('已同步指标')).toBeInTheDocument();
    });
  });

  it('displays synced dimensions count', async () => {
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('已同步维度')).toBeInTheDocument();
    });
  });

  it('displays synced tags count', async () => {
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('已同步标签')).toBeInTheDocument();
    });
  });

  it('displays SuperSonic connected status', async () => {
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('已连接')).toBeInTheDocument();
    });
  });

  it('displays last sync time', async () => {
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText(/上次同步时间/)).toBeInTheDocument();
    });
  });

  it('displays semantic diff section', async () => {
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义差异对比')).toBeInTheDocument();
    });
  });

  it('displays diff metrics counts', async () => {
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('本地指标')).toBeInTheDocument();
      expect(screen.getByText('SuperSonic指标')).toBeInTheDocument();
    });
  });

  it('clicks sync metrics button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步指标'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(semanticApi.syncAllMetrics).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('指标同步完成');
    });
  });

  it('clicks sync dimensions button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步维度'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(semanticApi.syncAllDimensions).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('维度同步完成');
    });
  });

  it('clicks sync tags button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步标签'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(semanticApi.syncAllTags).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('标签同步完成');
    });
  });

  it('clicks pull from SuperSonic button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('从 SuperSonic 拉取'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(supersonicApi.pullFromSuperSonic).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('从 SuperSonic 拉取完成');
    });
  });

  it('clicks sync permissions button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步权限'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(supersonicApi.syncPermissions).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('权限同步完成');
    });
  });

  it('clicks sync users button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步用户'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(supersonicApi.syncAllUsers).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('用户同步完成');
    });
  });

  it('clicks refresh schema mappings button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('刷新Schema映射'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(supersonicApi.refreshSchemaMappings).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('Schema映射刷新完成');
    });
  });

  it('clicks init SuperSonic button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('初始化SuperSonic'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(semanticApi.initSuperSonic).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('SuperSonic 初始化完成');
    });
  });

  it('clicks pull metrics button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('拉取指标'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(semanticApi.pullMetrics).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('指标拉取完成');
    });
  });

  it('clicks pull dimensions button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('拉取维度'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(semanticApi.pullDimensions).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('维度拉取完成');
    });
  });

  it('clicks bidirectional sync button and calls API', async () => {
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('全量双向同步'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(semanticApi.fullBidirectionalSync).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('全量双向同步完成');
    });
  });

  it('handles sync error gracefully', async () => {
    (semanticApi.syncAllMetrics as any).mockRejectedValueOnce(new Error('sync failed'));
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步指标'));
    expect(btn).toBeTruthy();
    await user.click(btn!);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('同步失败，请检查 SuperSonic 配置');
    });
  });

  it('handles getSyncStatus error', async () => {
    (semanticApi.getSyncStatus as any).mockRejectedValueOnce(new Error('status failed'));
    render(<SemanticSync />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('status failed');
    });
  });

  it('handles getSemanticDiff error', async () => {
    (supersonicApi.getSemanticDiff as any).mockRejectedValueOnce(new Error('diff failed'));
    render(<SemanticSync />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('diff failed');
    });
  });

  it('displays SuperSonic disconnected status', async () => {
    (semanticApi.getSyncStatus as any).mockResolvedValueOnce({
      lastSyncTime: null, syncedMetrics: 0, syncedDimensions: 0, syncedTags: 0, superSonicAvailable: false,
    });
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('未连接')).toBeInTheDocument();
    });
  });

  it('displays missingInSuperSonic items in diff', async () => {
    (supersonicApi.getSemanticDiff as any).mockResolvedValueOnce({
      localMetrics: 10, superSonicMetrics: 8, localDimensions: 5, superSonicDimensions: 4,
      missingInSuperSonic: ['METRIC_A', 'METRIC_B'],
    });
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('METRIC_A')).toBeInTheDocument();
      expect(screen.getByText('METRIC_B')).toBeInTheDocument();
      expect(screen.getByText('仅在本地存在的指标（需要推送）')).toBeInTheDocument();
    });
  });

  it('disables buttons while sync is in progress', async () => {
    let resolveSync: () => void = () => {};
    (semanticApi.syncAllMetrics as any).mockImplementationOnce(() => new Promise<void>(resolve => { resolveSync = resolve; }));
    const user = userEvent.setup();
    render(<SemanticSync />);
    await waitFor(() => {
      expect(screen.getByText('语义同步管理')).toBeInTheDocument();
    });
    const metricsBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步指标'));
    expect(metricsBtn).toBeTruthy();
    await user.click(metricsBtn!);
    await waitFor(() => {
      const dimBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('同步维度'));
      if (dimBtn) {
        expect(dimBtn).toBeDisabled();
      }
    });
    resolveSync();
  });
});
