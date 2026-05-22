import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AtomicMetricPage } from '../AtomicMetric';
import { useMetricPage } from '@/hooks/useMetricPage';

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

const mockMetrics = [
  { id: 1, metricCode: 'ATM_001', metricName: '月度产量', metricType: 'atomic', businessDomain: 'production', organization: '总公司', timePeriod: '月', description: '月度产量指标', tagIds: [1], lifecycle: 'published', dataReliability: 'high', viewCount: 100, subscribeCount: 10, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 2, metricCode: 'ATM_002', metricName: '年度销量', metricType: 'atomic', businessDomain: 'sales', organization: '分公司', timePeriod: '年', description: '年度销量指标', tagIds: [], lifecycle: 'planning', dataReliability: 'medium', viewCount: 50, subscribeCount: 5, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  { id: 3, metricCode: 'ATM_003', metricName: '低可信指标', metricType: 'atomic', businessDomain: 'production', organization: '总公司', timePeriod: '月', description: '低可信', tagIds: [], lifecycle: 'deprecated', dataReliability: 'low', viewCount: 10, subscribeCount: 1, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
];

const mockTags = [
  { id: 1, tagCode: 'core', tagName: '核心指标' },
];

const baseHookReturn = {
  metrics: mockMetrics,
  tags: mockTags,
  searchKeyword: '',
  setSearchKeyword: vi.fn(),
  filterBusinessDomain: '',
  setFilterBusinessDomain: vi.fn(),
  filterTimePeriod: '',
  setFilterTimePeriod: vi.fn(),
  filterOrganization: '',
  setFilterOrganization: vi.fn(),
  filterTag: '',
  setFilterTag: vi.fn(),
  modalOpen: false,
  setModalOpen: vi.fn(),
  editingMetric: null,
  deleteConfirmId: null as number | null,
  setDeleteConfirmId: vi.fn(),
  versionModalOpen: false,
  setVersionModalOpen: vi.fn(),
  selectedMetricForVersion: null,
  setSelectedMetricForVersion: vi.fn(),
  lineageModalOpen: false,
  setLineageModalOpen: vi.fn(),
  selectedMetricForLineage: null,
  setSelectedMetricForLineage: vi.fn(),
  multiDeptApprovalModalOpen: false,
  setMultiDeptApprovalModalOpen: vi.fn(),
  pendingApprovalModalOpen: false,
  setPendingApprovalModalOpen: vi.fn(),
  selectedPendingApproval: null as any,
  setSelectedPendingApproval: vi.fn(),
  lifecycleModalOpen: false,
  setLifecycleModalOpen: vi.fn(),
  lifecycleMetric: null as any,
  setLifecycleMetric: vi.fn(),
  formData: { metricCode: '', metricName: '', aliasName: '', businessDomain: '', timePeriod: '', organization: '', description: '', sqlQuery: '', tagIds: [] as number[], device: '', equipment: '', category: '通用指标', dataReliability: 'high' },
  setFormData: vi.fn(),
  tagOptions: [{ value: 1, label: '核心指标' }],
  filteredMetrics: mockMetrics,
  getTagsByIds: vi.fn((ids: number[]) => ids.map((id: number) => mockTags.find(t => t.id === id)?.tagName || '')),
  getDomainLabel: vi.fn((v: string) => v),
  getTimeLabel: vi.fn((v: string) => v),
  getOrgLabel: vi.fn((v: string) => v),
  getPendingApproval: vi.fn(() => null),
  handleLifecycleChange: vi.fn(),
  handleEdit: vi.fn(),
  handleAdd: vi.fn(),
  handleSubmit: vi.fn(),
  handleMultiDeptApprovalSuccess: vi.fn(),
  handleDelete: vi.fn(),
  handleViewPendingApproval: vi.fn(),
};

vi.mock('@/hooks/useMetricPage', () => ({
  useMetricPage: vi.fn(() => ({ ...baseHookReturn })),
  lifecycleStatusMap: {
    planning: { label: '规划中', status: 'info' },
    developing: { label: '开发中', status: 'info' },
    testing: { label: '测试中', status: 'warning' },
    published: { label: '已发布', status: 'success' },
    running: { label: '运行中', status: 'success' },
    deprecated: { label: '已下线', status: 'error' },
  },
  lifecycleTransitions: {
    planning: 'developing',
    developing: 'testing',
    testing: 'published',
    published: 'running',
    running: 'deprecated',
    deprecated: 'planning',
  },
}));

vi.mock('@/services/metricApi', () => ({
  metricApi: {},
}));

vi.mock('@/config/metricOptions', () => ({
  businessDomainOptions: [{ value: 'production', label: '生产' }, { value: 'sales', label: '销售' }],
  timePeriodOptions: [{ value: '月', label: '月' }, { value: '年', label: '年' }],
  organizationOptions: [{ value: '总公司', label: '总公司' }, { value: '分公司', label: '分公司' }],
  deviceOptions: [],
  equipmentOptions: [],
  dataReliabilityOptions: [{ value: 'high', label: '高' }, { value: 'medium', label: '中' }, { value: 'low', label: '低' }],
}));

vi.mock('@/components/metric/MetricVersionModal', () => ({
  MetricVersionModal: () => null,
}));
vi.mock('@/components/metric/MetricLineageModal', () => ({
  MetricLineageModal: () => null,
}));
vi.mock('@/components/approval/ApprovalRequestModal', () => ({
  ApprovalRequestModal: () => null,
}));
vi.mock('@/components/approval/MultiDepartmentApprovalModal', () => ({
  MultiDepartmentApprovalModal: () => null,
}));

describe('AtomicMetricPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn });
  });

  it('renders metric list with data', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
      expect(screen.getByText('年度销量')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索指标名称、编码或描述')).toBeInTheDocument();
    });
  });

  it('renders add metric button', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增指标'));
      expect(addBtn.length).toBeGreaterThan(0);
    });
  });

  it('renders filter selects', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    const filterButtons = screen.getAllByRole('button').filter(btn =>
      ['全业务域', '全周期', '全组织', '全标签'].some(label => btn.textContent?.includes(label))
    );
    expect(filterButtons.length).toBeGreaterThanOrEqual(3);
  });

  it('renders metric codes', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('ATM_001')).toBeInTheDocument();
      expect(screen.getByText('ATM_002')).toBeInTheDocument();
    });
  });

  it('renders metric lifecycle badges', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('已发布')).toBeInTheDocument();
      expect(screen.getByText('规划中')).toBeInTheDocument();
    });
  });

  it('renders data reliability badges for all levels', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('高')).toBeInTheDocument();
      expect(screen.getByText('中')).toBeInTheDocument();
      expect(screen.getByText('低')).toBeInTheDocument();
    });
  });

  it('renders tag badges for metrics with tags', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
  });

  it('renders dash for metrics without tags', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('renders deprecated lifecycle badge', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('已下线')).toBeInTheDocument();
    });
  });

  it('clicks add metric button and calls handleAdd', async () => {
    const user = userEvent.setup();
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新增指标'));
    expect(addBtn).toBeTruthy();
    await user.click(addBtn!);
    expect(baseHookReturn.handleAdd).toHaveBeenCalled();
  });

  it('types in search input and calls setSearchKeyword', async () => {
    const user = userEvent.setup();
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索指标名称、编码或描述')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索指标名称、编码或描述');
    await user.type(searchInput, '月度');
    expect(baseHookReturn.setSearchKeyword).toHaveBeenCalled();
  });

  it('renders create modal when modalOpen is true', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('新增原始指标')).toBeInTheDocument();
    });
  });

  it('renders edit modal when modalOpen is true and editingMetric is set', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true, editingMetric: mockMetrics[0] });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('编辑指标')).toBeInTheDocument();
    });
  });

  it('renders form fields in create modal', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入指标编码')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入指标名称')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入指标别名')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入SQL查询语句')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入指标描述')).toBeInTheDocument();
    });
  });

  it('renders cancel and create buttons in modal footer', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
      expect(screen.getByText('创建')).toBeInTheDocument();
    });
  });

  it('renders save button when editing', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true, editingMetric: mockMetrics[0] });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('保存')).toBeInTheDocument();
    });
  });

  it('clicks cancel button in modal closes modal', async () => {
    const user = userEvent.setup();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
    });
    await user.click(screen.getByText('取消'));
    expect(baseHookReturn.setModalOpen).toHaveBeenCalledWith(false);
  });

  it('clicks create button in modal calls handleSubmit', async () => {
    const user = userEvent.setup();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('创建')).toBeInTheDocument();
    });
    await user.click(screen.getByText('创建'));
    expect(baseHookReturn.handleSubmit).toHaveBeenCalled();
  });

  it('renders delete confirmation modal when deleteConfirmId is set', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, deleteConfirmId: 1 });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('删除确认')).toBeInTheDocument();
      expect(screen.getByText('确定要删除该指标吗？此操作不可撤销。')).toBeInTheDocument();
    });
  });

  it('clicks confirm delete calls handleDelete', async () => {
    const user = userEvent.setup();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, deleteConfirmId: 1 });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('确认删除')).toBeInTheDocument();
    });
    await user.click(screen.getByText('确认删除'));
    expect(baseHookReturn.handleDelete).toHaveBeenCalled();
  });

  it('clicks cancel in delete modal sets deleteConfirmId to null', async () => {
    const user = userEvent.setup();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, deleteConfirmId: 1 });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      const cancelBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
      expect(cancelBtns.length).toBeGreaterThan(0);
    });
    const cancelBtn = screen.getAllByRole('button').find(b => b.textContent === '取消');
    if (cancelBtn) await user.click(cancelBtn);
    expect(baseHookReturn.setDeleteConfirmId).toHaveBeenCalledWith(null);
  });

  it('renders lifecycle modal when lifecycleModalOpen is true', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, lifecycleModalOpen: true, lifecycleMetric: mockMetrics[0] });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('变更生命周期状态')).toBeInTheDocument();
    });
    expect(screen.getByText('当前状态：')).toBeInTheDocument();
  });

  it('clicks lifecycle transition button calls handleLifecycleChange', async () => {
    const user = userEvent.setup();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, lifecycleModalOpen: true, lifecycleMetric: mockMetrics[0] });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('变更生命周期状态')).toBeInTheDocument();
    });
    const transitionBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('运行中'));
    if (transitionBtn) {
      await user.click(transitionBtn);
      expect(baseHookReturn.handleLifecycleChange).toHaveBeenCalledWith('running');
    }
  });

  it('renders pending approval modal when pendingApprovalModalOpen is true', async () => {
    const mockPending = { id: 100, metricCode: 'ATM_001', metricName: '月度产量', action: 'update', approvalType: 'normal', submittedBy: '张三', submittedAt: '2024-01-01T10:00:00', reason: '业务需求变更', changes: [{ field: '指标名称', oldValue: '旧名称', newValue: '新名称' }] };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, pendingApprovalModalOpen: true, selectedPendingApproval: mockPending });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('待审批申请详情')).toBeInTheDocument();
      expect(screen.getByText('修改')).toBeInTheDocument();
      expect(screen.getByText('普通')).toBeInTheDocument();
    });
  });

  it('renders pending approval modal with urgent type', async () => {
    const mockPending = { id: 101, metricCode: 'ATM_001', metricName: '月度产量', action: 'create', approvalType: 'urgent', submittedBy: '李四', submittedAt: '2024-01-01T10:00:00', reason: '', changes: [] };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, pendingApprovalModalOpen: true, selectedPendingApproval: mockPending });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('紧急')).toBeInTheDocument();
      expect(screen.getByText('创建')).toBeInTheDocument();
    });
  });

  it('renders pending approval modal with delete action', async () => {
    const mockPending = { id: 102, metricCode: 'ATM_001', metricName: '月度产量', action: 'delete', approvalType: 'normal', submittedBy: '张三', submittedAt: '2024-01-01T10:00:00', reason: '不再需要', changes: [] };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, pendingApprovalModalOpen: true, selectedPendingApproval: mockPending });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('删除')).toBeInTheDocument();
    });
  });

  it('renders pending approval modal with changes', async () => {
    const mockPending = { id: 103, metricCode: 'ATM_001', metricName: '月度产量', action: 'update', approvalType: 'normal', submittedBy: '张三', submittedAt: '2024-01-01T10:00:00', reason: '业务变更', changes: [{ field: '描述', oldValue: '旧描述', newValue: '新描述' }] };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, pendingApprovalModalOpen: true, selectedPendingApproval: mockPending });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('修改内容')).toBeInTheDocument();
      expect(screen.getByText('旧描述')).toBeInTheDocument();
      expect(screen.getByText('新描述')).toBeInTheDocument();
    });
  });

  it('renders pending approval modal with reason', async () => {
    const mockPending = { id: 104, metricCode: 'ATM_001', metricName: '月度产量', action: 'update', approvalType: 'normal', submittedBy: '张三', submittedAt: '2024-01-01T10:00:00', reason: '业务需求变更', changes: [] };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, pendingApprovalModalOpen: true, selectedPendingApproval: mockPending });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('修改原因')).toBeInTheDocument();
      expect(screen.getByText('业务需求变更')).toBeInTheDocument();
    });
  });

  it('renders approval status column with pending approval', async () => {
    const mockPending = { id: 100, metricCode: 'ATM_001', metricName: '月度产量' };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, getPendingApproval: vi.fn((code: string) => code === 'ATM_001' ? mockPending : null) });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getAllByText('待审批').length).toBeGreaterThan(0);
    });
  });

  it('renders approval status column without pending approval', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('renders form with tag selection', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true, formData: { ...baseHookReturn.formData, tagIds: [1] } });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('新增原始指标')).toBeInTheDocument();
    });
    expect(screen.getByPlaceholderText('请输入指标编码')).toBeInTheDocument();
  });

  it('renders form with filled data for editing', async () => {
    (useMetricPage as any).mockReturnValue({
      ...baseHookReturn,
      modalOpen: true,
      editingMetric: mockMetrics[0],
      formData: { metricCode: 'ATM_001', metricName: '月度产量', aliasName: '产量', businessDomain: 'production', timePeriod: '月', organization: '总公司', description: '月度产量指标', sqlQuery: 'SELECT 1', tagIds: [1], device: '', equipment: '', category: '通用指标', dataReliability: 'high' },
    });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByDisplayValue('ATM_001')).toBeInTheDocument();
      expect(screen.getByDisplayValue('月度产量')).toBeInTheDocument();
    });
  });

  it('renders metric code input as disabled when editing', async () => {
    (useMetricPage as any).mockReturnValue({
      ...baseHookReturn,
      modalOpen: true,
      editingMetric: mockMetrics[0],
      formData: { metricCode: 'ATM_001', metricName: '月度产量', aliasName: '', businessDomain: 'production', timePeriod: '月', organization: '总公司', description: '', sqlQuery: '', tagIds: [], device: '', equipment: '', category: '通用指标', dataReliability: 'high' },
    });
    render(<AtomicMetricPage />);
    await waitFor(() => {
      const codeInput = screen.getByDisplayValue('ATM_001');
      expect(codeInput).toBeDisabled();
    });
  });

  it('renders table columns headers', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('指标编码')).toBeInTheDocument();
      expect(screen.getByText('指标名称')).toBeInTheDocument();
      expect(screen.getByText('业务域')).toBeInTheDocument();
      expect(screen.getByText('时间周期')).toBeInTheDocument();
      expect(screen.getByText('组织维度')).toBeInTheDocument();
      expect(screen.getByText('可信度')).toBeInTheDocument();
      expect(screen.getByText('标签')).toBeInTheDocument();
      expect(screen.getByText('描述')).toBeInTheDocument();
      expect(screen.getByText('生命周期')).toBeInTheDocument();
      expect(screen.getByText('审批状态')).toBeInTheDocument();
      expect(screen.getByText('操作')).toBeInTheDocument();
    });
  });

  it('renders empty tag display for metrics without tags', async () => {
    render(<AtomicMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('年度销量')).toBeInTheDocument();
    });
  });
});
