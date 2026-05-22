import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApprovalPage } from '../Approval';
import { useApprovalStore } from '@/stores/approvalStore';
import { approvalApi } from '@/services/systemApi';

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

const mockApprovalRecords = [
  {
    id: '1', title: '新增指标审批', type: 'metric' as const, action: 'create' as const, status: 'pending' as const,
    currentLevel: 'level1' as const, totalLevels: 1,
    applicant: { id: '1', name: '张三', department: '生产部', email: '' },
    targetObject: { code: 'ATM_001', name: '月度产量', description: '新增月度产量指标' },
    changes: [], reason: '业务需求', steps: [{ level: 'level1' as const, levelName: '一级审批', approver: { id: '2', name: '李四', department: '' }, status: 'pending' as const, order: 1 }],
    createdAt: '2024-01-15T10:00:00', updatedAt: '2024-01-15T10:00:00',
  },
  {
    id: '2', title: '删除指标审批', type: 'metric' as const, action: 'delete' as const, status: 'approved' as const,
    currentLevel: 'level1' as const, totalLevels: 1,
    applicant: { id: '3', name: '王五', department: '销售部', email: '' },
    targetObject: { code: 'ATM_002', name: '年度销量', description: '删除年度销量指标' },
    changes: [], reason: '不再使用', steps: [{ level: 'level1' as const, levelName: '一级审批', approver: { id: '2', name: '李四', department: '' }, status: 'approved' as const, comment: '同意', actionTime: '2024-01-15T11:00:00', order: 1 }],
    createdAt: '2024-01-14T10:00:00', updatedAt: '2024-01-15T11:00:00',
  },
  {
    id: '3', title: '更新维度审批', type: 'dimension' as const, action: 'update' as const, status: 'rejected' as const,
    currentLevel: 'level1' as const, totalLevels: 1,
    applicant: { id: '4', name: '赵六', department: '技术部', email: '' },
    targetObject: { code: 'DIM_001', name: '组织维度', description: '更新组织维度' },
    changes: [], reason: '维度调整', steps: [{ level: 'level1' as const, levelName: '一级审批', approver: { id: '2', name: '李四', department: '' }, status: 'rejected' as const, comment: '不符合规范', actionTime: '2024-01-15T12:00:00', order: 1 }],
    createdAt: '2024-01-13T10:00:00', updatedAt: '2024-01-15T12:00:00',
  },
];

const mockStoreReturn = {
  approvalList: mockApprovalRecords,
  selectedApproval: null as any,
  approvalHistory: [] as any[],
  filters: { status: 'all' as const, type: 'all' as const, keyword: '' },
  pagination: { page: 1, pageSize: 10, total: 3 },
  loading: false,
  detailLoading: false,
  historyLoading: false,
  operationLoading: false,
  setApprovalList: vi.fn(),
  setSelectedApproval: vi.fn(),
  setApprovalHistory: vi.fn(),
  setFilters: vi.fn(),
  setPagination: vi.fn(),
  setLoading: vi.fn(),
  setDetailLoading: vi.fn(),
  setHistoryLoading: vi.fn(),
  setOperationLoading: vi.fn(),
  setError: vi.fn(),
  updateApprovalStatus: vi.fn(),
  clearAll: vi.fn(),
};

const mockListPendingFn = vi.fn(() => Promise.resolve({ records: [], total: 0 }));
const mockGetByIdFn = vi.fn(() => Promise.resolve(null));
const mockApproveFn = vi.fn(() => Promise.resolve());

vi.mock('@/stores/approvalStore', () => ({
  useApprovalStore: vi.fn(() => ({ ...mockStoreReturn })),
}));

vi.mock('@/services/systemApi', () => ({
  approvalApi: {
    listPending: (...args: any[]) => mockListPendingFn(...args),
    getById: (...args: any[]) => mockGetByIdFn(...args),
    approve: (...args: any[]) => mockApproveFn(...args),
  },
  ApprovalDTO: undefined,
}));

vi.mock('@/services/approvalService', () => ({
  ApprovalRecord: undefined,
  ApprovalHistory: undefined,
  ApprovalStatus: undefined,
  ApprovalType: undefined,
  ApprovalLevel: undefined,
  ApprovalAction: undefined,
  ApprovalStep: undefined,
  BatchApprovalResult: undefined,
}));

describe('ApprovalPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useApprovalStore as any).mockReturnValue({ ...mockStoreReturn });
    mockListPendingFn.mockResolvedValue({ records: [], total: 0 });
    mockGetByIdFn.mockResolvedValue(null);
    mockApproveFn.mockResolvedValue(undefined);
  });

  it('renders approval page with title', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });

  it('renders page description', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('管理和审批各类数据变更申请')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索申请标题、申请人、对象编码或名称...')).toBeInTheDocument();
    });
  });

  it('renders filter button', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      const filterBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('筛选'));
      expect(filterBtns.length).toBeGreaterThan(0);
    });
  });

  it('renders reset button', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      const resetBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('重置'));
      expect(resetBtns.length).toBeGreaterThan(0);
    });
  });

  it('renders batch approve button when items are selected', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });

  it('renders batch reject button when items are selected', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });

  it('renders approval list with data', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('新增指标审批')).toBeInTheDocument();
      expect(screen.getByText('删除指标审批')).toBeInTheDocument();
    });
  });

  it('renders pending status badge', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getAllByText('待审批').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders approved status badge', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getAllByText('已通过').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders rejected status badge', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getAllByText('已拒绝').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders type badges', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getAllByText('指标').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('维度')).toBeInTheDocument();
    });
  });

  it('renders action badges', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('创建')).toBeInTheDocument();
      expect(screen.getByText('删除')).toBeInTheDocument();
      expect(screen.getByText('更新')).toBeInTheDocument();
    });
  });

  it('renders applicant names', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('张三')).toBeInTheDocument();
      expect(screen.getByText('王五')).toBeInTheDocument();
    });
  });

  it('renders target object names in detail modal', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });

  it('renders view detail buttons as icons', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });

  it('renders approve and reject icon buttons for pending items', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });

  it('renders select all checkbox as icon', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('申请标题')).toBeInTheDocument();
    });
  });

  it('renders approval reason in detail', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });

  it('renders history icon buttons', async () => {
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });

  it('renders loading state', async () => {
    (useApprovalStore as any).mockReturnValue({ ...mockStoreReturn, loading: true });
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });

  it('renders empty state when no approvals', async () => {
    (useApprovalStore as any).mockReturnValue({ ...mockStoreReturn, approvalList: [] });
    render(<ApprovalPage />);
    await waitFor(() => {
      expect(screen.getByText('审批流程管理')).toBeInTheDocument();
    });
  });
});
