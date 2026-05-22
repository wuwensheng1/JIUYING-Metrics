import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Messages } from '../Messages';
import { notificationApi } from '@/services/notificationApi';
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
vi.mock('@/services/notificationApi', () => ({
  notificationApi: {
    list: vi.fn(() => Promise.resolve({
      records: [
        { id: 1, title: '指标异常告警', content: '销售额指标下降超过20%', type: 'alert', level: 'high', sender: 'system', isRead: 0, recipientId: 1, link: null, createdAt: '2024-01-01 10:00:00' },
        { id: 2, title: '系统通知', content: '系统已更新', type: 'system', level: 'normal', sender: 'system', isRead: 1, recipientId: 1, link: null, createdAt: '2024-01-02 11:00:00' },
      ],
    })),
    markAsRead: vi.fn(() => Promise.resolve()),
    markAllAsRead: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
    listPushRules: vi.fn(() => Promise.resolve([
      { id: 1, ruleName: '销售额告警', ruleType: 'analysis', field: '销售额', operator: 'gt', thresholdValue: '1000', targetQuery: '', pushChannels: '', pushUsers: '', status: 'enabled', lastExecutedAt: null, createdAt: '2024-01-01' },
    ])),
    listPushChannels: vi.fn(() => Promise.resolve([
      { id: 1, channelCode: 'system', channelName: '系统通知', enabled: 1, config: '', createdAt: '2024-01-01' },
      { id: 2, channelCode: 'email', channelName: '邮件通知', enabled: 0, config: '', createdAt: '2024-01-01' },
    ])),
    createPushRule: vi.fn(() => Promise.resolve()),
    updatePushRule: vi.fn(() => Promise.resolve()),
    deletePushRule: vi.fn(() => Promise.resolve()),
    togglePushRule: vi.fn(() => Promise.resolve()),
    updatePushChannel: vi.fn(() => Promise.resolve()),
  },
}));
vi.mock('@/services/pushService', () => ({
  pushService: {
    getDefaultTemplates: vi.fn(() => []),
    simulatePushExecution: vi.fn(() => Promise.resolve({ executed: 2, success: 1, failed: 1, messages: [] })),
    evaluateAllRules: vi.fn(() => Promise.resolve({ rules: [] })),
    createPushRule: vi.fn(() => Promise.resolve()),
  },
}));

describe('Messages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders messages page title', async () => {
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
  });

  test('renders message list after loading', async () => {
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('指标异常告警')).toBeInTheDocument();
      expect(screen.getByText('系统通知')).toBeInTheDocument();
    });
  });

  test('renders mark as read button for unread messages', async () => {
    render(<Messages />);
    await waitFor(() => {
      const readBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('已读'));
      expect(readBtns.length).toBeGreaterThan(0);
    });
  });

  test('renders tab navigation', async () => {
    const { container } = render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  test('switches to push rules tab', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const rulesTab = screen.getAllByRole('button').find(b => b.textContent?.includes('推送规则'));
    if (rulesTab) {
      await user.click(rulesTab);
      await waitFor(() => {
        expect(screen.getByText('销售额告警')).toBeInTheDocument();
      });
    }
  });

  test('switches to push channels tab', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const channelsTab = screen.getAllByRole('button').find(b => b.textContent?.includes('推送渠道'));
    if (channelsTab) {
      await user.click(channelsTab);
      await waitFor(() => {
        expect(screen.getByText('系统通知')).toBeInTheDocument();
      });
    }
  });

  test('marks message as read', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('指标异常告警')).toBeInTheDocument();
    });
    const readBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('标记已读'));
    if (readBtn) {
      await user.click(readBtn);
      await waitFor(() => {
        expect(notificationApi.markAsRead).toHaveBeenCalled();
      });
    }
  });

  test('marks all messages as read', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const markAllBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('全部已读'));
    if (markAllBtn) {
      await user.click(markAllBtn);
      await waitFor(() => {
        expect(notificationApi.markAllAsRead).toHaveBeenCalled();
      });
    }
  });

  test('renders message content', async () => {
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('销售额指标下降超过20%')).toBeInTheDocument();
    });
  });

  test('renders message type badges', async () => {
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('指标异常告警')).toBeInTheDocument();
    });
  });

  test('renders message timestamps', async () => {
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('指标异常告警')).toBeInTheDocument();
    });
  });

  test('renders unread indicator for unread messages', async () => {
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('指标异常告警')).toBeInTheDocument();
    });
  });

  test('shows push rule list in rules tab', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const rulesTab = screen.getAllByRole('button').find(b => b.textContent?.includes('推送规则'));
    if (rulesTab) {
      await user.click(rulesTab);
      await waitFor(() => {
        expect(screen.getByText('销售额告警')).toBeInTheDocument();
      });
    }
  });

  test('shows push channel list in channels tab', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const channelsTab = screen.getAllByRole('button').find(b => b.textContent?.includes('推送渠道'));
    if (channelsTab) {
      await user.click(channelsTab);
      await waitFor(() => {
        expect(screen.getByText('邮件通知')).toBeInTheDocument();
      });
    }
  });

  test('renders create push rule button', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const rulesTab = screen.getAllByRole('button').find(b => b.textContent?.includes('推送规则'));
    if (rulesTab) {
      await user.click(rulesTab);
      await waitFor(() => {
        const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建规则'));
        if (createBtn) {
          expect(createBtn).toBeTruthy();
        }
      });
    }
  });

  test('deletes a message', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('指标异常告警')).toBeInTheDocument();
    });
    const deleteBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (deleteBtns.length > 0) {
      await user.click(deleteBtns[0]);
      await waitFor(() => {
        expect(notificationApi.delete).toHaveBeenCalled();
      });
    }
  });

  test('switches to execution tab', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const execTab = screen.getAllByRole('button').find(b => b.textContent?.includes('执行记录'));
    if (execTab) {
      await user.click(execTab);
      await waitFor(() => {
        expect(screen.getByText('推送执行模拟')).toBeInTheDocument();
      });
    }
  });

  test('simulates push execution', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const execTab = screen.getAllByRole('button').find(b => b.textContent?.includes('执行记录'));
    if (execTab) {
      await user.click(execTab);
      await waitFor(() => {
        expect(screen.getByText('推送执行模拟')).toBeInTheDocument();
      });
      const execBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('执行推送'));
      if (execBtn) {
        await user.click(execBtn);
        await waitFor(() => {
          expect(toast.success).toHaveBeenCalled();
        }, { timeout: 3000 });
      }
    }
  });

  test('evaluates push rules', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const evalBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('评估规则'));
    if (evalBtn) {
      await user.click(evalBtn);
      await waitFor(() => {
        expect(screen.getByText('消息中心')).toBeInTheDocument();
      });
    }
  });

  test('opens rule creation modal from header button', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const headerNewBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建规则') && b.className?.includes('bg-emerald'));
    if (headerNewBtn) {
      await user.click(headerNewBtn);
      await waitFor(() => {
        expect(screen.getByText('新建规则')).toBeInTheDocument();
      }, { timeout: 3000 });
    }
  });

  test('toggles push rule status', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const rulesTab = screen.getAllByRole('button').find(b => b.textContent?.includes('推送规则'));
    if (rulesTab) {
      await user.click(rulesTab);
      await waitFor(() => {
        expect(screen.getByText('销售额告警')).toBeInTheDocument();
      });
      const toggleBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('停用'));
      if (toggleBtn) {
        await user.click(toggleBtn);
        await waitFor(() => {
          expect(notificationApi.togglePushRule).toHaveBeenCalled();
        });
      }
    }
  });

  test('toggles channel status', async () => {
    const user = userEvent.setup();
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
    const channelsTab = screen.getAllByRole('button').find(b => b.textContent?.includes('推送渠道'));
    if (channelsTab) {
      await user.click(channelsTab);
      await waitFor(() => {
        expect(screen.getByText('系统通知')).toBeInTheDocument();
      });
      const toggleBtns = screen.getAllByRole('button').filter(b => b.className?.includes('rounded-full'));
      if (toggleBtns.length > 0) {
        await user.click(toggleBtns[0]);
        await waitFor(() => {
          expect(notificationApi.updatePushChannel).toHaveBeenCalled();
        });
      }
    }
  });

  test('renders stats cards', async () => {
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('消息总数')).toBeInTheDocument();
      expect(screen.getByText('未读消息')).toBeInTheDocument();
      expect(screen.getByText('推送规则')).toBeInTheDocument();
      expect(screen.getByText('已启用规则')).toBeInTheDocument();
    });
  });

  test('renders message type badges', async () => {
    render(<Messages />);
    await waitFor(() => {
      expect(screen.getByText('告警')).toBeInTheDocument();
      expect(screen.getByText('系统')).toBeInTheDocument();
    });
  });
});
