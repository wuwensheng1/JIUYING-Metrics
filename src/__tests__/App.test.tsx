import { render, screen } from '@testing-library/react';
import App from '../App';

vi.mock('react-hot-toast', () => ({
  Toaster: () => <div data-testid="toaster" />,
  default: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: 1, username: 'admin', name: '管理员', role: 'admin', permissions: ['*'] },
    token: 'test-token', isAuthenticated: true, login: vi.fn(), logout: vi.fn(), updateToken: vi.fn(), updateUser: vi.fn(),
  })),
  getRoleDisplayName: vi.fn(() => '管理员'),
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
    messages: [],
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
    deleteMessage: vi.fn(),
  })),
}));

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing', () => {
    render(<App />);
    expect(document.querySelector('.min-h-screen')).toBeTruthy();
  });

  it('renders Toaster component', () => {
    render(<App />);
    expect(screen.getByTestId('toaster')).toBeInTheDocument();
  });

  it('renders loading fallback for lazy routes', () => {
    render(<App />);
    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeTruthy();
  });

  it('renders 403 page at /403 route', () => {
    window.history.pushState({}, '', '/403');
    render(<App />);
    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.getByText('抱歉，您没有权限访问此页面')).toBeInTheDocument();
  });

  it('renders return to home link on 403 page', () => {
    window.history.pushState({}, '', '/403');
    render(<App />);
    expect(screen.getByText('返回首页')).toBeInTheDocument();
  });
});
