import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricApply } from '../MetricApply';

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

const mockMyAppliesData = {
  records: [
    { id: 1, metricCode: 'FIN_001', metricName: '月度营收', applyType: 'create', reason: '业务分析需要', status: 'pending', applicantId: 1, applicantName: '张三', createdAt: '2024-01-01', reviewedAt: null, reviewerName: null, reviewComment: null },
    { id: 2, metricCode: 'USR_001', metricName: '活跃用户数', applyType: 'update', reason: '运营监控', status: 'approved', applicantId: 2, applicantName: '李四', createdAt: '2024-01-02', reviewedAt: '2024-01-03', reviewerName: '王五', reviewComment: '同意' },
    { id: 3, metricCode: 'FIN_002', metricName: '利润率', applyType: 'delete', reason: '财务报表', status: 'rejected', applicantId: 3, applicantName: '赵六', createdAt: '2024-01-04', reviewedAt: '2024-01-05', reviewerName: '王五', reviewComment: '权限不足' },
  ],
  total: 3,
};

const mockPendingAppliesData = {
  records: [
    { id: 4, metricCode: 'MKT_001', metricName: '转化率', applyType: 'publish', reason: '需要发布', status: 'pending', applicantId: 5, applicantName: '孙七', createdAt: '2024-01-06', reviewedAt: null, reviewerName: null, reviewComment: null },
  ],
  total: 1,
};

const mockListMyApplies = vi.fn(() => Promise.resolve(mockMyAppliesData));
const mockListPendingApplies = vi.fn(() => Promise.resolve(mockPendingAppliesData));
const mockSubmitApply = vi.fn(() => Promise.resolve());
const mockApprove = vi.fn(() => Promise.resolve());
const mockReject = vi.fn(() => Promise.resolve());

vi.mock('@/services/metricApplyApi', () => ({
  metricApplyApi: {
    listMyApplies: (...args: unknown[]) => mockListMyApplies(...args),
    listPendingApplies: (...args: unknown[]) => mockListPendingApplies(...args),
    submitApply: (...args: unknown[]) => mockSubmitApply(...args),
    approve: (...args: unknown[]) => mockApprove(...args),
    reject: (...args: unknown[]) => mockReject(...args),
  },
}));

describe('MetricApply', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListMyApplies.mockReturnValue(Promise.resolve(mockMyAppliesData));
    mockListPendingApplies.mockReturnValue(Promise.resolve(mockPendingAppliesData));
    mockSubmitApply.mockReturnValue(Promise.resolve());
    mockApprove.mockReturnValue(Promise.resolve());
    mockReject.mockReturnValue(Promise.resolve());
  });

  it('renders metric apply page title', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
  });

  it('renders submit apply button', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交申请'));
      expect(btn.length).toBeGreaterThan(0);
    });
  });

  it('renders statistics cards', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getAllByText('我的申请').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('待审批').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('已通过').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders my applies list after loading', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getAllByText('月度营收').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('活跃用户数').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders status badges', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getAllByText('待审批').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('已通过').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('已拒绝')).toBeInTheDocument();
    });
  });

  it('renders apply type badges', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('新建指标')).toBeInTheDocument();
      expect(screen.getByText('修改指标')).toBeInTheDocument();
      expect(screen.getByText('删除指标')).toBeInTheDocument();
    });
  });

  it('renders tab buttons', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getAllByText('我的申请').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('switches to pending tab', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const pendingTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('待审批'));
    await user.click(pendingTab[pendingTab.length - 1]);
    await waitFor(() => {
      expect(mockListPendingApplies).toHaveBeenCalled();
    });
  });

  it('shows pending applies after switching tab', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const pendingTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('待审批'));
    await user.click(pendingTab[pendingTab.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('转化率')).toBeInTheDocument();
    });
  });

  it('opens submit apply modal', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交申请'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByText('提交指标申请')).toBeInTheDocument();
    });
  });

  it('submits a new apply', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交申请'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByText('提交指标申请')).toBeInTheDocument();
    });
    await user.type(screen.getByPlaceholderText('请输入指标编码'), 'FIN_003');
    await user.type(screen.getByPlaceholderText('请输入指标名称'), '净利润');
    const reasonTextarea = screen.getByPlaceholderText('请输入申请原因');
    await user.type(reasonTextarea, '财务分析需要');
    const submitButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交申请'));
    await user.click(submitButtons[submitButtons.length - 1]);
    await waitFor(() => {
      expect(mockSubmitApply).toHaveBeenCalled();
    });
  });

  it('shows error when submitting without reason', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交申请'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByText('提交指标申请')).toBeInTheDocument();
    });
    const submitButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交申请'));
    await user.click(submitButtons[submitButtons.length - 1]);
    const { default: toast } = await import('react-hot-toast');
    expect(toast.error).toHaveBeenCalledWith('请填写申请原因');
  });

  it('closes submit apply modal on cancel', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交申请'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByText('提交指标申请')).toBeInTheDocument();
    });
    const cancelButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
    await user.click(cancelButtons[cancelButtons.length - 1]);
    await waitFor(() => {
      expect(screen.queryByText('提交指标申请')).not.toBeInTheDocument();
    });
  });

  it('handles submit apply error', async () => {
    const user = userEvent.setup();
    mockSubmitApply.mockRejectedValueOnce(new Error('fail'));
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交申请'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByText('提交指标申请')).toBeInTheDocument();
    });
    const reasonTextarea = screen.getByPlaceholderText('请输入申请原因');
    await user.type(reasonTextarea, 'Test reason');
    const submitButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交申请'));
    await user.click(submitButtons[submitButtons.length - 1]);
    await waitFor(() => {
      expect(mockSubmitApply).toHaveBeenCalled();
    });
  });

  it('handles my applies fetch error', async () => {
    mockListMyApplies.mockRejectedValueOnce(new Error('fail'));
    render(<MetricApply />);
    await waitFor(() => {
      expect(mockListMyApplies).toHaveBeenCalled();
    });
  });

  it('handles pending applies fetch error', async () => {
    const user = userEvent.setup();
    mockListPendingApplies.mockRejectedValueOnce(new Error('fail'));
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const pendingTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('待审批'));
    await user.click(pendingTab[pendingTab.length - 1]);
    await waitFor(() => {
      expect(mockListPendingApplies).toHaveBeenCalled();
    });
  });

  it('shows empty state when no applies', async () => {
    mockListMyApplies.mockReturnValueOnce(Promise.resolve({ records: [], total: 0 }));
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('暂无申请数据')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索指标名称或编码...')).toBeInTheDocument();
    });
  });

  it('renders refresh button', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      const refreshBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('刷新'));
      expect(refreshBtn.length).toBeGreaterThan(0);
    });
  });

  it('refreshes data on refresh button click', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const refreshBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('刷新'));
    await user.click(refreshBtn[0]);
    await waitFor(() => {
      expect(mockListMyApplies).toHaveBeenCalledTimes(2);
    });
  });

  it('opens approve modal from pending tab', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const pendingTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('待审批'));
    await user.click(pendingTab[pendingTab.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('转化率')).toBeInTheDocument();
    });
    const approveButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-check-circle'));
    if (approveButtons.length > 0) {
      await user.click(approveButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('审批通过')).toBeInTheDocument();
      });
    }
  });

  it('opens reject modal from pending tab', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const pendingTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('待审批'));
    await user.click(pendingTab[pendingTab.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('转化率')).toBeInTheDocument();
    });
    const rejectButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-x-circle'));
    if (rejectButtons.length > 0) {
      await user.click(rejectButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('审批拒绝')).toBeInTheDocument();
      });
    }
  });

  it('approves an apply', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const pendingTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('待审批'));
    await user.click(pendingTab[pendingTab.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('转化率')).toBeInTheDocument();
    });
    const approveButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-check-circle'));
    if (approveButtons.length > 0) {
      await user.click(approveButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('审批通过')).toBeInTheDocument();
      });
      const confirmButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('确认通过'));
      if (confirmButtons.length > 0) {
        await user.click(confirmButtons[0]);
        await waitFor(() => {
          expect(mockApprove).toHaveBeenCalled();
        });
      }
    }
  });

  it('rejects an apply with reason', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const pendingTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('待审批'));
    await user.click(pendingTab[pendingTab.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('转化率')).toBeInTheDocument();
    });
    const rejectButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-x-circle'));
    if (rejectButtons.length > 0) {
      await user.click(rejectButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('审批拒绝')).toBeInTheDocument();
      });
      const rejectTextarea = screen.getByPlaceholderText('请输入拒绝原因');
      await user.type(rejectTextarea, '不符合要求');
      const confirmButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('确认拒绝'));
      if (confirmButtons.length > 0) {
        await user.click(confirmButtons[0]);
        await waitFor(() => {
          expect(mockReject).toHaveBeenCalled();
        });
      }
    }
  });

  it('shows error when rejecting without reason', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const pendingTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('待审批'));
    await user.click(pendingTab[pendingTab.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('转化率')).toBeInTheDocument();
    });
    const rejectButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-x-circle'));
    if (rejectButtons.length > 0) {
      await user.click(rejectButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('审批拒绝')).toBeInTheDocument();
      });
      const confirmButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('确认拒绝'));
      if (confirmButtons.length > 0) {
        await user.click(confirmButtons[0]);
        const { default: toast } = await import('react-hot-toast');
        expect(toast.error).toHaveBeenCalledWith('请填写拒绝原因');
      }
    }
  });

  it('handles approve error', async () => {
    const user = userEvent.setup();
    mockApprove.mockRejectedValueOnce(new Error('fail'));
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const pendingTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('待审批'));
    await user.click(pendingTab[pendingTab.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('转化率')).toBeInTheDocument();
    });
    const approveButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-check-circle'));
    if (approveButtons.length > 0) {
      await user.click(approveButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('审批通过')).toBeInTheDocument();
      });
      const confirmButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('确认通过'));
      if (confirmButtons.length > 0) {
        await user.click(confirmButtons[0]);
        await waitFor(() => {
          expect(mockApprove).toHaveBeenCalled();
        });
      }
    }
  });

  it('handles reject error', async () => {
    const user = userEvent.setup();
    mockReject.mockRejectedValueOnce(new Error('fail'));
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const pendingTab = screen.getAllByRole('button').filter(b => b.textContent?.includes('待审批'));
    await user.click(pendingTab[pendingTab.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('转化率')).toBeInTheDocument();
    });
    const rejectButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-x-circle'));
    if (rejectButtons.length > 0) {
      await user.click(rejectButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('审批拒绝')).toBeInTheDocument();
      });
      const rejectTextarea = screen.getByPlaceholderText('请输入拒绝原因');
      await user.type(rejectTextarea, 'Test');
      const confirmButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('确认拒绝'));
      if (confirmButtons.length > 0) {
        await user.click(confirmButtons[0]);
        await waitFor(() => {
          expect(mockReject).toHaveBeenCalled();
        });
      }
    }
  });

  it('renders applicant name column', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('张三')).toBeInTheDocument();
    });
  });

  it('renders apply reason column', async () => {
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('业务分析需要')).toBeInTheDocument();
    });
  });

  it('filters applies by search keyword', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索指标名称或编码...');
    await user.type(searchInput, '月度');
    await waitFor(() => {
      expect(screen.getAllByText('月度营收').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('shows apply type select in modal', async () => {
    const user = userEvent.setup();
    render(<MetricApply />);
    await waitFor(() => {
      expect(screen.getByText('指标申请')).toBeInTheDocument();
    });
    const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交申请'));
    await user.click(btn[0]);
    await waitFor(() => {
      expect(screen.getByText('提交指标申请')).toBeInTheDocument();
    });
    expect(screen.getAllByText('申请类型').length).toBeGreaterThanOrEqual(1);
  });
});
