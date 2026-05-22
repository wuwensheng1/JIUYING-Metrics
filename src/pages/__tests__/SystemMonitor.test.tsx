import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SystemMonitor } from '../SystemMonitor';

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
}));
vi.mock('@/stores/appStore', () => ({
  useAppStore: vi.fn(() => ({
    sidebarCollapsed: false,
    toggleSidebar: vi.fn(),
  })),
}));

const mockMetrics = {
  cpu: { usage: 45.2, loadAverage: 1.5, processors: 8 },
  memory: { total: 17179869184, used: 8589934592, free: 8589934592, usage: 50.0 },
  jvm: { totalMemory: 1073741824, usedMemory: 536870912, freeMemory: 536870912, maxMemory: 2147483648, usage: 25.0 },
  uptime: 86400000,
  timestamp: Date.now(),
};

const mockServices = [
  { id: 1, name: 'API服务', status: 'UP', responseTime: 50, errorRate: 0.1, uptime: '99.9%', lastCheck: '' },
];

const mockHealthSummary = {
  overallStatus: 'HEALTHY',
  services: { up: 3, degraded: 0, down: 0, total: 3 },
};

const mockMonitorStats = {
  cpuUsage: 45,
  memoryUsage: 50,
  uptime: 86400000,
  totalRequests: 10000,
  errorCount: 5,
  timestamp: Date.now(),
};

vi.mock('@/services/monitorApi', () => ({
  monitorApi: {
    getSystemMetrics: vi.fn(() => Promise.resolve(mockMetrics)),
    getServiceHealth: vi.fn(() => Promise.resolve(mockServices)),
    getRecentApiLogs: vi.fn(() => Promise.resolve([])),
    getHealthSummary: vi.fn(() => Promise.resolve(mockHealthSummary)),
    getMonitorStats: vi.fn(() => Promise.resolve(mockMonitorStats)),
  },
}));

describe('SystemMonitor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    render(<SystemMonitor />);

    expect(document.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('renders monitoring dashboard after loading', async () => {
    render(<SystemMonitor />);

    await waitFor(() => {
      expect(screen.getByText('系统监控')).toBeInTheDocument();
      expect(screen.getByText('CPU使用率')).toBeInTheDocument();
      expect(screen.getByText('内存使用率')).toBeInTheDocument();
    });
  });

  it('displays system metrics', async () => {
    render(<SystemMonitor />);

    await waitFor(() => {
      expect(screen.getAllByText('45.2%').length).toBeGreaterThan(0);
      expect(screen.getAllByText('50.0%').length).toBeGreaterThan(0);
    });
  });

  it('refreshes data on button click', async () => {
    const user = userEvent.setup();
    const { monitorApi } = await import('@/services/monitorApi');

    render(<SystemMonitor />);

    await waitFor(() => {
      expect(screen.getByText('刷新')).toBeInTheDocument();
    });

    await user.click(screen.getByText('刷新'));

    await waitFor(() => {
      expect(monitorApi.getSystemMetrics).toHaveBeenCalledTimes(2);
    });
  });
});
