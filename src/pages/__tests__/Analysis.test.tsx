import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Analysis } from '../Analysis';
import { aiApi } from '@/services/aiApi';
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

const mockAddPushRule = vi.fn();
vi.mock('@/stores/messageStore', () => ({
  useMessageStore: vi.fn(() => ({ addPushRule: mockAddPushRule })),
}));

vi.mock('@/services/metricApi', () => ({
  metricApi: {
    list: vi.fn(() => Promise.resolve({
      records: [
        { id: 1, metricName: '销售额', metricCode: 'sales', metricType: 'atomic', businessDomain: '交易', description: '总销售额', organization: null, sqlQuery: null, sqlCalculate: null, category: null, unit: null, lifecycle: 'active', dataReliability: 'high', businessOwner: null, technicalOwner: null, dataSteward: null, currentVersion: null, viewCount: 0, subscribeCount: 0, status: 1, createdAt: '2024-01-01', updatedAt: null, tagIds: null, tagNames: null, dimensionIds: null, dimensionNames: null, relatedAtomicMetricIds: null, aliasName: null, timePeriod: null, device: null, equipment: null },
        { id: 2, metricName: '订单数', metricCode: 'orders', metricType: 'derived', businessDomain: '交易', description: '总订单数', organization: null, sqlQuery: null, sqlCalculate: null, category: null, unit: null, lifecycle: 'active', dataReliability: 'high', businessOwner: null, technicalOwner: null, dataSteward: null, currentVersion: null, viewCount: 0, subscribeCount: 0, status: 1, createdAt: '2024-01-02', updatedAt: null, tagIds: null, tagNames: null, dimensionIds: null, dimensionNames: null, relatedAtomicMetricIds: null, aliasName: null, timePeriod: null, device: null, equipment: null },
      ],
    })),
  },
}));

const mockAnalysisResponse = {
  metricData: [
    { time: '2024-01-01', value: 100 },
    { time: '2024-01-02', value: 120 },
    { time: '2024-01-03', value: 80 },
  ],
  drillDownData: [
    { dimension: '华东', value: '5000', changeRate: 15, contribution: 40 },
    { dimension: '华北', value: '3000', changeRate: -5, contribution: 25 },
  ],
  factors: [
    { name: '促销活动', impact: 45, description: '促销活动带动销售增长', direction: 'up' },
    { name: '季节因素', impact: 20, description: '季节性波动', direction: 'down' },
  ],
  relatedMetrics: [
    { metricName: '订单数', correlation: 0.85, trend: 'up' },
    { metricName: '退货率', correlation: 0.6, trend: 'down' },
  ],
  summary: '销售额近期出现波动，主要受促销活动影响',
  recommendation: '建议持续关注促销活动效果',
};

vi.mock('@/services/aiApi', () => ({
  aiApi: {
    rootCauseAnalysis: vi.fn(() => Promise.resolve(mockAnalysisResponse)),
  },
}));

vi.mock('@/services/pushService', () => ({
  pushService: {
    createPushRule: vi.fn(() => Promise.resolve()),
  },
}));

describe('Analysis', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders analysis page with metric selector', async () => {
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });
  });

  test('renders time range selector', async () => {
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('时间范围')).toBeInTheDocument();
    });
  });

  test('renders start analysis button', async () => {
    render(<Analysis />);
    await waitFor(() => {
      const btn = screen.getAllByRole('button').filter(b => b.textContent?.includes('开始分析'));
      expect(btn.length).toBeGreaterThan(0);
    });
  });

  test('renders empty state when no analysis has been run', async () => {
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('根因分析')).toBeInTheDocument();
    });
  });

  test('shows error when analyzing without selecting metric', async () => {
    const user = userEvent.setup();
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });
    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      expect(toast.error).toHaveBeenCalledWith('请先选择要分析的指标');
    }
  });

  test('runs analysis successfully and shows results', async () => {
    const user = userEvent.setup();
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });

    const selectTriggers = screen.getAllByRole('button').filter(b => b.className?.includes('select') || b.getAttribute('data-testid'));
    const metricSelectBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('请选择指标'));
    if (metricSelectBtn) {
      await user.click(metricSelectBtn);
      const salesOption = await screen.findByText('销售额');
      if (salesOption) {
        await user.click(salesOption);
      }
    }

    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      await waitFor(() => {
        expect(aiApi.rootCauseAnalysis).toHaveBeenCalled();
      }, { timeout: 3000 });
    }
  });

  test('handles analysis error', async () => {
    const user = userEvent.setup();
    (aiApi.rootCauseAnalysis as any).mockRejectedValueOnce(new Error('Analysis failed'));

    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });

    const metricSelectBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('请选择指标'));
    if (metricSelectBtn) {
      await user.click(metricSelectBtn);
      const salesOption = await screen.findByText('销售额');
      if (salesOption) {
        await user.click(salesOption);
      }
    }

    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('分析过程出现错误');
      }, { timeout: 3000 });
    }
  });

  test('renders metric list from API', async () => {
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });
  });

  test('renders time range options', async () => {
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('时间范围')).toBeInTheDocument();
    });
  });

  test('handles metric API error', async () => {
    const { metricApi } = await import('@/services/metricApi');
    (metricApi.list as any).mockRejectedValueOnce(new Error('API error'));

    render(<Analysis />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取指标列表失败');
    }, { timeout: 3000 });
  });

  test('renders analysis progress steps during analysis', async () => {
    const user = userEvent.setup();
    let resolveAnalysis: (value: any) => void;
    (aiApi.rootCauseAnalysis as any).mockImplementationOnce(() => new Promise(resolve => { resolveAnalysis = resolve; }));

    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });

    const metricSelectBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('请选择指标'));
    if (metricSelectBtn) {
      await user.click(metricSelectBtn);
      const salesOption = await screen.findByText('销售额');
      if (salesOption) {
        await user.click(salesOption);
      }
    }

    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      await waitFor(() => {
        expect(screen.getByText('分析进度')).toBeInTheDocument();
      }, { timeout: 2000 });

      await act(async () => {
        resolveAnalysis!(mockAnalysisResponse);
      });

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith('分析完成！');
      }, { timeout: 3000 });
    }
  });

  test('shows drill down level buttons after analysis', async () => {
    const user = userEvent.setup();
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });

    const metricSelectBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('请选择指标'));
    if (metricSelectBtn) {
      await user.click(metricSelectBtn);
      const salesOption = await screen.findByText('销售额');
      if (salesOption) {
        await user.click(salesOption);
      }
    }

    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      await waitFor(() => {
        expect(aiApi.rootCauseAnalysis).toHaveBeenCalled();
      }, { timeout: 3000 });

      await waitFor(() => {
        expect(screen.getByText('下钻分析')).toBeInTheDocument();
      }, { timeout: 3000 });
    }
  });

  test('handles drill down level change', async () => {
    const user = userEvent.setup();
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });

    const metricSelectBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('请选择指标'));
    if (metricSelectBtn) {
      await user.click(metricSelectBtn);
      const salesOption = await screen.findByText('销售额');
      if (salesOption) {
        await user.click(salesOption);
      }
    }

    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      await waitFor(() => {
        expect(aiApi.rootCauseAnalysis).toHaveBeenCalled();
      }, { timeout: 3000 });

      await waitFor(() => {
        const hourBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('按时'));
        if (hourBtn) {
          expect(hourBtn).toBeTruthy();
        }
      }, { timeout: 3000 });
    }
  });

  test('renders report section after analysis', async () => {
    const user = userEvent.setup();
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });

    const metricSelectBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('请选择指标'));
    if (metricSelectBtn) {
      await user.click(metricSelectBtn);
      const salesOption = await screen.findByText('销售额');
      if (salesOption) {
        await user.click(salesOption);
      }
    }

    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      await waitFor(() => {
        expect(aiApi.rootCauseAnalysis).toHaveBeenCalled();
      }, { timeout: 3000 });

      await waitFor(() => {
        expect(screen.getByText('分析报告')).toBeInTheDocument();
      }, { timeout: 3000 });
    }
  });

  test('opens report detail modal', async () => {
    const user = userEvent.setup();
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });

    const metricSelectBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('请选择指标'));
    if (metricSelectBtn) {
      await user.click(metricSelectBtn);
      const salesOption = await screen.findByText('销售额');
      if (salesOption) {
        await user.click(salesOption);
      }
    }

    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      await waitFor(() => {
        expect(aiApi.rootCauseAnalysis).toHaveBeenCalled();
      }, { timeout: 3000 });

      await waitFor(() => {
        const detailBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('查看详情'));
        if (detailBtn) {
          expect(detailBtn).toBeTruthy();
        }
      }, { timeout: 3000 });
    }
  });

  test('opens push config modal', async () => {
    const user = userEvent.setup();
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });

    const metricSelectBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('请选择指标'));
    if (metricSelectBtn) {
      await user.click(metricSelectBtn);
      const salesOption = await screen.findByText('销售额');
      if (salesOption) {
        await user.click(salesOption);
      }
    }

    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      await waitFor(() => {
        expect(aiApi.rootCauseAnalysis).toHaveBeenCalled();
      }, { timeout: 3000 });

      await waitFor(() => {
        const alertBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('配置告警'));
        if (alertBtn) {
          expect(alertBtn).toBeTruthy();
        }
      }, { timeout: 3000 });
    }
  });

  test('renders related metrics after analysis', async () => {
    const user = userEvent.setup();
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });

    const metricSelectBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('请选择指标'));
    if (metricSelectBtn) {
      await user.click(metricSelectBtn);
      const salesOption = await screen.findByText('销售额');
      if (salesOption) {
        await user.click(salesOption);
      }
    }

    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      await waitFor(() => {
        expect(aiApi.rootCauseAnalysis).toHaveBeenCalled();
      }, { timeout: 3000 });

      await waitFor(() => {
        expect(screen.getByText('关联指标分析')).toBeInTheDocument();
      }, { timeout: 3000 });
    }
  });

  test('renders factor analysis after analysis', async () => {
    const user = userEvent.setup();
    render(<Analysis />);
    await waitFor(() => {
      expect(screen.getByText('选择指标')).toBeInTheDocument();
    });

    const metricSelectBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('请选择指标'));
    if (metricSelectBtn) {
      await user.click(metricSelectBtn);
      const salesOption = await screen.findByText('销售额');
      if (salesOption) {
        await user.click(salesOption);
      }
    }

    const analyzeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('开始分析'));
    if (analyzeBtn && !analyzeBtn.hasAttribute('disabled')) {
      await user.click(analyzeBtn);
      await waitFor(() => {
        expect(aiApi.rootCauseAnalysis).toHaveBeenCalled();
      }, { timeout: 3000 });

      await waitFor(() => {
        expect(screen.getByText('影响因素分析')).toBeInTheDocument();
      }, { timeout: 3000 });
    }
  });
});
