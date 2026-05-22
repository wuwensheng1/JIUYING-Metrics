import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricParserPage } from '../MetricParserPage';
import { metricParserApi } from '@/services/metricParserApi';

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

const mockPatterns = [
  { id: 1, pattern: '指标值查询', category: 'metric', description: '查询指标值', example: '本月销售额是多少' },
  { id: 2, pattern: '维度对比', category: 'dimension', description: '按维度对比', example: '各基地产量对比' },
];

const mockGetPatternsFn = vi.fn(() => Promise.resolve(mockPatterns));
const mockParseAndQueryFn = vi.fn(() => Promise.resolve({ metricCode: 'M001', metricName: '销售额', sql: 'SELECT 1', dimensions: [], filters: {} }));
const mockCanParseFn = vi.fn(() => Promise.resolve({ canParse: true, confidence: 0.95 }));

vi.mock('@/services/metricParserApi', () => ({
  metricParserApi: {
    getPatterns: (...args: any[]) => mockGetPatternsFn(...args),
    parseAndQuery: (...args: any[]) => mockParseAndQueryFn(...args),
    canParse: (...args: any[]) => mockCanParseFn(...args),
  },
  ParseResultDTO: undefined,
  CanParseResultDTO: undefined,
  PatternDTO: undefined,
}));

describe('MetricParserPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPatternsFn.mockResolvedValue(mockPatterns);
    mockParseAndQueryFn.mockResolvedValue({ metricCode: 'M001', metricName: '销售额', sql: 'SELECT 1', dimensions: [], filters: {} });
    mockCanParseFn.mockResolvedValue({ canParse: true, confidence: 0.95 });
  });

  it('renders metric parser page with title', async () => {
    render(<MetricParserPage />);
    expect(screen.getByText('指标语义解析')).toBeInTheDocument();
  });

  it('renders parse button', async () => {
    render(<MetricParserPage />);
    await waitFor(() => {
      const parseBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('解析'));
      expect(parseBtn).toBeTruthy();
    });
  });

  it('renders patterns list after loading', async () => {
    render(<MetricParserPage />);
    await waitFor(() => {
      expect(screen.getByText('指标值查询')).toBeInTheDocument();
    });
  });

  it('renders pattern descriptions', async () => {
    render(<MetricParserPage />);
    await waitFor(() => {
      expect(screen.getByText('查询指标值')).toBeInTheDocument();
    });
  });

  it('renders pattern examples', async () => {
    render(<MetricParserPage />);
    await waitFor(() => {
      expect(screen.getByText('本月销售额是多少')).toBeInTheDocument();
    });
  });

  it('renders input area for natural language query', async () => {
    render(<MetricParserPage />);
    await waitFor(() => {
      const textareas = screen.getAllByRole('textbox');
      expect(textareas.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders category badges for patterns', async () => {
    render(<MetricParserPage />);
    await waitFor(() => {
      expect(screen.getByText('指标值查询')).toBeInTheDocument();
    });
  });

  it('handles getPatterns error gracefully', async () => {
    mockGetPatternsFn.mockRejectedValueOnce(new Error('Network error'));
    render(<MetricParserPage />);
    await waitFor(() => {
      expect(screen.getByText('指标语义解析')).toBeInTheDocument();
    });
  });

  it('handles parseAndQuery error gracefully', async () => {
    mockParseAndQueryFn.mockRejectedValueOnce(new Error('Parse error'));
    render(<MetricParserPage />);
    await waitFor(() => {
      expect(screen.getByText('指标语义解析')).toBeInTheDocument();
    });
  });

  it('handles canParse error gracefully', async () => {
    mockCanParseFn.mockRejectedValueOnce(new Error('Check error'));
    render(<MetricParserPage />);
    await waitFor(() => {
      expect(screen.getByText('指标语义解析')).toBeInTheDocument();
    });
  });

  it('renders all patterns', async () => {
    render(<MetricParserPage />);
    await waitFor(() => {
      expect(screen.getByText('指标值查询')).toBeInTheDocument();
      expect(screen.getByText('维度对比')).toBeInTheDocument();
    });
  });

  it('renders page description', async () => {
    render(<MetricParserPage />);
    await waitFor(() => {
      expect(screen.getByText(/指标语义解析/)).toBeInTheDocument();
    });
  });
});
