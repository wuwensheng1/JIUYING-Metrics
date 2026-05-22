import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Login } from '../Login';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => vi.fn(), useSearchParams: () => [new URLSearchParams()] };
});
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: 1, username: 'admin', role: 'admin', permissions: ['*'] },
    token: 'test-token',
    isAuthenticated: true,
    login: vi.fn(),
    logout: vi.fn(),
    updateToken: vi.fn(),
    updateUser: vi.fn(),
  })),
  usePermission: vi.fn(() => ({
    hasPermission: vi.fn(() => true),
    hasAnyPermission: vi.fn(() => true),
    hasAllPermissions: vi.fn(() => true),
    hasRole: vi.fn(() => true),
    isAdmin: true,
  })),
  PermissionGuard: ({ children }: any) => children,
  authService: {
    login: vi.fn(() => Promise.resolve({ success: true, user: { id: 1, username: 'admin', name: 'Admin' }, token: 'token', refreshToken: 'rt' })),
  },
}));
vi.mock('@/stores/appStore', () => ({
  useAppStore: vi.fn(() => ({
    sidebarCollapsed: false,
    toggleSidebar: vi.fn(),
  })),
}));

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders login form with username/password inputs and login button', () => {
    render(<Login />);

    expect(screen.getByText('用户登录')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('请输入用户名')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('请输入密码')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /登录/ })).toBeInTheDocument();
  });

  it('calls authService.login on form submit with credentials', async () => {
    const user = userEvent.setup();
    const { authService } = await import('@/stores/authStore');

    render(<Login />);

    await user.type(screen.getByPlaceholderText('请输入用户名'), 'admin');
    await user.type(screen.getByPlaceholderText('请输入密码'), '123456');
    await user.click(screen.getByRole('button', { name: /登录/ }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith('admin', '123456');
    });
  });

  it('shows error when login fails', async () => {
    const user = userEvent.setup();
    const { authService } = await import('@/stores/authStore');
    (authService.login as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      success: false,
      message: '用户名或密码错误',
    });

    render(<Login />);

    await user.type(screen.getByPlaceholderText('请输入用户名'), 'wrong');
    await user.type(screen.getByPlaceholderText('请输入密码'), 'wrong');
    await user.click(screen.getByRole('button', { name: /登录/ }));

    await waitFor(() => {
      expect(screen.getByText('用户名或密码错误')).toBeInTheDocument();
    });
  });

  it('shows validation error when submitting empty fields', async () => {
    const user = userEvent.setup();
    render(<Login />);

    await user.click(screen.getByRole('button', { name: /登录/ }));

    await waitFor(() => {
      expect(screen.getByText('请输入用户名和密码')).toBeInTheDocument();
    });
  });

  it('remember me checkbox works and loads saved username', async () => {
    localStorage.setItem('remembered_username', 'saveduser');

    render(<Login />);

    const usernameInput = screen.getByPlaceholderText('请输入用户名') as HTMLInputElement;
    expect(usernameInput.value).toBe('saveduser');

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeChecked();
  });
});
