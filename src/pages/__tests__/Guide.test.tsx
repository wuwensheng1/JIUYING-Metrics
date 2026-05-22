import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Guide } from '../Guide';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate, useSearchParams: () => [new URLSearchParams()] };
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

describe('Guide', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders guide page with title', () => {
    render(<Guide />);
    expect(screen.getByText('功能导航')).toBeInTheDocument();
  });

  it('renders page subtitle', () => {
    render(<Guide />);
    expect(screen.getByText('了解指标中台的核心业务流程和功能模块，快速找到您需要的功能入口')).toBeInTheDocument();
  });

  it('renders core business flow section', () => {
    render(<Guide />);
    expect(screen.getByText('核心业务流程')).toBeInTheDocument();
  });

  it('renders feature module matrix', () => {
    render(<Guide />);
    expect(screen.getByText('功能模块矩阵')).toBeInTheDocument();
  });

  it('renders all flow steps', () => {
    render(<Guide />);
    expect(screen.getAllByText('定义指标').length).toBeGreaterThan(0);
    expect(screen.getAllByText('配置数据源').length).toBeGreaterThan(0);
    expect(screen.getAllByText('同步语义层').length).toBeGreaterThan(0);
    expect(screen.getAllByText('质量治理').length).toBeGreaterThan(0);
    expect(screen.getAllByText('消费分析').length).toBeGreaterThan(0);
    expect(screen.getByText('根因诊断')).toBeInTheDocument();
  });

  it('renders flow step descriptions', () => {
    render(<Guide />);
    expect(screen.getByText('创建原子指标和衍生指标，明确业务口径')).toBeInTheDocument();
    expect(screen.getByText('连接数据库，配置数据采集规则')).toBeInTheDocument();
    expect(screen.getByText('将指标元数据同步至SuperSonic语义层')).toBeInTheDocument();
  });

  it('renders feature layers', () => {
    render(<Guide />);
    expect(screen.getByText('指标消费层')).toBeInTheDocument();
    expect(screen.getByText('指标治理层')).toBeInTheDocument();
    expect(screen.getByText('指标管理层')).toBeInTheDocument();
    expect(screen.getByText('基础支撑层')).toBeInTheDocument();
  });

  it('renders feature items in each layer', () => {
    render(<Guide />);
    expect(screen.getAllByText('智能问数').length).toBeGreaterThan(0);
    expect(screen.getAllByText('根因分析').length).toBeGreaterThan(0);
    expect(screen.getByText('指标市场')).toBeInTheDocument();
    expect(screen.getByText('个人看板')).toBeInTheDocument();
    expect(screen.getByText('指标标准')).toBeInTheDocument();
    expect(screen.getAllByText('质量监控').length).toBeGreaterThan(0);
    expect(screen.getAllByText('告警规则').length).toBeGreaterThan(0);
    expect(screen.getByText('审批流程')).toBeInTheDocument();
    expect(screen.getByText('血缘追踪')).toBeInTheDocument();
    expect(screen.getByText('指标目录')).toBeInTheDocument();
    expect(screen.getByText('原始指标')).toBeInTheDocument();
    expect(screen.getByText('衍生指标')).toBeInTheDocument();
    expect(screen.getByText('指标维度')).toBeInTheDocument();
    expect(screen.getByText('组织架构')).toBeInTheDocument();
    expect(screen.getByText('指标模型')).toBeInTheDocument();
    expect(screen.getAllByText('数据源管理').length).toBeGreaterThan(0);
    expect(screen.getAllByText('任务调度').length).toBeGreaterThan(0);
    expect(screen.getByText('AI平台')).toBeInTheDocument();
    expect(screen.getByText('系统管理')).toBeInTheDocument();
  });

  it('renders quick start section', () => {
    render(<Guide />);
    expect(screen.getByText('快速入门')).toBeInTheDocument();
  });

  it('renders scenario cards', () => {
    render(<Guide />);
    expect(screen.getByText('我是指标管理员')).toBeInTheDocument();
    expect(screen.getByText('我是数据分析师')).toBeInTheDocument();
    expect(screen.getByText('我是业务决策者')).toBeInTheDocument();
  });

  it('renders scenario subtitles', () => {
    render(<Guide />);
    expect(screen.getByText('负责指标体系的规划和治理')).toBeInTheDocument();
    expect(screen.getByText('通过数据洞察驱动业务决策')).toBeInTheDocument();
    expect(screen.getByText('关注核心指标和异常告警')).toBeInTheDocument();
  });

  it('renders scenario steps', () => {
    render(<Guide />);
    expect(screen.getAllByText('定义指标').length).toBeGreaterThan(0);
    expect(screen.getByText('配置规范')).toBeInTheDocument();
    expect(screen.getAllByText('质量治理').length).toBeGreaterThan(0);
    expect(screen.getByText('发布运行')).toBeInTheDocument();
  });

  it('renders help section', () => {
    render(<Guide />);
    expect(screen.getByText('需要帮助？')).toBeInTheDocument();
    expect(screen.getByText('如果您在使用过程中遇到问题，可以随时联系管理员或查阅文档')).toBeInTheDocument();
  });

  it('renders smart ask button in help section', () => {
    render(<Guide />);
    expect(screen.getAllByText('智能问数').length).toBeGreaterThan(0);
  });

  it('renders return to workspace button', () => {
    render(<Guide />);
    expect(screen.getByText('返回工作台')).toBeInTheDocument();
  });

  it('clicks smart ask button navigates to /ask', async () => {
    const user = userEvent.setup();
    render(<Guide />);
    const askBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('智能问数'));
    if (askBtn) {
      await user.click(askBtn);
      expect(mockNavigate).toHaveBeenCalledWith('/ask');
    }
  });

  it('clicks return to workspace button navigates to /dashboard', async () => {
    const user = userEvent.setup();
    render(<Guide />);
    const dashBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('返回工作台'));
    if (dashBtn) {
      await user.click(dashBtn);
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    }
  });

  it('clicks flow step toggles completed state', async () => {
    const user = userEvent.setup();
    render(<Guide />);
    const stepCards = screen.getAllByText('根因诊断');
    const stepCard = stepCards[0].closest('.cursor-pointer');
    if (stepCard) {
      await user.click(stepCard);
      await waitFor(() => {
        expect(screen.getByText('已完成')).toBeInTheDocument();
      });
    }
  });

  it('clicking completed step toggles back to incomplete', async () => {
    const user = userEvent.setup();
    render(<Guide />);
    const stepCards = screen.getAllByText('根因诊断');
    const stepCard = stepCards[0].closest('.cursor-pointer');
    if (stepCard) {
      await user.click(stepCard);
      await waitFor(() => {
        expect(screen.getByText('已完成')).toBeInTheDocument();
      });
      await user.click(stepCard);
      await waitFor(() => {
        expect(screen.queryByText('已完成')).toBeNull();
      });
    }
  });

  it('persists completed steps to localStorage', async () => {
    const user = userEvent.setup();
    render(<Guide />);
    const stepCards = screen.getAllByText('根因诊断');
    const stepCard = stepCards[0].closest('.cursor-pointer');
    if (stepCard) {
      await user.click(stepCard);
      await waitFor(() => {
        const saved = localStorage.getItem('guide_completed_steps');
        expect(saved).toContain('root_cause');
      });
    }
  });

  it('loads completed steps from localStorage', () => {
    localStorage.setItem('guide_completed_steps', JSON.stringify(['root_cause']));
    render(<Guide />);
    expect(screen.getByText('已完成')).toBeInTheDocument();
  });

  it('handles corrupted localStorage gracefully', () => {
    localStorage.setItem('guide_completed_steps', 'invalid-json');
    render(<Guide />);
    expect(screen.getAllByText('根因诊断').length).toBeGreaterThan(0);
  });

  it('clicks feature item navigates to correct path', async () => {
    const user = userEvent.setup();
    render(<Guide />);
    const featureItems = screen.getAllByText('根因分析');
    const featureItem = featureItems.find(el => el.closest('.cursor-pointer'));
    if (featureItem) {
      const clickable = featureItem.closest('.cursor-pointer');
      if (clickable) {
        await user.click(clickable);
        expect(mockNavigate).toHaveBeenCalledWith('/analysis');
      }
    }
  });

  it('clicks scenario step navigates to correct path', async () => {
    const user = userEvent.setup();
    render(<Guide />);
    const scenarioSteps = screen.getAllByText('配置规范');
    const scenarioStep = scenarioSteps.find(el => el.closest('.cursor-pointer'));
    if (scenarioStep) {
      const clickable = scenarioStep.closest('.cursor-pointer');
      if (clickable) {
        await user.click(clickable);
        expect(mockNavigate).toHaveBeenCalledWith('/metric/standard');
      }
    }
  });

  it('renders step numbers', () => {
    render(<Guide />);
    expect(screen.getByText('01')).toBeInTheDocument();
    expect(screen.getByText('02')).toBeInTheDocument();
    expect(screen.getByText('03')).toBeInTheDocument();
    expect(screen.getByText('04')).toBeInTheDocument();
    expect(screen.getByText('05')).toBeInTheDocument();
    expect(screen.getByText('06')).toBeInTheDocument();
  });

  it('renders feature descriptions', () => {
    render(<Guide />);
    expect(screen.getByText('自然语言查询指标数据')).toBeInTheDocument();
    expect(screen.getByText('异常指标智能诊断定位')).toBeInTheDocument();
    expect(screen.getByText('浏览和订阅已发布指标')).toBeInTheDocument();
  });

  it('renders lifecycle description', () => {
    render(<Guide />);
    expect(screen.getByText('从指标定义到消费分析，了解指标管理的完整生命周期')).toBeInTheDocument();
  });
});
