import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MultiDepartmentApprovalModal } from '../MultiDepartmentApprovalModal';

vi.mock('@/services/lineageService', () => ({
  lineageService: {
    getAffectedDepartments: vi.fn(() => Promise.resolve({
      departments: [
        { id: 'dept1', name: '财务部', code: 'FIN', headUserId: 'u1', headUserName: '张三' },
        { id: 'dept2', name: '运营部', code: 'OPS', headUserId: 'u2', headUserName: '李四' },
      ],
      relatedMetrics: [
        { code: 'M002', name: '月度销售额' },
      ],
    })),
  },
  Department: undefined,
}));

vi.mock('@/services/approvalService', () => ({
  approvalService: {
    submitMultiDepartmentApproval: vi.fn(() => Promise.resolve({
      success: true,
      approvalId: 'AP-MULTI-001',
      message: '多部门审批已提交',
      affectedDepartments: [],
    })),
    getMultiDepartmentApprovalStatus: vi.fn(() => Promise.resolve(null)),
    approveByDepartment: vi.fn(() => Promise.resolve({ success: true, message: '审批通过', allApproved: false })),
    rejectByDepartment: vi.fn(() => Promise.resolve({ success: true, message: '已拒绝' })),
  },
  DepartmentApproval: undefined,
  MultiDepartmentApprovalRequest: undefined,
}));

vi.mock('@/services/notificationService', () => ({
  notificationService: {
    notifyMultiDepartmentApproval: vi.fn(() => Promise.resolve()),
  },
}));

vi.mock('@/services/systemApi', () => ({
  organizationApi: {
    list: vi.fn(() => Promise.resolve([
      { id: 1, orgCode: 'FIN', orgName: '财务部', parentId: null, description: null, createdAt: '2024-01-01' },
      { id: 2, orgCode: 'OPS', orgName: '运营部', parentId: null, description: null, createdAt: '2024-01-01' },
    ])),
  },
}));

vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { name: '测试用户', id: '1' },
  })),
}));

vi.mock('@/components/common/Modal', () => ({
  Modal: ({ open, onClose, title, children }: any) =>
    open ? (
      <div data-testid="modal">
        <div data-testid="modal-title">{title}</div>
        <button data-testid="modal-close" onClick={onClose}>Close</button>
        {children}
      </div>
    ) : null,
}));

vi.mock('@/components/common/Button', () => ({
  Button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
}));

vi.mock('@/components/common/Badge', () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));

vi.mock('@/components/common/Card', () => ({
  Card: ({ children, ...props }: any) => <div data-testid="card" {...props}>{children}</div>,
}));

vi.mock('lucide-react', () => ({
  Building2: () => <span>Building2</span>,
  Users: () => <span>Users</span>,
  CheckCircle: () => <span>CheckCircle</span>,
  XCircle: () => <span>XCircle</span>,
  Clock: () => <span>Clock</span>,
  AlertTriangle: () => <span>AlertTriangle</span>,
  Send: () => <span>Send</span>,
  Loader: () => <span>Loader</span>,
  GitBranch: () => <span>GitBranch</span>,
  Info: () => <span>Info</span>,
  Search: () => <span>Search</span>,
}));

vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
    __esModule: true,
  },
}));

import toast from 'react-hot-toast';
import { approvalService } from '@/services/approvalService';
import { lineageService } from '@/services/lineageService';

describe('MultiDepartmentApprovalModal', () => {
  const defaultProps = {
    metricCode: 'M001',
    metricName: '销售额',
    metricId: 1,
    metricType: 'atomic' as const,
    action: 'update' as const,
    newData: { metricName: '新销售额' },
    open: true,
    onClose: vi.fn(),
    onSuccess: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when open is false', () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} open={false} />);
    expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
  });

  it('renders modal when open is true', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByTestId('modal')).toBeInTheDocument();
    });
  });

  it('shows analyzing state initially', () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    expect(screen.getByText('正在分析受影响部门...')).toBeInTheDocument();
  });

  it('displays affected departments after analysis', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('财务部')).toBeInTheDocument();
      expect(screen.getByText('运营部')).toBeInTheDocument();
    });
  });

  it('displays related metrics', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('月度销售额')).toBeInTheDocument();
    });
  });

  it('shows error when reason is empty on submit', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('提交审批')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('提交审批'));
    expect(toast.error).toHaveBeenCalledWith('请填写申请理由');
  });

  it('submits approval with valid reason', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('提交审批')).toBeInTheDocument();
    });
    const textarea = screen.getByPlaceholderText('请详细说明修改的原因和业务价值...');
    fireEvent.change(textarea, { target: { value: '业务需求变更' } });
    fireEvent.click(screen.getByText('提交审批'));

    await waitFor(() => {
      expect(approvalService.submitMultiDepartmentApproval).toHaveBeenCalled();
    });
  });

  it('calls onSuccess with approval ID on success', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('提交审批')).toBeInTheDocument();
    });
    const textarea = screen.getByPlaceholderText('请详细说明修改的原因和业务价值...');
    fireEvent.change(textarea, { target: { value: '业务需求变更' } });
    fireEvent.click(screen.getByText('提交审批'));

    await waitFor(() => {
      expect(defaultProps.onSuccess).toHaveBeenCalledWith('AP-MULTI-001');
    });
  });

  it('shows error toast on submit failure', async () => {
    (approvalService.submitMultiDepartmentApproval as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('fail'));
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('提交审批')).toBeInTheDocument();
    });
    const textarea = screen.getByPlaceholderText('请详细说明修改的原因和业务价值...');
    fireEvent.change(textarea, { target: { value: '业务需求变更' } });
    fireEvent.click(screen.getByText('提交审批'));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('提交审批失败');
    });
  });

  it('switches approval type to urgent', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('紧急审批')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('紧急审批'));
  });

  it('removes department when XCircle is clicked', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('财务部')).toBeInTheDocument();
    });
    const removeButtons = screen.getAllByText('XCircle');
    fireEvent.click(removeButtons[0]);
  });

  it('shows metric code and name', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('M001')).toBeInTheDocument();
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
  });

  it('falls back to manual mode when no departments detected', async () => {
    (lineageService.getAffectedDepartments as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      departments: [],
      relatedMetrics: [],
    });
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索组织...')).toBeInTheDocument();
    });
  });

  it('falls back to manual mode on analysis error', async () => {
    (lineageService.getAffectedDepartments as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('fail'));
    render(<MultiDepartmentApprovalModal {...defaultProps} />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('分析受影响部门失败');
    });
  });

  it('calls onClose when cancel is clicked', async () => {
    const onClose = vi.fn();
    render(<MultiDepartmentApprovalModal {...defaultProps} onClose={onClose} />);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('取消'));
    expect(onClose).toHaveBeenCalled();
  });

  it('shows create action label', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} action="create" />);
    await waitFor(() => {
      expect(screen.getByText('创建')).toBeInTheDocument();
    });
  });

  it('shows delete action label', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} action="delete" />);
    await waitFor(() => {
      expect(screen.getByText('删除')).toBeInTheDocument();
    });
  });

  it('shows derived metric type label', async () => {
    render(<MultiDepartmentApprovalModal {...defaultProps} metricType="derived" />);
    await waitFor(() => {
      expect(screen.getByText('衍生指标')).toBeInTheDocument();
    });
  });
});
