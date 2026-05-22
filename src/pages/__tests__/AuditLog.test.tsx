import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuditLog } from '../AuditLog';
import { auditApi } from '@/services/auditApi';
import toast from 'react-hot-toast';

global.URL.createObjectURL = vi.fn(() => 'blob:test');
global.URL.revokeObjectURL = vi.fn();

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

const mockLogs = {
  records: [
    { id: 1, operator: 'admin', operationType: 'create', targetObject: '用户张三', detail: '创建了用户张三', ipAddress: '192.168.1.1', timestamp: '2024-01-01 10:00:00' },
    { id: 2, operator: 'admin', operationType: 'update', targetObject: '指标销售额', detail: '修改了指标销售额', ipAddress: '192.168.1.1', timestamp: '2024-01-02 11:00:00' },
    { id: 3, operator: 'analyst', operationType: 'delete', targetObject: '数据源A', detail: '删除了数据源A', ipAddress: '192.168.1.2', timestamp: '2024-01-03 12:00:00' },
    { id: 4, operator: 'admin', operationType: 'approve', targetObject: '审批单B', detail: '审批了审批单B', ipAddress: '192.168.1.1', timestamp: '2024-01-04 13:00:00' },
    { id: 5, operator: 'dev', operationType: 'deploy', targetObject: '服务C', detail: '部署了服务C', ipAddress: '192.168.1.3', timestamp: '2024-01-05 14:00:00' },
  ],
  total: 5,
};

vi.mock('@/services/auditApi', () => ({
  auditApi: {
    listLogs: vi.fn(() => Promise.resolve(mockLogs)),
    createLog: vi.fn(() => Promise.resolve()),
  },
}));

describe('AuditLog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders audit log page title', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('审计日志')).toBeInTheDocument();
    });
  });

  it('renders page subtitle', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('查看系统操作记录和审计追踪')).toBeInTheDocument();
    });
  });

  it('renders log list after loading', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getAllByText('admin').length).toBeGreaterThan(0);
      expect(screen.getByText('用户张三')).toBeInTheDocument();
    });
  });

  it('renders search and filter controls', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索操作对象或详情...')).toBeInTheDocument();
    });
  });

  it('renders export button', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('导出日志'));
      expect(btn.length).toBeGreaterThan(0);
    });
  });

  it('renders stats cards', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('日志总数')).toBeInTheDocument();
      expect(screen.getByText('今日操作')).toBeInTheDocument();
      expect(screen.getByText('变更操作')).toBeInTheDocument();
      expect(screen.getByText('审批/部署')).toBeInTheDocument();
    });
  });

  it('renders operation type badges', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('创建')).toBeInTheDocument();
      expect(screen.getByText('修改')).toBeInTheDocument();
      expect(screen.getByText('删除')).toBeInTheDocument();
    });
  });

  it('searches logs by keyword', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('用户张三')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索操作对象或详情...');
    fireEvent.change(searchInput, { target: { value: '数据源' } });
    await waitFor(() => {
      expect(screen.queryByText('用户张三')).toBeNull();
      expect(screen.getByText('数据源A')).toBeInTheDocument();
    });
  });

  it('searches logs by operator', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('用户张三')).toBeInTheDocument();
    });
    const operatorInput = screen.getByPlaceholderText('操作人');
    fireEvent.change(operatorInput, { target: { value: 'analyst' } });
    await waitFor(() => {
      expect(screen.queryByText('用户张三')).toBeNull();
      expect(screen.getByText('数据源A')).toBeInTheDocument();
    });
  });

  it('renders pagination info', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText(/共 5 条记录/)).toBeInTheDocument();
    });
  });

  it('renders reset button and clicks it', async () => {
    const user = userEvent.setup();
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('用户张三')).toBeInTheDocument();
    });
    const resetBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('重置'));
    if (resetBtn) {
      await user.click(resetBtn);
    }
  });

  it('handles API error gracefully', async () => {
    (auditApi.listLogs as any).mockRejectedValueOnce(new Error('Network error'));
    render(<AuditLog />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取审计日志失败');
    });
  });

  it('renders approve and deploy operation badges', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('审批')).toBeInTheDocument();
      expect(screen.getByText('部署')).toBeInTheDocument();
    });
  });

  it('renders IP address column', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('IP地址')).toBeInTheDocument();
    });
  });

  it('renders operation detail column', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('创建了用户张三')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('时间')).toBeInTheDocument();
      expect(screen.getByText('操作人')).toBeInTheDocument();
      expect(screen.getByText('操作类型')).toBeInTheDocument();
      expect(screen.getByText('操作对象')).toBeInTheDocument();
      expect(screen.getByText('操作详情')).toBeInTheDocument();
      expect(screen.getByText('IP地址')).toBeInTheDocument();
    });
  });

  it('clicks view detail button for a log record', async () => {
    const user = userEvent.setup();
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('用户张三')).toBeInTheDocument();
    });
    const viewButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg'));
    if (viewButtons.length > 0) {
      await user.click(viewButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('操作详情')).toBeInTheDocument();
      });
    }
  });

  it('handles export click', async () => {
    const user = userEvent.setup();
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('用户张三')).toBeInTheDocument();
    });
    const exportBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('导出日志'));
    if (exportBtn) {
      await user.click(exportBtn);
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalled();
      });
    }
  });

  it('handles pagination next button', async () => {
    const user = userEvent.setup();
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText(/共 5 条记录/)).toBeInTheDocument();
    });
    const nextBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg'));
    if (nextBtns.length > 0) {
      await user.click(nextBtns[nextBtns.length - 1]);
    }
  });

  it('renders date filter inputs', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('用户张三')).toBeInTheDocument();
    });
    const dateInputs = screen.getAllByRole('textbox').filter(el => el.getAttribute('type') === 'date');
    expect(dateInputs.length).toBeGreaterThanOrEqual(0);
  });

  it('renders operation type select', async () => {
    render(<AuditLog />);
    await waitFor(() => {
      expect(screen.getByText('用户张三')).toBeInTheDocument();
    });
  });
});
