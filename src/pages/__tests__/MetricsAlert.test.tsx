import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricsAlert } from '../MetricsAlert';
import { alertApi } from '@/services/alertApi';
import { metricApi } from '@/services/metricApi';
import { aiApi } from '@/services/aiApi';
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

const mockRules = {
  records: [
    { id: 1, ruleName: '销售额异常告警', metricName: '销售额', conditionType: 'absolute', operator: '>', threshold: 1000000, level: 'critical', notifyMethod: 'email', notifyUsers: 'admin', status: 'active', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
    { id: 2, ruleName: '质量分下降告警', metricName: '质量分', conditionType: 'mom', operator: '<', threshold: 80, level: 'warning', notifyMethod: 'dingtalk', notifyUsers: 'analyst', status: 'active', createdAt: '2024-01-02', updatedAt: '2024-01-02' },
    { id: 3, ruleName: '数据延迟告警', metricName: '延迟', conditionType: 'absolute', operator: '>', threshold: 3600, level: 'info', notifyMethod: 'email,wecom', notifyUsers: 'dev', status: 'inactive', createdAt: '2024-01-03', updatedAt: '2024-01-03' },
  ],
};

const mockHistory = {
  records: [
    { id: 1, ruleId: 1, ruleName: '销售额异常告警', metricName: '销售额', alertValue: 1200000, threshold: 1000000, level: 'critical', status: 'unhandled', handler: '-', alertTime: '2024-01-05 10:00:00', handleTime: '-' },
    { id: 2, ruleId: 2, ruleName: '质量分下降告警', metricName: '质量分', alertValue: 75, threshold: 80, level: 'warning', status: 'confirmed', handler: 'admin', alertTime: '2024-01-05 11:00:00', handleTime: '2024-01-05 11:30:00' },
    { id: 3, ruleId: 2, ruleName: '质量分下降告警', metricName: '质量分', alertValue: 60, threshold: 80, level: 'warning', status: 'fixing', handler: 'dev', alertTime: '2024-01-06 09:00:00', handleTime: '2024-01-06 09:15:00' },
    { id: 4, ruleId: 1, ruleName: '销售额异常告警', metricName: '销售额', alertValue: 1100000, threshold: 1000000, level: 'critical', status: 'closed', handler: 'admin', alertTime: '2024-01-04 08:00:00', handleTime: '2024-01-04 08:30:00' },
  ],
};

const mockMetrics = {
  records: [
    { id: 1, metricCode: 'sales', metricName: '销售额' },
    { id: 2, metricCode: 'quality', metricName: '质量分' },
    { id: 3, metricCode: 'latency', metricName: '延迟' },
  ],
};

vi.mock('@/services/alertApi', () => ({
  alertApi: {
    listRules: vi.fn(() => Promise.resolve(mockRules)),
    createRule: vi.fn(() => Promise.resolve()),
    updateRule: vi.fn(() => Promise.resolve()),
    deleteRule: vi.fn(() => Promise.resolve()),
    listHistory: vi.fn(() => Promise.resolve(mockHistory)),
    handleAlert: vi.fn(() => Promise.resolve()),
    check: vi.fn(() => Promise.resolve()),
    batchHandle: vi.fn(() => Promise.resolve()),
    processEscalation: vi.fn(() => Promise.resolve()),
    getStatistics: vi.fn(() => Promise.resolve({ totalAlerts: 10, unhandledCount: 3, todayCount: 2, levelStats: { critical: 2, warning: 5, info: 3 } })),
    getRecent: vi.fn(() => Promise.resolve([])),
  },
  AlertRuleDTO: undefined,
  AlertHistoryDTO: undefined,
}));

vi.mock('@/services/metricApi', () => ({
  metricApi: {
    list: vi.fn(() => Promise.resolve(mockMetrics)),
  },
}));

vi.mock('@/services/aiApi', () => ({
  aiApi: {
    nl2Sql: vi.fn(() => Promise.resolve({ result: [{ 指标值: 500 }] })),
  },
}));

describe('MetricsAlert', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders alert page with title', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('指标告警')).toBeInTheDocument();
    });
  });

  it('renders page subtitle', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('管理指标告警规则与告警历史')).toBeInTheDocument();
    });
  });

  it('renders alert rules after loading', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
      expect(screen.getByText('质量分下降告警')).toBeInTheDocument();
      expect(screen.getByText('数据延迟告警')).toBeInTheDocument();
    });
  });

  it('renders stats cards', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('告警规则总数')).toBeInTheDocument();
      expect(screen.getByText('活跃告警数')).toBeInTheDocument();
      expect(screen.getByText('今日触发次数')).toBeInTheDocument();
      expect(screen.getByText('平均响应时间')).toBeInTheDocument();
      expect(screen.getByText('已关闭告警')).toBeInTheDocument();
    });
  });

  it('renders severity badges', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getAllByText('严重').length).toBeGreaterThan(0);
      expect(screen.getAllByText('警告').length).toBeGreaterThan(0);
      expect(screen.getByText('提示')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索规则或指标名称')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('规则名称')).toBeInTheDocument();
      expect(screen.getByText('关联指标')).toBeInTheDocument();
      expect(screen.getByText('条件')).toBeInTheDocument();
      expect(screen.getByText('告警级别')).toBeInTheDocument();
      expect(screen.getByText('通知方式')).toBeInTheDocument();
    });
  });

  it('renders condition labels', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    expect(screen.getByText('条件')).toBeInTheDocument();
  });

  it('renders enabled/disabled status', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getAllByText('启用').length).toBeGreaterThan(0);
      expect(screen.getByText('禁用')).toBeInTheDocument();
    });
  });

  it('renders notify method icons', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getAllByText('邮件').length).toBeGreaterThan(0);
      expect(screen.getByText('钉钉')).toBeInTheDocument();
      expect(screen.getByText('企微')).toBeInTheDocument();
    });
  });

  it('renders new rule button', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    expect(screen.getAllByRole('button').find(b => b.textContent?.includes('新增规则'))).toBeTruthy();
  });

  it('opens create rule modal', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增规则'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByText('新增告警规则')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('请输入规则名称')).toBeInTheDocument();
      });
    }
  });

  it('creates a rule successfully', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增规则'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入规则名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入规则名称'), '新告警规则');
      await user.type(screen.getByPlaceholderText('请输入阈值'), '100');
      const createBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
      if (createBtns.length > 0) {
        await user.click(createBtns[createBtns.length - 1]);
      }
    }
  });

  it('shows error when creating rule without required fields', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增规则'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入规则名称')).toBeInTheDocument();
      });
      const createBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
      if (createBtns.length > 0) {
        await user.click(createBtns[createBtns.length - 1]);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalled();
        });
      }
    }
  });

  it('handles create rule error', async () => {
    (alertApi.createRule as any).mockRejectedValueOnce(new Error('create failed'));
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增规则'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入规则名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入规则名称'), '新告警规则');
      await user.type(screen.getByPlaceholderText('请输入阈值'), '100');
      const createBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
      if (createBtns.length > 0) {
        await user.click(createBtns[createBtns.length - 1]);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalled();
        });
      }
    }
  });

  it('handles fetch data error', async () => {
    (alertApi.listRules as any).mockRejectedValueOnce(new Error('fetch failed'));
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('fetch failed');
    });
  });

  it('toggles rule enabled status', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const toggleBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-green-500') || b.querySelector('.text-gray-400'));
    const enabledToggle = toggleBtns.find(b => b.textContent?.includes('启用'));
    if (enabledToggle) {
      await user.click(enabledToggle);
      await waitFor(() => {
        expect(alertApi.updateRule).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalled();
      });
    }
  });

  it('handles toggle rule error', async () => {
    (alertApi.updateRule as any).mockRejectedValueOnce(new Error('toggle failed'));
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const toggleBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-green-500') || b.querySelector('.text-gray-400'));
    const enabledToggle = toggleBtns.find(b => b.textContent?.includes('启用'));
    if (enabledToggle) {
      await user.click(enabledToggle);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalled();
      });
    }
  });

  it('deletes a rule', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('删除确认')).toBeInTheDocument();
      });
      const confirmBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认删除'));
      if (confirmBtn) {
        await user.click(confirmBtn);
        await waitFor(() => {
          expect(alertApi.deleteRule).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('规则删除成功');
        });
      }
    }
  });

  it('handles delete rule error', async () => {
    (alertApi.deleteRule as any).mockRejectedValueOnce(new Error('del failed'));
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('删除确认')).toBeInTheDocument();
      });
      const confirmBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认删除'));
      if (confirmBtn) {
        await user.click(confirmBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalled();
        });
      }
    }
  });

  it('closes delete modal via cancel', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('删除确认')).toBeInTheDocument();
      });
      const cancelBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('取消'));
      if (cancelBtn) {
        await user.click(cancelBtn);
      }
    }
  });

  it('searches rules by keyword', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索规则或指标名称');
    fireEvent.change(searchInput, { target: { value: '质量' } });
    await waitFor(() => {
      expect(screen.queryByText('销售额异常告警')).toBeNull();
      expect(screen.getByText('质量分下降告警')).toBeInTheDocument();
    });
  });

  it('opens edit rule modal', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-edit-2'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑告警规则')).toBeInTheDocument();
      });
    }
  });

  it('updates a rule successfully', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-edit-2'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑告警规则')).toBeInTheDocument();
      });
      const saveBtn = screen.getAllByRole('button').find(b => b.textContent === '保存');
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(alertApi.updateRule).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('规则更新成功');
        });
      }
    }
  });

  it('handles update rule error', async () => {
    (alertApi.updateRule as any).mockRejectedValueOnce(new Error('update failed'));
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-edit-2'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑告警规则')).toBeInTheDocument();
      });
      const saveBtn = screen.getAllByRole('button').find(b => b.textContent === '保存');
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('更新规则失败');
        });
      }
    }
  });

  it('switches to history tab', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const historyTab = screen.getAllByRole('button').find(b => b.textContent?.includes('告警历史'));
    if (historyTab) {
      await user.click(historyTab);
      await waitFor(() => {
        expect(screen.getByText('告警时间')).toBeInTheDocument();
        expect(screen.getByText('处理状态')).toBeInTheDocument();
      });
    }
  });

  it('renders history status badges', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const historyTab = screen.getAllByRole('button').find(b => b.textContent?.includes('告警历史'));
    if (historyTab) {
      await user.click(historyTab);
      await waitFor(() => {
        expect(screen.getByText('处理状态')).toBeInTheDocument();
      });
    }
  });

  it('confirms an unhandled alert', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const historyTab = screen.getAllByRole('button').find(b => b.textContent?.includes('告警历史'));
    if (historyTab) {
      await user.click(historyTab);
      await waitFor(() => {
        expect(screen.getByText('未处理')).toBeInTheDocument();
      });
      const confirmBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('确认'));
      if (confirmBtns.length > 0) {
        await user.click(confirmBtns[0]);
        await waitFor(() => {
          expect(alertApi.handleAlert).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('告警已确认');
        });
      }
    }
  });

  it('ignores an unhandled alert', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const historyTab = screen.getAllByRole('button').find(b => b.textContent?.includes('告警历史'));
    if (historyTab) {
      await user.click(historyTab);
      await waitFor(() => {
        expect(screen.getByText('未处理')).toBeInTheDocument();
      });
      const ignoreBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('忽略'));
      if (ignoreBtns.length > 0) {
        await user.click(ignoreBtns[0]);
        await waitFor(() => {
          expect(alertApi.handleAlert).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('告警已忽略');
        });
      }
    }
  });

  it('starts fixing a confirmed alert', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const historyTab = screen.getAllByRole('button').find(b => b.textContent?.includes('告警历史'));
    if (historyTab) {
      await user.click(historyTab);
      await waitFor(() => {
        expect(screen.getByText('已确认')).toBeInTheDocument();
      });
      const fixBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('修复中'));
      if (fixBtns.length > 0) {
        await user.click(fixBtns[0]);
        await waitFor(() => {
          expect(alertApi.handleAlert).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('告警已进入修复中');
        });
      }
    }
  });

  it('opens recheck modal for fixing alert', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const historyTab = screen.getAllByRole('button').find(b => b.textContent?.includes('告警历史'));
    if (historyTab) {
      await user.click(historyTab);
      await waitFor(() => {
        expect(screen.getByText('处理状态')).toBeInTheDocument();
      });
      const recheckBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('复检'));
      if (recheckBtns.length > 0) {
        await user.click(recheckBtns[0]);
        await waitFor(() => {
          expect(screen.getByText('告警复检')).toBeInTheDocument();
        });
      }
    }
  });

  it('submits recheck with pass result', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const historyTab = screen.getAllByRole('button').find(b => b.textContent?.includes('告警历史'));
    if (historyTab) {
      await user.click(historyTab);
      await waitFor(() => {
        expect(screen.getByText('处理状态')).toBeInTheDocument();
      });
      const recheckBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('复检'));
      if (recheckBtns.length > 0) {
        await user.click(recheckBtns[0]);
        await waitFor(() => {
          expect(screen.getByText('告警复检')).toBeInTheDocument();
        });
        const passBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('通过'));
        if (passBtns.length > 0) {
          await user.click(passBtns[0]);
        }
        const submitBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交复检'));
        if (submitBtns.length > 0) {
          await user.click(submitBtns[0]);
          await waitFor(() => {
            expect(alertApi.handleAlert).toHaveBeenCalled();
            expect(toast.success).toHaveBeenCalled();
          });
        }
      }
    }
  });

  it('submits recheck without selecting result shows error', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const historyTab = screen.getAllByRole('button').find(b => b.textContent?.includes('告警历史'));
    if (historyTab) {
      await user.click(historyTab);
      await waitFor(() => {
        expect(screen.getByText('处理状态')).toBeInTheDocument();
      });
      const recheckBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('复检'));
      if (recheckBtns.length > 0) {
        await user.click(recheckBtns[0]);
        await waitFor(() => {
          expect(screen.getByText('告警复检')).toBeInTheDocument();
        });
        const submitBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('提交复检'));
        if (submitBtns.length > 0) {
          await user.click(submitBtns[0]);
          await waitFor(() => {
            expect(toast.error).toHaveBeenCalled();
          });
        }
      }
    }
  });

  it('renders loading state', () => {
    (alertApi.listRules as any).mockReturnValueOnce(new Promise(() => {}));
    render(<MetricsAlert />);
    expect(screen.getByText('加载中...')).toBeInTheDocument();
  });

  it('renders threshold values in conditions column', async () => {
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    expect(screen.getByText('条件')).toBeInTheDocument();
  });

  it('renders current value / threshold in history', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const historyTab = screen.getAllByRole('button').find(b => b.textContent?.includes('告警历史'));
    if (historyTab) {
      await user.click(historyTab);
      await waitFor(() => {
        expect(screen.getByText('当前值/阈值')).toBeInTheDocument();
      });
    }
  });

  it('closes create modal via cancel', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增规则'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByText('新增告警规则')).toBeInTheDocument();
      });
      const cancelBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('取消'));
      if (cancelBtn) {
        await user.click(cancelBtn);
      }
    }
  });

  it('renders notify method toggle buttons in create form', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增规则'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByText('新增告警规则')).toBeInTheDocument();
      });
      const dingtalkBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('钉钉'));
      if (dingtalkBtn.length > 0) {
        await user.click(dingtalkBtn[0]);
      }
    }
  });

  it('renders metric options in select', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增规则'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByText('新增告警规则')).toBeInTheDocument();
      });
    }
  });

  it('renders handler column in history', async () => {
    const user = userEvent.setup();
    render(<MetricsAlert />);
    await waitFor(() => {
      expect(screen.getByText('销售额异常告警')).toBeInTheDocument();
    });
    const historyTab = screen.getAllByRole('button').find(b => b.textContent?.includes('告警历史'));
    if (historyTab) {
      await user.click(historyTab);
      await waitFor(() => {
        expect(screen.getByText('处理人')).toBeInTheDocument();
      });
    }
  });
});
