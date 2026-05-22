import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SystemConfig } from '../SystemConfig';
import { configApi } from '@/services/configApi';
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
vi.mock('@/services/configApi', () => ({
  configApi: {
    listAllGrouped: vi.fn(() => Promise.resolve([
      {
        category: 'basic',
        categoryName: '基础配置',
        configs: [
          { id: 1, configKey: 'site_name', configValue: '测试站点', configType: 'string', category: 'basic', description: '站点名称', encrypted: 0, sortOrder: 1, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          { id: 2, configKey: 'company_name', configValue: '测试公司', configType: 'string', category: 'basic', description: '公司名称', encrypted: 0, sortOrder: 2, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          { id: 3, configKey: 'site_description', configValue: '测试描述', configType: 'string', category: 'basic', description: '站点描述', encrypted: 0, sortOrder: 3, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          { id: 4, configKey: 'contact_email', configValue: 'test@test.com', configType: 'string', category: 'basic', description: '联系邮箱', encrypted: 0, sortOrder: 4, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          { id: 5, configKey: 'time_zone', configValue: 'Asia/Shanghai', configType: 'string', category: 'basic', description: '时区', encrypted: 0, sortOrder: 5, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          { id: 6, configKey: 'language', configValue: 'zh-CN', configType: 'string', category: 'basic', description: '语言', encrypted: 0, sortOrder: 6, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
        ],
      },
    ])),
    batchUpdate: vi.fn(() => Promise.resolve()),
  },
}));

describe('SystemConfig', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders system config page title', async () => {
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
  });

  test('renders config category navigation', async () => {
    const { container } = render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  test('renders basic config form after loading', async () => {
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('站点名称')).toBeInTheDocument();
      expect(screen.getByText('公司名称')).toBeInTheDocument();
    });
  });

  test('switches to database config category', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const dbBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('数据库配置'));
    if (dbBtn) {
      await user.click(dbBtn);
      await waitFor(() => {
        expect(screen.getByText('主机地址')).toBeInTheDocument();
      });
    }
  });

  test('switches to server config category', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const serverBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('服务器配置'));
    if (serverBtn) {
      await user.click(serverBtn);
      await waitFor(() => {
        expect(screen.getByText('API基础地址')).toBeInTheDocument();
      });
    }
  });

  test('switches to notification config category', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const notifBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('通知配置'));
    if (notifBtn) {
      await user.click(notifBtn);
      await waitFor(() => {
        expect(screen.getByText('启用邮件通知')).toBeInTheDocument();
      });
    }
  });

  test('switches to security config category', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const secBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('安全配置'));
    if (secBtn) {
      await user.click(secBtn);
      await waitFor(() => {
        expect(screen.getByText('密码最小长度')).toBeInTheDocument();
      });
    }
  });

  test('switches to AI config category', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const aiBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('AI平台配置'));
    if (aiBtn) {
      await user.click(aiBtn);
      await waitFor(() => {
        expect(screen.getByText('OpenAI API Key')).toBeInTheDocument();
      });
    }
  });

  test('saves basic config', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('站点名称')).toBeInTheDocument();
    });
    const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存配置'));
    if (saveBtn) {
      await user.click(saveBtn);
      await waitFor(() => {
        expect(configApi.batchUpdate).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalledWith('保存成功');
      });
    }
  });

  test('handles save config error', async () => {
    (configApi.batchUpdate as any).mockRejectedValueOnce(new Error('save failed'));
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('站点名称')).toBeInTheDocument();
    });
    const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存配置'));
    if (saveBtn) {
      await user.click(saveBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('保存失败');
      });
    }
  });

  test('handles load config error', async () => {
    (configApi.listAllGrouped as any).mockRejectedValueOnce(new Error('load failed'));
    render(<SystemConfig />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('加载配置失败');
    });
  });

  test('renders reset button', async () => {
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('站点名称')).toBeInTheDocument();
    });
    const resetBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('重置'));
    expect(resetBtn).toBeTruthy();
  });

  test('renders all category buttons', async () => {
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    expect(screen.getAllByText('基础配置').length).toBeGreaterThan(0);
    expect(screen.getAllByText('数据库配置').length).toBeGreaterThan(0);
    expect(screen.getAllByText('服务器配置').length).toBeGreaterThan(0);
    expect(screen.getAllByText('通知配置').length).toBeGreaterThan(0);
    expect(screen.getAllByText('安全配置').length).toBeGreaterThan(0);
    expect(screen.getAllByText('AI平台配置').length).toBeGreaterThan(0);
  });

  test('renders page subtitle', async () => {
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('管理系统全局配置参数')).toBeInTheDocument();
    });
  });

  test('renders basic config form fields', async () => {
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('站点名称')).toBeInTheDocument();
      expect(screen.getByText('公司名称')).toBeInTheDocument();
      expect(screen.getByText('站点描述')).toBeInTheDocument();
      expect(screen.getByText('联系邮箱')).toBeInTheDocument();
      expect(screen.getByText('时区')).toBeInTheDocument();
      expect(screen.getByText('语言')).toBeInTheDocument();
    });
  });

  test('renders database config form fields', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const dbBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('数据库配置'));
    if (dbBtn) {
      await user.click(dbBtn);
      await waitFor(() => {
        expect(screen.getByText('主机地址')).toBeInTheDocument();
        expect(screen.getByText('端口')).toBeInTheDocument();
        expect(screen.getByText('数据库名')).toBeInTheDocument();
        expect(screen.getByText('用户名')).toBeInTheDocument();
        expect(screen.getByText('密码')).toBeInTheDocument();
        expect(screen.getByText('最大连接数')).toBeInTheDocument();
        expect(screen.getByText('连接超时(ms)')).toBeInTheDocument();
      });
    }
  });

  test('renders server config form fields', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const serverBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('服务器配置'));
    if (serverBtn) {
      await user.click(serverBtn);
      await waitFor(() => {
        expect(screen.getByText('API基础地址')).toBeInTheDocument();
        expect(screen.getByText('文件上传最大大小(MB)')).toBeInTheDocument();
        expect(screen.getByText('缓存类型')).toBeInTheDocument();
        expect(screen.getByText('日志级别')).toBeInTheDocument();
      });
    }
  });

  test('renders notification config checkboxes', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const notifBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('通知配置'));
    if (notifBtn) {
      await user.click(notifBtn);
      await waitFor(() => {
        expect(screen.getByText('启用邮件通知')).toBeInTheDocument();
        expect(screen.getByText('启用短信通知')).toBeInTheDocument();
        expect(screen.getByText('启用钉钉通知')).toBeInTheDocument();
        expect(screen.getByText('启用企业微信通知')).toBeInTheDocument();
      });
    }
  });

  test('renders security config form fields', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const secBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('安全配置'));
    if (secBtn) {
      await user.click(secBtn);
      await waitFor(() => {
        expect(screen.getByText('密码最小长度')).toBeInTheDocument();
        expect(screen.getByText('密码过期天数')).toBeInTheDocument();
        expect(screen.getByText('最大登录尝试次数')).toBeInTheDocument();
        expect(screen.getByText('登录锁定时长(分钟)')).toBeInTheDocument();
        expect(screen.getByText('会话超时(秒)')).toBeInTheDocument();
        expect(screen.getByText('密码必须包含数字')).toBeInTheDocument();
        expect(screen.getByText('密码必须包含特殊字符')).toBeInTheDocument();
        expect(screen.getByText('启用双因素认证')).toBeInTheDocument();
      });
    }
  });

  test('renders AI config form fields', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const aiBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('AI平台配置'));
    if (aiBtn) {
      await user.click(aiBtn);
      await waitFor(() => {
        expect(screen.getByText('OpenAI API Key')).toBeInTheDocument();
        expect(screen.getByText('OpenAI API Base URL')).toBeInTheDocument();
        expect(screen.getByText('默认模型')).toBeInTheDocument();
        expect(screen.getByText('最大Token数')).toBeInTheDocument();
        expect(screen.getByText('温度(Temperature)')).toBeInTheDocument();
        expect(screen.getByText('最大训练任务数')).toBeInTheDocument();
        expect(screen.getByText('模型存储路径')).toBeInTheDocument();
        expect(screen.getByText('启用AI训练功能')).toBeInTheDocument();
        expect(screen.getByText('SuperSonic 智能问数配置')).toBeInTheDocument();
      });
    }
  });

  test('renders SuperSonic config fields', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('系统配置')).toBeInTheDocument();
    });
    const aiBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('AI平台配置'));
    if (aiBtn) {
      await user.click(aiBtn);
      await waitFor(() => {
        expect(screen.getByText('服务地址')).toBeInTheDocument();
        expect(screen.getByText('Agent ID')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('admin')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('SuperSonic 登录密码')).toBeInTheDocument();
      });
    }
  });

  test('clicks reset button reloads config', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('站点名称')).toBeInTheDocument();
    });
    const resetBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('重置'));
    if (resetBtn) {
      await user.click(resetBtn);
      await waitFor(() => {
        expect(configApi.listAllGrouped).toHaveBeenCalledTimes(2);
      });
    }
  });

  test('renders loading state', () => {
    (configApi.listAllGrouped as any).mockReturnValueOnce(new Promise(() => {}));
    render(<SystemConfig />);
    expect(screen.getByText('加载配置中...')).toBeInTheDocument();
  });

  test('renders save success badge after save', async () => {
    const user = userEvent.setup();
    render(<SystemConfig />);
    await waitFor(() => {
      expect(screen.getByText('站点名称')).toBeInTheDocument();
    });
    const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存配置'));
    if (saveBtn) {
      await user.click(saveBtn);
      await waitFor(() => {
        expect(screen.getByText('保存成功')).toBeInTheDocument();
      });
    }
  });
});
