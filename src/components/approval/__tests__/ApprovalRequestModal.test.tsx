import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ApprovalRequestModal } from '../ApprovalRequestModal';

vi.mock('@/services/metricApi', () => ({
  tagApi: {
    listAll: vi.fn(() => Promise.resolve([
      { id: 1, tagCode: 'T001', tagName: '财务', aliasName: null, description: null, createdAt: '2024-01-01', metricCount: 1 },
    ])),
  },
}));

vi.mock('@/services/approvalService', () => ({
  approvalService: {
    submitMetricApproval: vi.fn(() => Promise.resolve({ success: true, approvalId: 'AP-001' })),
  },
}));

vi.mock('@/components/common/Modal', () => ({
  Modal: ({ open, onClose, title, footer, children }: any) =>
    open ? (
      <div data-testid="modal">
        <div data-testid="modal-title">{title}</div>
        <div data-testid="modal-footer">{footer}</div>
        <button data-testid="modal-close" onClick={onClose}>Close</button>
        {children}
      </div>
    ) : null,
}));

vi.mock('@/components/common/Button', () => ({
  Button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
}));

vi.mock('@/components/common/TextArea', () => ({
  TextArea: ({ value, onChange, ...props }: any) => (
    <textarea data-testid="textarea" value={value} onChange={onChange} {...props} />
  ),
}));

vi.mock('@/components/common/Select', () => ({
  Select: ({ children, ...props }: any) => <select {...props}>{children}</select>,
}));

vi.mock('@/components/common/Badge', () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span>ArrowRight</span>,
  FileText: () => <span>FileText</span>,
  AlertCircle: () => <span>AlertCircle</span>,
}));

vi.mock('react-hot-toast', () => ({
  default: { error: vi.fn(), success: vi.fn() },
}));

import toast from 'react-hot-toast';
import { approvalService } from '@/services/approvalService';

describe('ApprovalRequestModal', () => {
  const defaultProps = {
    metricCode: 'M001',
    metricName: '销售额',
    metricId: 1,
    metricType: 'atomic' as const,
    action: 'update' as const,
    oldData: { metricName: '旧销售额', businessDomain: 'sales' },
    newData: { metricName: '新销售额', businessDomain: 'marketing' },
    open: true,
    onClose: vi.fn(),
    onSubmit: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when open is false', () => {
    render(<ApprovalRequestModal {...defaultProps} open={false} />);
    expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
  });

  it('renders modal when open is true', () => {
    render(<ApprovalRequestModal {...defaultProps} />);
    expect(screen.getByTestId('modal')).toBeInTheDocument();
  });

  it('displays action label in title', () => {
    render(<ApprovalRequestModal {...defaultProps} />);
    expect(screen.getByText('提交修改审批申请')).toBeInTheDocument();
  });

  it('displays create action label', () => {
    render(<ApprovalRequestModal {...defaultProps} action="create" />);
    expect(screen.getByText('提交创建审批申请')).toBeInTheDocument();
  });

  it('displays delete action label', () => {
    render(<ApprovalRequestModal {...defaultProps} action="delete" />);
    expect(screen.getByText('提交删除审批申请')).toBeInTheDocument();
  });

  it('shows metric code and name', () => {
    render(<ApprovalRequestModal {...defaultProps} />);
    expect(screen.getByText('M001')).toBeInTheDocument();
    expect(screen.getByText('销售额')).toBeInTheDocument();
  });

  it('shows changed fields for update action', () => {
    render(<ApprovalRequestModal {...defaultProps} />);
    expect(screen.getByText('修改内容对比')).toBeInTheDocument();
    expect(screen.getByText('指标名称')).toBeInTheDocument();
    expect(screen.getByText('业务域')).toBeInTheDocument();
  });

  it('shows new content for create action', () => {
    render(
      <ApprovalRequestModal
        {...defaultProps}
        action="create"
        newData={{ metricName: '新指标', businessDomain: 'sales' }}
      />
    );
    expect(screen.getByText('新指标内容')).toBeInTheDocument();
  });

  it('shows error when reason is empty on submit', () => {
    render(<ApprovalRequestModal {...defaultProps} />);
    const submitBtn = screen.getByText('提交审批');
    fireEvent.click(submitBtn);
    expect(toast.error).toHaveBeenCalledWith('请填写修改原因');
  });

  it('submits approval with valid reason', async () => {
    render(<ApprovalRequestModal {...defaultProps} />);
    const textarea = screen.getByTestId('textarea');
    fireEvent.change(textarea, { target: { value: '业务需求变更' } });
    const submitBtn = screen.getByText('提交审批');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(approvalService.submitMetricApproval).toHaveBeenCalled();
    });
  });

  it('calls onSubmit with request data on success', async () => {
    render(<ApprovalRequestModal {...defaultProps} />);
    const textarea = screen.getByTestId('textarea');
    fireEvent.change(textarea, { target: { value: '业务需求变更' } });
    const submitBtn = screen.getByText('提交审批');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(defaultProps.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          metricCode: 'M001',
          metricName: '销售额',
          action: 'update',
          reason: '业务需求变更',
        })
      );
    });
  });

  it('shows success toast on submit', async () => {
    render(<ApprovalRequestModal {...defaultProps} />);
    const textarea = screen.getByTestId('textarea');
    fireEvent.change(textarea, { target: { value: '业务需求变更' } });
    const submitBtn = screen.getByText('提交审批');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalled();
    });
  });

  it('shows error toast on submit failure', async () => {
    (approvalService.submitMetricApproval as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('fail'));
    render(<ApprovalRequestModal {...defaultProps} />);
    const textarea = screen.getByTestId('textarea');
    fireEvent.change(textarea, { target: { value: '业务需求变更' } });
    const submitBtn = screen.getByText('提交审批');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('提交失败，请重试');
    });
  });

  it('switches approval type to urgent', () => {
    render(<ApprovalRequestModal {...defaultProps} />);
    const urgentBtn = screen.getByText('紧急审批');
    fireEvent.click(urgentBtn);
    expect(screen.getAllByText('已选择').length).toBeGreaterThan(0);
  });

  it('calls onClose when cancel is clicked', () => {
    const onClose = vi.fn();
    render(<ApprovalRequestModal {...defaultProps} onClose={onClose} />);
    const cancelBtn = screen.getByText('取消');
    fireEvent.click(cancelBtn);
    expect(onClose).toHaveBeenCalled();
  });

  it('shows approval explanation for create action', () => {
    render(<ApprovalRequestModal {...defaultProps} action="create" />);
    expect(screen.getByText('创建新指标需要审批通过后才能生效。')).toBeInTheDocument();
  });

  it('shows approval explanation for update action', () => {
    render(<ApprovalRequestModal {...defaultProps} action="update" />);
    expect(screen.getByText(/指标修改需要审批通过后才能生效/)).toBeInTheDocument();
  });

  it('shows approval explanation for delete action', () => {
    render(<ApprovalRequestModal {...defaultProps} action="delete" />);
    expect(screen.getByText('删除指标需要审批通过后才能生效。')).toBeInTheDocument();
  });

  it('shows atomic metric type badge', () => {
    render(<ApprovalRequestModal {...defaultProps} metricType="atomic" />);
    expect(screen.getByText('原始指标')).toBeInTheDocument();
  });

  it('shows derived metric type badge', () => {
    render(<ApprovalRequestModal {...defaultProps} metricType="derived" />);
    expect(screen.getByText('衍生指标')).toBeInTheDocument();
  });
});
