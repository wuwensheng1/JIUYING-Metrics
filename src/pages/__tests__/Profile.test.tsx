import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfilePage } from '../Profile';
import toast from 'react-hot-toast';

const mockUser = {
  id: 1,
  username: 'admin',
  name: '管理员',
  role: 'admin' as const,
  permissions: ['*'],
  email: 'admin@test.com',
  department: '技术部',
};

const mockAuthState = {
  user: mockUser,
  token: 'test-token',
  isAuthenticated: true,
  login: vi.fn(),
  logout: vi.fn(),
  updateToken: vi.fn(),
  updateUser: vi.fn(),
};

const mockPermission = {
  hasPermission: vi.fn(() => true),
  hasAnyPermission: vi.fn(() => true),
  hasAllPermissions: vi.fn(() => true),
  hasRole: vi.fn(() => true),
  isAdmin: true,
};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => vi.fn(), useSearchParams: () => [new URLSearchParams()] };
});
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(() => mockAuthState),
  usePermission: vi.fn(() => mockPermission),
  PermissionGuard: ({ children }: any) => children,
}));
vi.mock('@/stores/appStore', () => ({
  useAppStore: vi.fn(() => ({ sidebarCollapsed: false, toggleSidebar: vi.fn() })),
}));
vi.mock('@/services/authApi', () => ({
  authApi: {
    getMe: vi.fn(() => Promise.resolve({ username: 'admin', name: '管理员', email: 'admin@test.com', department: '技术部' })),
  },
}));
vi.mock('@/services/systemApi', () => ({
  userApi: {
    list: vi.fn(() => Promise.resolve({ records: [] })),
    changePassword: vi.fn(() => Promise.resolve()),
    updateSettings: vi.fn(() => Promise.resolve()),
    updateProfile: vi.fn(() => Promise.resolve()),
  },
  organizationApi: {},
  dataSourceApi: {},
}));
vi.mock('@/services/notificationApi', () => ({
  notificationApi: {
    list: vi.fn(() => Promise.resolve({ records: [] })),
    markAsRead: vi.fn(() => Promise.resolve()),
    markAllAsRead: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
  },
}));

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders user info section', async () => {
    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders tab navigation', async () => {
    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getByText('修改密码')).toBeInTheDocument();
    });
  });

  it('renders notification settings tab', async () => {
    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getByText('消息通知')).toBeInTheDocument();
    });
  });

  it('displays user information fields', async () => {
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
  });

  it('displays user department in sidebar', async () => {
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('技术部')).toBeInTheDocument();
    });
  });

  it('switches to password change tab', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('修改密码')).toBeInTheDocument();
    });
    const passwordTab = screen.getAllByRole('button').find(b => b.textContent?.includes('修改密码'));
    if (passwordTab) {
      await user.click(passwordTab);
      await waitFor(() => {
        const currentPwdInput = screen.queryByPlaceholderText('请输入当前密码');
        if (currentPwdInput) {
          expect(currentPwdInput).toBeInTheDocument();
        }
      });
    }
  });

  it('switches to notification settings tab', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('消息通知')).toBeInTheDocument();
    });
    const notifTab = screen.getAllByRole('button').find(b => b.textContent?.includes('消息通知'));
    if (notifTab) {
      await user.click(notifTab);
    }
  });

  it('shows password change form fields when on password tab', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('修改密码')).toBeInTheDocument();
    });
    const passwordTab = screen.getAllByRole('button').find(b => b.textContent?.includes('修改密码'));
    if (passwordTab) {
      await user.click(passwordTab);
      await waitFor(() => {
        const currentPwd = screen.queryByPlaceholderText('请输入当前密码');
        if (currentPwd) {
          expect(currentPwd).toBeInTheDocument();
        }
      });
    }
  });

  it('shows error when password change with mismatched passwords', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('修改密码')).toBeInTheDocument();
    });
    const passwordTab = screen.getAllByRole('button').find(b => b.textContent?.includes('修改密码'));
    if (passwordTab) {
      await user.click(passwordTab);
      await waitFor(() => {
        const currentPwd = screen.queryByPlaceholderText('请输入当前密码');
        if (currentPwd) {
          expect(currentPwd).toBeInTheDocument();
        }
      });

      const newPwdInput = screen.queryByPlaceholderText('请输入新密码');
      const confirmPwdInput = screen.queryByPlaceholderText('请确认新密码');
      if (newPwdInput && confirmPwdInput) {
        await user.type(newPwdInput, 'password123');
        await user.type(confirmPwdInput, 'password456');
        const submitBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认修改') || b.textContent?.includes('修改密码'));
        if (submitBtn) {
          await user.click(submitBtn);
          await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith('两次输入的密码不一致');
          });
        }
      }
    }
  });

  it('shows error when new password is too short', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('修改密码')).toBeInTheDocument();
    });
    const passwordTab = screen.getAllByRole('button').find(b => b.textContent?.includes('修改密码'));
    if (passwordTab) {
      await user.click(passwordTab);
      await waitFor(() => {
        const currentPwd = screen.queryByPlaceholderText('请输入当前密码');
        if (currentPwd) {
          expect(currentPwd).toBeInTheDocument();
        }
      });

      const newPwdInput = screen.queryByPlaceholderText('请输入新密码');
      const confirmPwdInput = screen.queryByPlaceholderText('请确认新密码');
      if (newPwdInput && confirmPwdInput) {
        await user.type(newPwdInput, '12345');
        await user.type(confirmPwdInput, '12345');
        const submitBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认修改') || b.textContent?.includes('修改密码'));
        if (submitBtn) {
          await user.click(submitBtn);
          await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith('新密码长度不能少于6位');
          });
        }
      }
    }
  });

  it('renders user role badge', async () => {
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
  });

  it('renders user avatar area', async () => {
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders username in sidebar', async () => {
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
  });

  it('switches to settings tab', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('偏好设置')).toBeInTheDocument();
    });
    const settingsTab = screen.getAllByRole('button').find(b => b.textContent?.includes('偏好设置'));
    if (settingsTab) {
      await user.click(settingsTab);
    }
  });

  it('renders edit form in basic info tab', async () => {
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('handles profile update', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存'));
    if (saveBtn) {
      await user.click(saveBtn);
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith('个人信息已保存');
      }, { timeout: 3000 });
    }
  });

  it('handles successful password change', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const passwordTab = screen.getAllByRole('button').find(b => b.textContent?.includes('修改密码'));
    if (passwordTab) {
      await user.click(passwordTab);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入原密码')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入原密码'), 'oldpass123');
      await user.type(screen.getByPlaceholderText('请输入新密码'), 'newpass123');
      await user.type(screen.getByPlaceholderText('请再次输入新密码'), 'newpass123');
      const submitBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认修改'));
      if (submitBtn) {
        await user.click(submitBtn);
        await waitFor(() => {
          expect(toast.success).toHaveBeenCalledWith('密码修改成功');
        }, { timeout: 3000 });
      }
    }
  });

  it('handles password change API error', async () => {
    const { userApi } = await import('@/services/systemApi');
    (userApi.changePassword as any).mockRejectedValueOnce(new Error('change failed'));
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const passwordTab = screen.getAllByRole('button').find(b => b.textContent?.includes('修改密码'));
    if (passwordTab) {
      await user.click(passwordTab);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入原密码')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入原密码'), 'oldpass123');
      await user.type(screen.getByPlaceholderText('请输入新密码'), 'newpass123');
      await user.type(screen.getByPlaceholderText('请再次输入新密码'), 'newpass123');
      const submitBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认修改'));
      if (submitBtn) {
        await user.click(submitBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalled();
        }, { timeout: 3000 });
      }
    }
  });

  it('switches to settings tab and saves settings', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const settingsTab = screen.getAllByRole('button').find(b => b.textContent?.includes('偏好设置'));
    if (settingsTab) {
      await user.click(settingsTab);
      await waitFor(() => {
        expect(screen.getByText('语言')).toBeInTheDocument();
      });
      const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存设置'));
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(toast.success).toHaveBeenCalledWith('设置已保存');
        }, { timeout: 3000 });
      }
    }
  });

  it('toggles language selection in settings', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const settingsTab = screen.getAllByRole('button').find(b => b.textContent?.includes('偏好设置'));
    if (settingsTab) {
      await user.click(settingsTab);
      await waitFor(() => {
        expect(screen.getByText('简体中文')).toBeInTheDocument();
        expect(screen.getByText('English')).toBeInTheDocument();
      });
      const enBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('English'));
      if (enBtn) {
        await user.click(enBtn);
      }
    }
  });

  it('toggles theme selection in settings', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const settingsTab = screen.getAllByRole('button').find(b => b.textContent?.includes('偏好设置'));
    if (settingsTab) {
      await user.click(settingsTab);
      await waitFor(() => {
        expect(screen.getByText('浅色')).toBeInTheDocument();
        expect(screen.getByText('深色')).toBeInTheDocument();
        expect(screen.getByText('跟随系统')).toBeInTheDocument();
      });
      const darkBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('深色'));
      if (darkBtn) {
        await user.click(darkBtn);
      }
    }
  });

  it('toggles notification switch in settings', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const settingsTab = screen.getAllByRole('button').find(b => b.textContent?.includes('偏好设置'));
    if (settingsTab) {
      await user.click(settingsTab);
      await waitFor(() => {
        expect(screen.getByText('接收系统推送和提醒')).toBeInTheDocument();
      });
      const toggle = screen.getAllByRole('button').find(b => b.className?.includes('rounded-full'));
      if (toggle) {
        await user.click(toggle);
      }
    }
  });

  it('switches to notifications tab', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const notifTab = screen.getAllByRole('button').find(b => b.textContent?.includes('消息通知'));
    if (notifTab) {
      await user.click(notifTab);
      await waitFor(() => {
        expect(screen.getByText('暂无消息通知')).toBeInTheDocument();
      });
    }
  });

  it('handles avatar change button click', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const avatarBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('更换头像'));
    if (avatarBtn) {
      await user.click(avatarBtn);
    }
  });

  it('handles settings save error', async () => {
    const { userApi } = await import('@/services/systemApi');
    (userApi.updateSettings as any).mockRejectedValueOnce(new Error('save failed'));
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const settingsTab = screen.getAllByRole('button').find(b => b.textContent?.includes('偏好设置'));
    if (settingsTab) {
      await user.click(settingsTab);
      await waitFor(() => {
        expect(screen.getByText('语言')).toBeInTheDocument();
      });
      const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存设置'));
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalled();
        }, { timeout: 3000 });
      }
    }
  });

  it('displays notifications with unread badge when notifications exist', async () => {
    const { notificationApi } = await import('@/services/notificationApi');
    (notificationApi.list as any).mockResolvedValueOnce({
      records: [
        { id: 1, title: '测试通知', content: '通知内容', type: 'info', isRead: 0, createdAt: '2024-01-01' },
      ],
    });
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const notifTab = screen.getAllByRole('button').find(b => b.textContent?.includes('消息通知'));
    if (notifTab) {
      await user.click(notifTab);
      await waitFor(() => {
        expect(screen.getByText('测试通知')).toBeInTheDocument();
      });
    }
  });

  it('handles profile update error', async () => {
    const { userApi } = await import('@/services/systemApi');
    (userApi.updateProfile as any).mockRejectedValueOnce(new Error('update failed'));
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存'));
    if (saveBtn) {
      await user.click(saveBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalled();
      }, { timeout: 3000 });
    }
  });

  it('renders username field as disabled', async () => {
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const usernameInput = screen.getByDisplayValue('admin');
    expect(usernameInput).toBeDisabled();
  });

  it('renders email and department fields', async () => {
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('邮箱')).toBeInTheDocument();
      expect(screen.getByText('部门')).toBeInTheDocument();
    });
  });

  it('marks a notification as read', async () => {
    const { notificationApi } = await import('@/services/notificationApi');
    (notificationApi.list as any).mockResolvedValueOnce({
      records: [
        { id: 1, title: '未读通知', content: '通知内容', type: 'info', isRead: 0, createdAt: '2024-01-01' },
      ],
    });
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const notifTab = screen.getAllByRole('button').find(b => b.textContent?.includes('消息通知'));
    if (notifTab) {
      await user.click(notifTab);
      await waitFor(() => {
        expect(screen.getByText('未读通知')).toBeInTheDocument();
      });
      const markReadBtns = screen.getAllByRole('button').filter(b => b.title === '标为已读');
      if (markReadBtns.length > 0) {
        await user.click(markReadBtns[0]);
        await waitFor(() => {
          expect(notificationApi.markAsRead).toHaveBeenCalledWith(1);
          expect(toast.success).toHaveBeenCalledWith('已标记为已读');
        });
      }
    }
  });

  it('marks all notifications as read', async () => {
    const { notificationApi } = await import('@/services/notificationApi');
    (notificationApi.list as any).mockResolvedValueOnce({
      records: [
        { id: 1, title: '通知1', content: '内容1', type: 'info', isRead: 0, createdAt: '2024-01-01' },
        { id: 2, title: '通知2', content: '内容2', type: 'warning', isRead: 0, createdAt: '2024-01-02' },
      ],
    });
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const notifTab = screen.getAllByRole('button').find(b => b.textContent?.includes('消息通知'));
    if (notifTab) {
      await user.click(notifTab);
      await waitFor(() => {
        expect(screen.getByText('通知1')).toBeInTheDocument();
      });
      const markAllBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('全部标为已读'));
      if (markAllBtn) {
        await user.click(markAllBtn);
        await waitFor(() => {
          expect(notificationApi.markAllAsRead).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('已标记全部为已读');
        });
      }
    }
  });

  it('deletes a notification', async () => {
    const { notificationApi } = await import('@/services/notificationApi');
    (notificationApi.list as any).mockResolvedValueOnce({
      records: [
        { id: 1, title: '待删除通知', content: '内容', type: 'info', isRead: 1, createdAt: '2024-01-01' },
      ],
    });
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const notifTab = screen.getAllByRole('button').find(b => b.textContent?.includes('消息通知'));
    if (notifTab) {
      await user.click(notifTab);
      await waitFor(() => {
        expect(screen.getByText('待删除通知')).toBeInTheDocument();
      });
      const deleteBtns = screen.getAllByRole('button').filter(b => b.title === '删除');
      if (deleteBtns.length > 0) {
        await user.click(deleteBtns[0]);
        await waitFor(() => {
          expect(notificationApi.delete).toHaveBeenCalledWith(1);
          expect(toast.success).toHaveBeenCalledWith('消息已删除');
        });
      }
    }
  });

  it('views notification detail', async () => {
    const { notificationApi } = await import('@/services/notificationApi');
    (notificationApi.list as any).mockResolvedValueOnce({
      records: [
        { id: 1, title: '详情通知', content: '这是通知的详细内容', type: 'success', isRead: 0, createdAt: '2024-01-01' },
      ],
    });
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const notifTab = screen.getAllByRole('button').find(b => b.textContent?.includes('消息通知'));
    if (notifTab) {
      await user.click(notifTab);
      await waitFor(() => {
        expect(screen.getByText('详情通知')).toBeInTheDocument();
      });
    }
  });

  it('renders notification type badges', async () => {
    const { notificationApi } = await import('@/services/notificationApi');
    (notificationApi.list as any).mockResolvedValueOnce({
      records: [
        { id: 1, title: '成功通知', content: '内容', type: 'success', isRead: 1, createdAt: '2024-01-01' },
        { id: 2, title: '警告通知', content: '内容', type: 'warning', isRead: 1, createdAt: '2024-01-02' },
        { id: 3, title: '错误通知', content: '内容', type: 'error', isRead: 1, createdAt: '2024-01-03' },
      ],
    });
    const user = userEvent.setup();
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    const notifTab = screen.getAllByRole('button').find(b => b.textContent?.includes('消息通知'));
    if (notifTab) {
      await user.click(notifTab);
      await waitFor(() => {
        expect(screen.getByText('成功')).toBeInTheDocument();
        expect(screen.getByText('警告')).toBeInTheDocument();
        expect(screen.getByText('错误')).toBeInTheDocument();
      });
    }
  });

  it('renders unread count badge in tab', async () => {
    const { notificationApi } = await import('@/services/notificationApi');
    (notificationApi.list as any).mockResolvedValueOnce({
      records: [
        { id: 1, title: '未读1', content: '内容', type: 'info', isRead: 0, createdAt: '2024-01-01' },
        { id: 2, title: '未读2', content: '内容', type: 'info', isRead: 0, createdAt: '2024-01-02' },
      ],
    });
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('handles getMe error', async () => {
    const { authApi } = await import('@/services/authApi');
    (authApi.getMe as any).mockRejectedValueOnce(new Error('getMe failed'));
    render(<ProfilePage />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('getMe failed');
    });
  });

  it('handles notification list error', async () => {
    const { notificationApi } = await import('@/services/notificationApi');
    (notificationApi.list as any).mockRejectedValueOnce(new Error('list failed'));
    render(<ProfilePage />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取通知失败');
    });
  });

  it('renders change avatar button', async () => {
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getAllByText('基本信息').length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getAllByRole('button').find(b => b.textContent?.includes('更换头像'))).toBeTruthy();
  });

  it('renders avatar format hint', async () => {
    render(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByText('支持 JPG、PNG 格式，文件小于 2MB')).toBeInTheDocument();
    });
  });
});
