import { render, screen } from '@testing-library/react';
import { MyDashboard } from '../MyDashboard';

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

vi.mock('@/components/dashboard/DraggableDashboard', () => ({
  DraggableDashboard: () => <div data-testid="draggable-dashboard">DraggableDashboard</div>,
}));

describe('MyDashboard', () => {
  it('renders MyDashboard component', () => {
    render(<MyDashboard />);
    expect(screen.getByTestId('draggable-dashboard')).toBeInTheDocument();
  });

  it('renders DraggableDashboard inside', () => {
    render(<MyDashboard />);
    expect(screen.getByText('DraggableDashboard')).toBeInTheDocument();
  });

  it('has correct component structure', () => {
    const { container } = render(<MyDashboard />);
    expect(container.firstChild).toBeTruthy();
  });
});
