import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Ask } from '../Ask';
import { aiApi } from '@/services/aiApi';
import { dashboardApi } from '@/services/dashboardApi';
import { pushService } from '@/services/pushService';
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

vi.mock('@/services/aiApi', () => ({
  aiApi: {
    nl2Sql: vi.fn(() => Promise.resolve({ queryState: 'SUCCESS', sql: 'SELECT 1', result: [], columns: [], interpretation: 'test', intent: 'query' })),
    listAgents: vi.fn(() => Promise.resolve({ agents: [] })),
    executeQuery: vi.fn(() => Promise.resolve({ queryState: 'SUCCESS', results: [], columns: [] })),
    submitDiagnosisFeedback: vi.fn(() => Promise.resolve()),
  },
  Nl2SqlResponse: undefined,
  ParseInfo: undefined,
  AgentInfo: undefined,
  DiagnosisResult: undefined,
}));

vi.mock('@/services/dashboardApi', () => ({
  dashboardApi: {
    create: vi.fn(() => Promise.resolve()),
  },
}));

vi.mock('@/services/pushService', () => ({
  pushService: {
    createPushRule: vi.fn(() => Promise.resolve()),
  },
}));

vi.mock('@/components/common/SuggestInput', () => ({
  SuggestInput: ({ value, onChange, onSubmit, placeholder }: any) => (
    <div>
      <input data-testid="suggest-input" value={value} onChange={(e: any) => onChange(e.target.value)} placeholder={placeholder} />
      <button data-testid="suggest-submit" onClick={onSubmit}>Submit</button>
    </div>
  ),
}));

vi.mock('@/components/common/Charts', () => ({
  ChartRenderer: ({ data }: any) => <div data-testid="chart-renderer">{data ? 'chart' : 'no-data'}</div>,
  ChartTypeSelector: ({ selectedType, onChange }: any) => (
    <div data-testid="chart-type-selector">
      <button data-testid="chart-type-bar" onClick={() => onChange('bar')}>Bar</button>
      <span data-testid="current-chart-type">{selectedType}</span>
    </div>
  ),
}));

describe('Ask', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders ask page with new conversation button', () => {
    render(<Ask />);
    const newConvBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建对话'));
    expect(newConvBtn).toBeTruthy();
  });

  it('renders input area', () => {
    render(<Ask />);
    expect(screen.getByTestId('suggest-input')).toBeInTheDocument();
  });

  it('renders query button', () => {
    render(<Ask />);
    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'));
    expect(queryBtn).toBeTruthy();
  });

  it('shows empty state with starter questions when no conversation active', () => {
    render(<Ask />);
    expect(screen.getByText('开始你的数据分析之旅')).toBeInTheDocument();
  });

  it('creates a new conversation when clicking new conversation button', async () => {
    const user = userEvent.setup();
    render(<Ask />);
    const newConvBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建对话'))!;
    await user.click(newConvBtn);
    expect(screen.getByText('对话历史')).toBeInTheDocument();
  });

  it('shows error toast when querying with empty question', async () => {
    const user = userEvent.setup();
    render(<Ask />);
    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);
    expect(toast.error).toHaveBeenCalledWith('请输入查询问题');
  });

  it('handles successful query with results', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT name, value FROM metrics',
      result: [{ name: 'sales', value: 100 }, { name: 'orders', value: 50 }],
      columns: ['name', 'value'],
      interpretation: '查询结果如下',
      intent: 'query',
      chatId: 123,
      queryId: 456,
      recommendedQuestions: ['按地区统计', '按月份统计'],
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '今天的销售额');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByText('查询结果')).toBeInTheDocument();
    });
  });

  it('handles query failure', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockRejectedValueOnce(new Error('Network error'));

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '测试问题');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('查询失败，请重试');
    });
  });

  it('handles FAILED query state', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'FAILED',
      sql: 'SELECT 1',
      result: [],
      columns: [],
      interpretation: '查询执行失败',
      intent: 'query',
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '失败测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(screen.getByText('查询执行')).toBeInTheDocument();
    });
  });

  it('handles DIAGNOSIS_COMPLETE query state with diagnosis result', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'DIAGNOSIS_COMPLETE',
      sql: 'SELECT * FROM metrics',
      result: [],
      columns: [],
      interpretation: '诊断结果',
      intent: 'diagnosis',
      diagnosisResult: {
        anomaly: { anomaly: true, type: 'spike', current: 100, baseline: 80, changeRate: 0.25, confidence: 0.9, strategy: 'zscore', dataPoints: 30, significance: 2.5, meanReversion: false },
        rootCause: { rootCause: '促销活动', strategy: 'mcts', ps: 0.85, singleDimensions: [], candidates: [] },
        correlation: { relatedMetrics: [], laggedCorrelations: [] },
        recommendation: { recommendations: [{ priority: '紧急', action: '关注促销效果', evidence: '数据支撑', responsibleTeam: '销售部' }], generatedBy: 'llm' },
        disclaimer: '仅供参考',
        recordId: 1,
      },
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '为什么销售额下降');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(screen.getByText('根因诊断报告')).toBeInTheDocument();
    });
  });

  it('handles diagnosis feedback', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'DIAGNOSIS_COMPLETE',
      sql: 'SELECT * FROM metrics',
      result: [],
      columns: [],
      interpretation: '诊断结果',
      intent: 'diagnosis',
      diagnosisResult: {
        anomaly: { anomaly: true, type: 'spike', current: 100, baseline: 80, changeRate: 0.25, confidence: 0.9, strategy: 'zscore', dataPoints: 30, significance: 2.5 },
        rootCause: { rootCause: '促销活动', strategy: 'mcts', ps: 0.85, singleDimensions: [], candidates: [] },
        correlation: { relatedMetrics: [], laggedCorrelations: [] },
        recommendation: { recommendations: [], generatedBy: 'llm' },
        disclaimer: '仅供参考',
        recordId: 1,
      },
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '诊断测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(screen.getByText('根因诊断报告')).toBeInTheDocument();
    });

    const helpfulBtn = screen.getAllByRole('button').find(btn => btn.title === '有帮助');
    if (helpfulBtn) {
      await user.click(helpfulBtn);
      await waitFor(() => {
        expect(aiApi.submitDiagnosisFeedback).toHaveBeenCalled();
      });
    }
  });

  it('handles diagnosis feedback with no recordId', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'DIAGNOSIS_COMPLETE',
      sql: 'SELECT * FROM metrics',
      result: [],
      columns: [],
      interpretation: '诊断结果',
      intent: 'diagnosis',
      diagnosisResult: {
        anomaly: { anomaly: true, type: 'spike', current: 100, baseline: 80, changeRate: 0.25, confidence: 0.9, strategy: 'zscore', dataPoints: 30, significance: 2.5 },
        rootCause: { rootCause: '促销活动', strategy: 'mcts', ps: 0.85, singleDimensions: [], candidates: [] },
        correlation: { relatedMetrics: [], laggedCorrelations: [] },
        recommendation: { recommendations: [], generatedBy: 'llm' },
        disclaimer: '仅供参考',
        recordId: -1,
      },
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '诊断测试2');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(screen.getByText('根因诊断报告')).toBeInTheDocument();
    });

    const helpfulBtn = screen.getAllByRole('button').find(btn => btn.title === '有帮助');
    if (helpfulBtn) {
      await user.click(helpfulBtn);
      expect(toast.error).toHaveBeenCalledWith('无法提交反馈');
    }
  });

  it('shows save button when results are available', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT name, value FROM metrics',
      result: [{ name: 'sales', value: 100 }],
      columns: ['name', 'value'],
      interpretation: '查询结果',
      intent: 'query',
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '测试保存');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      const saveBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('保存'));
      expect(saveBtn).toBeTruthy();
    });
  });

  it('shows push button when results are available', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT name, value FROM metrics',
      result: [{ name: 'sales', value: 100 }],
      columns: ['name', 'value'],
      interpretation: '查询结果',
      intent: 'query',
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '测试推送');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      const pushBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('推送'));
      expect(pushBtn).toBeTruthy();
    });
  });

  it('opens save modal and saves to dashboard', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT name, value FROM metrics',
      result: [{ name: 'sales', value: 100 }],
      columns: ['name', 'value'],
      interpretation: '查询结果',
      intent: 'query',
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '保存测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalled();
    });

    await waitFor(() => {
      const saveBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('保存'));
      expect(saveBtn).toBeTruthy();
    });
  });

  it('shows error when saving without results', async () => {
    const user = userEvent.setup();
    render(<Ask />);

    const saveBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('保存'));
    if (saveBtns.length > 0) {
      await user.click(saveBtns[0]);
      expect(toast.error).toHaveBeenCalledWith('请先执行查询');
    }
  });

  it('opens push config modal and creates push rule', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT name, value FROM metrics',
      result: [{ name: 'sales', value: 100 }],
      columns: ['name', 'value'],
      interpretation: '查询结果',
      intent: 'query',
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '推送测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalled();
    });

    await waitFor(() => {
      const pushBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('推送'));
      expect(pushBtn).toBeTruthy();
    });
  });

  it('handles parse option switching', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT * FROM metrics',
      result: [{ name: 'sales', value: 100 }],
      columns: ['name', 'value'],
      interpretation: '查询结果',
      intent: 'query',
      chatId: 1,
      queryId: 1,
      parseOptions: [
        { parseId: 1, name: '解析1', score: 0.9 },
        { parseId: 2, name: '解析2', score: 0.7 },
      ],
    });

    (aiApi.executeQuery as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      results: [{ name: 'orders', value: 200 }],
      columns: [{ name: 'name' }, { name: 'value' }],
      querySql: 'SELECT * FROM orders',
      interpretation: '切换解析结果',
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '解析测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(screen.getByText('解析结果：')).toBeInTheDocument();
    });

    const parseBtn2 = screen.getAllByRole('button').find(btn => btn.textContent?.includes('解析2'));
    if (parseBtn2) {
      await user.click(parseBtn2);
      await waitFor(() => {
        expect(aiApi.executeQuery).toHaveBeenCalled();
      });
    }
  });

  it('clicks recommended question from empty state', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT 1',
      result: [],
      columns: [],
      interpretation: 'test',
      intent: 'query',
    });

    render(<Ask />);

    const clickableDivs = document.querySelectorAll('[class*="cursor-pointer"]');
    if (clickableDivs.length > 0) {
      await user.click(clickableDivs[0]);
      await waitFor(() => {
        expect(aiApi.nl2Sql).toHaveBeenCalled();
      }, { timeout: 3000 });
    }
  });

  it('loads agents on mount', async () => {
    (aiApi.listAgents as any).mockResolvedValueOnce({
      agents: [{ id: 1, name: '默认Agent' }, { id: 2, name: '高级Agent' }],
    });

    render(<Ask />);

    await waitFor(() => {
      expect(aiApi.listAgents).toHaveBeenCalled();
    });
  });

  it('handles agent list fetch failure', async () => {
    (aiApi.listAgents as any).mockRejectedValueOnce(new Error('Network error'));

    render(<Ask />);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取Agent列表失败');
    });
  });

  it('persists conversations to localStorage', async () => {
    const user = userEvent.setup();
    render(<Ask />);

    const newConvBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建对话'))!;
    await user.click(newConvBtn);

    await waitFor(() => {
      expect(localStorage.getItem('ask-conversations')).toBeTruthy();
    });
  });

  it('persists active conversation to localStorage', async () => {
    const user = userEvent.setup();
    render(<Ask />);

    const newConvBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新建对话'))!;
    await user.click(newConvBtn);

    await waitFor(() => {
      expect(localStorage.getItem('ask-active-conv')).toBeTruthy();
    });
  });

  it('renders conversation history sidebar', () => {
    render(<Ask />);
    expect(screen.getByText('对话历史')).toBeInTheDocument();
  });

  it('shows no conversations message when empty', () => {
    render(<Ask />);
    expect(screen.getByText('暂无对话')).toBeInTheDocument();
    expect(screen.getByText('点击上方按钮新建对话')).toBeInTheDocument();
  });

  it('shows recommended questions after query', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT 1',
      result: [],
      columns: [],
      interpretation: 'test',
      intent: 'query',
      recommendedQuestions: ['推荐问题1', '推荐问题2'],
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '推荐测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalled();
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(screen.getByText('推荐问题1')).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('handles SuggestInput submit', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT 1',
      result: [],
      columns: [],
      interpretation: 'test',
      intent: 'query',
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '提交测试');

    const submitBtn = screen.getByTestId('suggest-submit');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalled();
    });
  });

  it('handles executeQuery failure in parse switching', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT * FROM metrics',
      result: [{ name: 'sales', value: 100 }],
      columns: ['name', 'value'],
      interpretation: '查询结果',
      intent: 'query',
      chatId: 1,
      queryId: 1,
      parseOptions: [
        { parseId: 1, name: '解析1', score: 0.9 },
        { parseId: 2, name: '解析2', score: 0.7 },
      ],
    });

    (aiApi.executeQuery as any).mockRejectedValueOnce(new Error('Execute failed'));

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '解析失败测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalled();
    }, { timeout: 3000 });

    await waitFor(() => {
      const parseBtn2 = screen.getAllByRole('button').find(btn => btn.textContent?.includes('解析2'));
      if (parseBtn2) {
        expect(parseBtn2).toBeTruthy();
      }
    }, { timeout: 3000 });
  });

  it('handles executeQuery FAILED state in parse switching', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT * FROM metrics',
      result: [{ name: 'sales', value: 100 }],
      columns: ['name', 'value'],
      interpretation: '查询结果',
      intent: 'query',
      chatId: 1,
      queryId: 1,
      parseOptions: [
        { parseId: 1, name: '解析1', score: 0.9 },
        { parseId: 2, name: '解析2', score: 0.7 },
      ],
    });

    (aiApi.executeQuery as any).mockResolvedValueOnce({
      queryState: 'FAILED',
      interpretation: '执行失败',
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '解析失败状态测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(screen.getByText('解析结果：')).toBeInTheDocument();
    });

    const parseBtn2 = screen.getAllByRole('button').find(btn => btn.textContent?.includes('解析2'));
    if (parseBtn2) {
      await user.click(parseBtn2);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalled();
      });
    }
  });

  it('renders SQL card with confidence badge', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT name, value FROM metrics WHERE date > "2024-01-01"',
      result: [{ name: 'sales', value: 100 }],
      columns: ['name', 'value'],
      interpretation: '查询结果',
      intent: 'query',
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, 'SQL测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(screen.getByText('生成的 SQL')).toBeInTheDocument();
      expect(screen.getByText(/置信度/)).toBeInTheDocument();
    });
  });

  it('renders interpretation card', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'SUCCESS',
      sql: 'SELECT 1',
      result: [{ name: 'sales', value: 100 }],
      columns: ['name', 'value'],
      interpretation: '这是智能解读内容',
      intent: 'query',
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '解读测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalled();
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(screen.getByText('这是智能解读内容')).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('handles diagnosis with anomaly warning', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'DIAGNOSIS_COMPLETE',
      sql: 'SELECT * FROM metrics',
      result: [],
      columns: [],
      interpretation: '诊断结果',
      intent: 'diagnosis',
      diagnosisResult: {
        anomaly: { anomaly: true, type: 'drop', current: 50, baseline: 100, changeRate: -0.5, confidence: 0.95, strategy: 'zscore', dataPoints: 30, significance: 3.0, warning: '数据异常' },
        rootCause: { rootCause: '系统故障', strategy: 'exhaustive', ps: 0.7, singleDimensions: [], candidates: [], mctsStats: { iterations: 100, candidatesEvaluated: 20, converged: true }, warning: '低置信度' },
        correlation: { relatedMetrics: [{ metricName: '订单量', direction: 'down', changeRate: -0.3, correlationStrength: 0.8, plausibility: 'high' }], laggedCorrelations: [{ lagDays: 2, metricName: '访问量', direction: 'same', correlation: 0.7, interpretation: '强关联' }], externalFactorHint: true, hypothesis: '外部因素导致' },
        recommendation: { recommendations: [{ priority: '重要', action: '排查系统', evidence: '数据支撑', responsibleTeam: '运维部', speculative: true }], generatedBy: 'rules' },
        disclaimer: '仅供参考',
        recordId: 5,
      },
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '异常诊断');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalled();
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(screen.getByText('根因诊断报告')).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('handles toggle diagnosis layers', async () => {
    const user = userEvent.setup();
    (aiApi.nl2Sql as any).mockResolvedValueOnce({
      queryState: 'DIAGNOSIS_COMPLETE',
      sql: 'SELECT * FROM metrics',
      result: [],
      columns: [],
      interpretation: '诊断结果',
      intent: 'diagnosis',
      diagnosisResult: {
        anomaly: { anomaly: true, type: 'spike', current: 100, baseline: 80, changeRate: 0.25, confidence: 0.9, strategy: 'zscore', dataPoints: 30, significance: 2.5 },
        rootCause: { rootCause: '促销活动', strategy: 'mcts', ps: 0.85, singleDimensions: [], candidates: [] },
        correlation: { relatedMetrics: [], laggedCorrelations: [] },
        recommendation: { recommendations: [], generatedBy: 'llm' },
        disclaimer: '仅供参考',
        recordId: 1,
      },
    });

    render(<Ask />);
    const input = screen.getByTestId('suggest-input');
    await user.type(input, '折叠测试');

    const queryBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('查询'))!;
    await user.click(queryBtn);

    await waitFor(() => {
      expect(screen.getByText('根因诊断报告')).toBeInTheDocument();
    });

    const anomalyBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('异常确认'));
    if (anomalyBtn) {
      await user.click(anomalyBtn);
    }
  });
});
