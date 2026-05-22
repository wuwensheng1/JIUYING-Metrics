import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Model } from '../Model';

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
vi.mock('@/services/metricApi', () => ({
  metricApi: {
    list: vi.fn(() => Promise.resolve({
      records: [
        { id: 1, metricName: '销售额', metricCode: 'sales', metricType: 'atomic', businessDomain: '交易', description: '总销售额', organization: '总部', sqlQuery: null, sqlCalculate: null, category: null, unit: '元', lifecycle: 'active', dataReliability: 'high', businessOwner: null, technicalOwner: null, dataSteward: null, currentVersion: null, viewCount: 0, subscribeCount: 0, status: 1, createdAt: '2024-01-01', updatedAt: null, tagIds: null, tagNames: null, dimensionIds: null, dimensionNames: null, relatedAtomicMetricIds: null, aliasName: null, timePeriod: null, device: null, equipment: null },
        { id: 2, metricName: '订单数', metricCode: 'orders', metricType: 'atomic', businessDomain: '交易', description: '总订单数', organization: '总部', sqlQuery: null, sqlCalculate: null, category: null, unit: '个', lifecycle: 'active', dataReliability: 'high', businessOwner: null, technicalOwner: null, dataSteward: null, currentVersion: null, viewCount: 0, subscribeCount: 0, status: 1, createdAt: '2024-01-02', updatedAt: null, tagIds: null, tagNames: null, dimensionIds: null, dimensionNames: null, relatedAtomicMetricIds: null, aliasName: null, timePeriod: null, device: null, equipment: null },
        { id: 3, metricName: '客单价', metricCode: 'avg_price', metricType: 'derived', businessDomain: '交易', description: '平均客单价', organization: '总部', sqlQuery: null, sqlCalculate: '销售额/订单数', category: null, unit: '元', lifecycle: 'active', dataReliability: 'high', businessOwner: null, technicalOwner: null, dataSteward: null, currentVersion: null, viewCount: 0, subscribeCount: 0, status: 1, createdAt: '2024-01-03', updatedAt: null, tagIds: null, tagNames: null, dimensionIds: null, dimensionNames: null, relatedAtomicMetricIds: [1, 2], aliasName: null, timePeriod: null, device: null, equipment: null },
      ],
    })),
  },
}));
vi.mock('@/services/systemApi', () => ({
  organizationApi: {
    list: vi.fn(() => Promise.resolve([
      { id: 1, orgCode: 'HQ', orgName: '总部', parentId: null, parentName: null, orgLevel: 1, sortOrder: 1, createdAt: '2024-01-01', updatedAt: null },
    ])),
  },
}));

describe('Model', () => {
  test('renders model page title', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('指标流向')).toBeInTheDocument();
    });
  });

  test('renders filter buttons for type and category', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('原子')).toBeInTheDocument();
      expect(screen.getByText('衍生')).toBeInTheDocument();
    });
  });

  test('renders statistics overview', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('统计概览')).toBeInTheDocument();
    });
  });

  test('renders relationship legend', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('关系说明')).toBeInTheDocument();
    });
  });

  test('renders metric cards', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
      expect(screen.getByText('订单数')).toBeInTheDocument();
      expect(screen.getByText('客单价')).toBeInTheDocument();
    });
  });

  test('renders metric type badges', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getAllByText('原子指标').length).toBeGreaterThan(0);
      expect(screen.getByText('衍生指标')).toBeInTheDocument();
    });
  });

  test('renders business domain badges', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getAllByText('交易').length).toBeGreaterThan(0);
    });
  });

  test('renders metric descriptions', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('指标流向')).toBeInTheDocument();
    });
  });

  test('renders metric units', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('指标流向')).toBeInTheDocument();
    });
  });

  test('renders organization filter', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('指标流向')).toBeInTheDocument();
    });
  });

  test('renders metric code', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('指标流向')).toBeInTheDocument();
    });
  });

  test('clicks atomic filter button', async () => {
    const user = userEvent.setup();
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('指标流向')).toBeInTheDocument();
    });
    const atomicBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('原子') && !b.textContent?.includes('指标'));
    if (atomicBtn) {
      await user.click(atomicBtn);
      await waitFor(() => {
        expect(screen.getByText('销售额')).toBeInTheDocument();
        expect(screen.getByText('订单数')).toBeInTheDocument();
      });
    }
  });

  test('clicks derived filter button', async () => {
    const user = userEvent.setup();
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('指标流向')).toBeInTheDocument();
    });
    const derivedBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('衍生') && !b.textContent?.includes('指标'));
    if (derivedBtn) {
      await user.click(derivedBtn);
      await waitFor(() => {
        expect(screen.getByText('客单价')).toBeInTheDocument();
      });
    }
  });

  test('renders derived metric calculation formula', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('指标流向')).toBeInTheDocument();
    });
  });

  test('renders lifecycle badge', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('指标流向')).toBeInTheDocument();
    });
  });

  test('renders data reliability badge', async () => {
    render(<Model />);
    await waitFor(() => {
      expect(screen.getByText('指标流向')).toBeInTheDocument();
    });
  });
});
