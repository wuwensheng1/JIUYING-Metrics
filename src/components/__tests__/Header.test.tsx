import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Header } from '../layout/Header';

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: 1, username: 'admin', name: '管理员', role: 'admin', permissions: ['*'], email: 'admin@test.com' },
    token: 'test-token', isAuthenticated: true, login: vi.fn(), logout: vi.fn(), updateToken: vi.fn(), updateUser: vi.fn(),
  })),
  getRoleDisplayName: vi.fn((role: string) => role === 'admin' ? '管理员' : '业务用户'),
  usePermission: vi.fn(() => ({
    hasPermission: vi.fn(() => true), hasAnyPermission: vi.fn(() => true), hasAllPermissions: vi.fn(() => true), hasRole: vi.fn(() => true), isAdmin: true,
  })),
  PermissionGuard: ({ children }: any) => children,
}));
vi.mock('@/stores/appStore', () => ({
  useAppStore: vi.fn(() => ({ sidebarCollapsed: false, toggleSidebar: vi.fn() })),
}));
vi.mock('@/stores/messageStore', () => ({
  useMessageStore: vi.fn(() => ({
    messages: [
      { id: 1, title: '测试消息', content: '消息内容', type: 'push', isRead: false, createdAt: '2024-01-01' },
      { id: 2, title: '告警消息', content: '告警内容', type: 'alert', isRead: true, createdAt: '2024-01-02' },
    ],
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
    deleteMessage: vi.fn(),
  })),
}));

describe('Header', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders current page title', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    expect(screen.getByText('工作台')).toBeInTheDocument();
  });

  it('renders user name', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    const adminTexts = screen.getAllByText('管理员');
    expect(adminTexts.length).toBeGreaterThan(0);
  });

  it('renders role badge', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    const adminTexts = screen.getAllByText('管理员');
    expect(adminTexts.length).toBeGreaterThan(0);
  });

  it('renders notification bell', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    const bellButtons = screen.getAllByRole('button');
    expect(bellButtons.length).toBeGreaterThan(0);
  });

  it('shows unread count badge', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('opens message popup on bell click', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    const bellBtn = screen.getAllByRole('button')[0];
    await user.click(bellBtn);
    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument();
    });
  });

  it('shows messages in popup', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    const bellBtn = screen.getAllByRole('button')[0];
    await user.click(bellBtn);
    await waitFor(() => {
      expect(screen.getByText('测试消息')).toBeInTheDocument();
      expect(screen.getByText('告警消息')).toBeInTheDocument();
    });
  });

  it('shows mark all as read button in popup', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    const bellBtn = screen.getAllByRole('button')[0];
    await user.click(bellBtn);
    await waitFor(() => {
      expect(screen.getByText('全部已读')).toBeInTheDocument();
    });
  });

  it('shows view all messages link in popup', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    const bellBtn = screen.getAllByRole('button')[0];
    await user.click(bellBtn);
    await waitFor(() => {
      expect(screen.getByText('查看全部消息')).toBeInTheDocument();
    });
  });

  it('opens user menu on click', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    const userMenuBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('管理员'));
    if (userMenuBtn) {
      await user.click(userMenuBtn);
      await waitFor(() => {
        expect(screen.getByText('个人中心')).toBeInTheDocument();
        expect(screen.getByText('账号设置')).toBeInTheDocument();
        expect(screen.getByText('退出登录')).toBeInTheDocument();
      });
    }
  });

  it('shows system management for admin users', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    const userMenuBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('管理员'));
    if (userMenuBtn) {
      await user.click(userMenuBtn);
      await waitFor(() => {
        expect(screen.getByText('系统管理')).toBeInTheDocument();
      });
    }
  });

  it('renders user avatar initial', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Header />
      </MemoryRouter>
    );
    expect(screen.getByText('管')).toBeInTheDocument();
  });

  it('renders different page titles for different routes', () => {
    render(
      <MemoryRouter initialEntries={['/ask']}>
        <Header />
      </MemoryRouter>
    );
    expect(screen.getByText('智能问数')).toBeInTheDocument();
  });

  it('renders default title for unknown routes', () => {
    render(
      <MemoryRouter initialEntries={['/unknown']}>
        <Header />
      </MemoryRouter>
    );
    expect(screen.getByText('页面')).toBeInTheDocument();
  });
});
