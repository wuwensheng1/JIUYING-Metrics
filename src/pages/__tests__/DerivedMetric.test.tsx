import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DerivedMetricPage } from '../DerivedMetric';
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
  { id: 3, metricCode: 'DRV_001', metricName: '利润率', metricType: 'derived', businessDomain: 'finance', organization: '总公司', timePeriod: '月', description: '利润率衍生指标', tagIds: [1], lifecycle: 'published', dataReliability: 'high', viewCount: 80, subscribeCount: 8, createdAt: '2024-01-01', updatedAt: '2024-01-01', category: '财务', relatedAtomicMetricIds: [1, 2], sqlCalculate: 'revenue - cost' },
  { id: 4, metricCode: 'DRV_002', metricName: '人均产值', metricType: 'derived', businessDomain: 'hr', organization: '分公司', timePeriod: '季', description: '人均产值衍生指标', tagIds: [], lifecycle: 'draft', dataReliability: 'low', viewCount: 30, subscribeCount: 2, createdAt: '2024-01-01', updatedAt: '2024-01-01', category: '人力', relatedAtomicMetricIds: [1], sqlCalculate: 'output / headcount' },
];

const mockTags = [
  { id: 1, tagCode: 'core', tagName: '核心指标' },
];

const baseHookReturn = {
  metrics: mockMetrics,
  tags: mockTags,
  loading: false,
  extraData: { atomicMetrics: [{ id: 1, metricCode: 'ATM_001', metricName: '月度产量' }, { id: 2, metricCode: 'ATM_002', metricName: '年度销量' }] },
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
  editingMetric: null as any,
  deleteConfirmId: null as number | null,
  setDeleteConfirmId: vi.fn(),
  versionModalOpen: false,
  setVersionModalOpen: vi.fn(),
  selectedMetricForVersion: null as any,
  setSelectedMetricForVersion: vi.fn(),
  lineageModalOpen: false,
  setLineageModalOpen: vi.fn(),
  selectedMetricForLineage: null as any,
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
  formData: { metricCode: '', metricName: '', aliasName: '', businessDomain: '', timePeriod: '', organization: '', description: '', sqlCalculate: '', relatedAtomicMetricIds: [] as number[], tagIds: [] as number[], device: '', equipment: '', category: '', dataReliability: 'high' },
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
    draft: { label: '草稿', status: 'default' },
  },
  lifecycleTransitions: {
    planning: 'developing',
    developing: 'testing',
    testing: 'published',
    published: 'running',
    running: 'deprecated',
    deprecated: 'planning',
    draft: 'planning',
  },
}));

vi.mock('@/services/metricApi', () => ({
  metricApi: { list: vi.fn(() => Promise.resolve({ records: [] })) },
}));

vi.mock('@/config/metricOptions', () => ({
  businessDomainOptions: [{ value: 'finance', label: '财务' }, { value: 'hr', label: '人力' }],
  timePeriodOptions: [{ value: '月', label: '月' }, { value: '季', label: '季' }],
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
vi.mock('@/components/approval/MultiDepartmentApprovalModal', () => ({
  MultiDepartmentApprovalModal: () => null,
}));

describe('DerivedMetricPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn });
  });

  it('renders derived metric list', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('利润率')).toBeInTheDocument();
      expect(screen.getByText('人均产值')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      const searchInputs = screen.getAllByRole('textbox');
      expect(searchInputs.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders add metric button', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增指标'));
      expect(addBtn.length).toBeGreaterThan(0);
    });
  });

  it('renders filter selects for business domain and time period', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('利润率')).toBeInTheDocument();
    });
    const filterButtons = screen.getAllByRole('button').filter(btn =>
      ['全业务域', '全周期', '全组织', '全标签'].some(label => btn.textContent?.includes(label))
    );
    expect(filterButtons.length).toBeGreaterThanOrEqual(3);
  });

  it('renders metric codes', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('DRV_001')).toBeInTheDocument();
      expect(screen.getByText('DRV_002')).toBeInTheDocument();
    });
  });

  it('renders data reliability badges', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('高')).toBeInTheDocument();
      expect(screen.getByText('低')).toBeInTheDocument();
    });
  });

  it('renders tag badges for metrics with tags', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
  });

  it('renders related atomic metric names', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('月度产量, 年度销量')).toBeInTheDocument();
    });
  });

  it('renders related atomic metric with single link', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('月度产量')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('指标编码')).toBeInTheDocument();
      expect(screen.getByText('指标名称')).toBeInTheDocument();
      expect(screen.getByText('关联原始指标')).toBeInTheDocument();
      expect(screen.getByText('操作')).toBeInTheDocument();
    });
  });

  it('clicks add metric button calls handleAdd', async () => {
    const user = userEvent.setup();
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('利润率')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(btn => btn.textContent?.includes('新增指标'));
    expect(addBtn).toBeTruthy();
    await user.click(addBtn!);
    expect(baseHookReturn.handleAdd).toHaveBeenCalled();
  });

  it('types in search input calls setSearchKeyword', async () => {
    const user = userEvent.setup();
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('利润率')).toBeInTheDocument();
    });
    const searchInput = screen.getAllByRole('textbox')[0];
    await user.type(searchInput, '利润');
    expect(baseHookReturn.setSearchKeyword).toHaveBeenCalled();
  });

  it('renders create modal when modalOpen is true', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('新增衍生指标')).toBeInTheDocument();
    });
  });

  it('renders edit modal when modalOpen is true and editingMetric is set', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true, editingMetric: mockMetrics[0] });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('编辑衍生指标')).toBeInTheDocument();
    });
  });

  it('renders form fields in create modal', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入指标编码')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入指标名称')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入指标别名')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入计算公式，如: sales_amount / order_count')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入指标描述')).toBeInTheDocument();
    });
  });

  it('renders cancel and create buttons in modal footer', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
      expect(screen.getByText('创建')).toBeInTheDocument();
    });
  });

  it('renders save button when editing', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true, editingMetric: mockMetrics[0] });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('保存')).toBeInTheDocument();
    });
  });

  it('clicks cancel button in modal closes modal', async () => {
    const user = userEvent.setup();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
    });
    await user.click(screen.getByText('取消'));
    expect(baseHookReturn.setModalOpen).toHaveBeenCalledWith(false);
  });

  it('clicks create button in modal calls handleSubmit', async () => {
    const user = userEvent.setup();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('创建')).toBeInTheDocument();
    });
    await user.click(screen.getByText('创建'));
    expect(baseHookReturn.handleSubmit).toHaveBeenCalled();
  });

  it('renders delete confirmation modal when deleteConfirmId is set', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, deleteConfirmId: 3 });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('删除确认')).toBeInTheDocument();
      expect(screen.getByText('确定要删除该衍生指标吗？此操作不可撤销。')).toBeInTheDocument();
    });
  });

  it('clicks confirm delete calls handleDelete', async () => {
    const user = userEvent.setup();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, deleteConfirmId: 3 });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('确认删除')).toBeInTheDocument();
    });
    await user.click(screen.getByText('确认删除'));
    expect(baseHookReturn.handleDelete).toHaveBeenCalled();
  });

  it('clicks cancel in delete modal sets deleteConfirmId to null', async () => {
    const user = userEvent.setup();
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, deleteConfirmId: 3 });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      const cancelBtns = screen.getAllByRole('button').filter(b => b.textContent === '取消');
      expect(cancelBtns.length).toBeGreaterThan(0);
    });
    const cancelBtn = screen.getAllByRole('button').find(b => b.textContent === '取消');
    if (cancelBtn) await user.click(cancelBtn);
    expect(baseHookReturn.setDeleteConfirmId).toHaveBeenCalledWith(null);
  });

  it('renders lifecycle modal when lifecycleModalOpen is true', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, lifecycleModalOpen: true, lifecycleMetric: mockMetrics[0] });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('变更生命周期状态')).toBeInTheDocument();
      expect(screen.getByText('当前状态：')).toBeInTheDocument();
    });
  });

  it('renders pending approval modal when pendingApprovalModalOpen is true', async () => {
    const mockPending = { id: 100, metricCode: 'DRV_001', metricName: '利润率', action: 'update', approvalType: 'normal', submittedBy: '张三', submittedAt: '2024-01-01T10:00:00', reason: '业务需求变更', changes: [] };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, pendingApprovalModalOpen: true, selectedPendingApproval: mockPending });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('待审批申请详情')).toBeInTheDocument();
      expect(screen.getByText('修改')).toBeInTheDocument();
    });
  });

  it('renders pending approval modal with urgent type', async () => {
    const mockPending = { id: 101, metricCode: 'DRV_001', metricName: '利润率', action: 'create', approvalType: 'urgent', submittedBy: '李四', submittedAt: '2024-01-01T10:00:00', reason: '', changes: [] };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, pendingApprovalModalOpen: true, selectedPendingApproval: mockPending });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('紧急')).toBeInTheDocument();
      expect(screen.getByText('创建')).toBeInTheDocument();
    });
  });

  it('renders pending approval modal with delete action', async () => {
    const mockPending = { id: 102, metricCode: 'DRV_001', metricName: '利润率', action: 'delete', approvalType: 'normal', submittedBy: '张三', submittedAt: '2024-01-01T10:00:00', reason: '不再需要', changes: [] };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, pendingApprovalModalOpen: true, selectedPendingApproval: mockPending });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('删除')).toBeInTheDocument();
    });
  });

  it('renders pending approval modal with changes', async () => {
    const mockPending = { id: 103, metricCode: 'DRV_001', metricName: '利润率', action: 'update', approvalType: 'normal', submittedBy: '张三', submittedAt: '2024-01-01T10:00:00', reason: '业务变更', changes: [{ field: '描述', oldValue: '旧描述', newValue: '新描述' }] };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, pendingApprovalModalOpen: true, selectedPendingApproval: mockPending });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('修改内容')).toBeInTheDocument();
      expect(screen.getByText('旧描述')).toBeInTheDocument();
      expect(screen.getByText('新描述')).toBeInTheDocument();
    });
  });

  it('renders pending approval modal with reason', async () => {
    const mockPending = { id: 104, metricCode: 'DRV_001', metricName: '利润率', action: 'update', approvalType: 'normal', submittedBy: '张三', submittedAt: '2024-01-01T10:00:00', reason: '业务需求变更', changes: [] };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, pendingApprovalModalOpen: true, selectedPendingApproval: mockPending });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('修改原因')).toBeInTheDocument();
      expect(screen.getByText('业务需求变更')).toBeInTheDocument();
    });
  });

  it('renders approval status column with pending approval', async () => {
    const mockPending = { id: 100, metricCode: 'DRV_001', metricName: '利润率' };
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, getPendingApproval: vi.fn((code: string) => code === 'DRV_001' ? mockPending : null) });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getAllByText('待审批').length).toBeGreaterThan(0);
    });
  });

  it('renders form with filled data for editing', async () => {
    (useMetricPage as any).mockReturnValue({
      ...baseHookReturn,
      modalOpen: true,
      editingMetric: mockMetrics[0],
      formData: { metricCode: 'DRV_001', metricName: '利润率', aliasName: '', businessDomain: 'finance', timePeriod: '月', organization: '总公司', description: '利润率衍生指标', sqlCalculate: 'revenue - cost', relatedAtomicMetricIds: [1, 2], tagIds: [1], device: '', equipment: '', category: '财务', dataReliability: 'high' },
    });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByDisplayValue('DRV_001')).toBeInTheDocument();
      expect(screen.getByDisplayValue('利润率')).toBeInTheDocument();
    });
  });

  it('renders metric code input as disabled when editing', async () => {
    (useMetricPage as any).mockReturnValue({
      ...baseHookReturn,
      modalOpen: true,
      editingMetric: mockMetrics[0],
      formData: { metricCode: 'DRV_001', metricName: '利润率', aliasName: '', businessDomain: 'finance', timePeriod: '月', organization: '总公司', description: '', sqlCalculate: '', relatedAtomicMetricIds: [], tagIds: [], device: '', equipment: '', category: '', dataReliability: 'high' },
    });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      const codeInput = screen.getByDisplayValue('DRV_001');
      expect(codeInput).toBeDisabled();
    });
  });

  it('renders form labels with required markers', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getAllByText('指标编码').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('指标名称').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('所属业务域')).toBeInTheDocument();
      expect(screen.getByText('分类')).toBeInTheDocument();
    });
  });

  it('renders related atomic metric select in form', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getAllByText('关联原始指标').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders calculation formula textarea in form', async () => {
    (useMetricPage as any).mockReturnValue({ ...baseHookReturn, modalOpen: true });
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入计算公式，如: sales_amount / order_count')).toBeInTheDocument();
    });
  });

  it('renders lifecycle badge for published metric', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('已发布')).toBeInTheDocument();
    });
  });

  it('renders lifecycle badge for draft metric', async () => {
    render(<DerivedMetricPage />);
    await waitFor(() => {
      expect(screen.getByText('草稿')).toBeInTheDocument();
    });
  });
});
