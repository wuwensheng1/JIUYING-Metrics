import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MetricLineageModal } from '../MetricLineageModal';

vi.mock('@/services/lineageService', () => ({
  lineageService: {
    getLineageData: vi.fn(() => Promise.resolve({
      upstream: [
        { code: 'T001', name: '销售明细表', type: 'table', level: 'ODS', description: '销售数据', businessDomain: 'sales', updateTime: '2024-01-01', sql: 'SELECT * FROM sales' },
        { code: 'M_UP_01', name: '日销售额', type: 'metric', level: 'DWD', description: '日销售额指标' },
      ],
      downstream: [
        { code: 'R001', name: '月度销售报表', type: 'report', level: 'ADS', description: '月度报表' },
        { code: 'M_DOWN_01', name: '月度销售额', type: 'metric', level: 'DWS', description: '月度汇总' },
      ],
    })),
    analyzeImpact: vi.fn(() => Promise.resolve({
      impactMetrics: 3,
      impactReports: 2,
      impactTasks: 1,
      impactScore: 47,
      criticalPaths: [
        { code: 'R001', name: '月度销售报表', type: 'report' },
      ],
    })),
    getAffectedDepartments: vi.fn(() => Promise.resolve({
      departments: [],
      relatedMetrics: [],
    })),
  },
  LineageNode: undefined,
  LineageData: undefined,
  ImpactAnalysis: undefined,
  LineageLevel: undefined,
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

vi.mock('@/components/common/Badge', () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));

vi.mock('@/components/common/Card', () => ({
  Card: ({ children, ...props }: any) => <div data-testid="card" {...props}>{children}</div>,
}));

vi.mock('lucide-react', () => ({
  GitBranch: () => <span>GitBranch</span>,
  Database: () => <span>Database</span>,
  Table: () => <span>Table</span>,
  LineChart: () => <span>LineChart</span>,
  FileText: () => <span>FileText</span>,
  Activity: () => <span>Activity</span>,
  ChevronRight: () => <span>ChevronRight</span>,
  ChevronDown: () => <span>ChevronDown</span>,
  ArrowRight: () => <span>ArrowRight</span>,
  AlertTriangle: () => <span>AlertTriangle</span>,
  Layers: () => <span>Layers</span>,
  TrendingUp: () => <span>TrendingUp</span>,
  Loader2: () => <span>Loader2</span>,
}));

describe('MetricLineageModal', () => {
  const defaultProps = {
    metricCode: 'M001',
    metricName: '销售额',
    open: true,
    onClose: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when open is false', () => {
    render(<MetricLineageModal {...defaultProps} open={false} />);
    expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
  });

  it('renders modal when open is true', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByTestId('modal')).toBeInTheDocument();
    });
  });

  it('shows loading state initially', () => {
    render(<MetricLineageModal {...defaultProps} />);
    expect(screen.getByText('加载血缘数据中...')).toBeInTheDocument();
  });

  it('displays metric code in title', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('M001')).toBeInTheDocument();
    });
  });

  it('displays metric name in title', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
  });

  it('renders all four tabs after data loads', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('血缘图')).toBeInTheDocument();
      expect(screen.getByText('影响分析')).toBeInTheDocument();
    });
  });

  it('shows graph tab by default after loading', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('当前指标')).toBeInTheDocument();
    });
  });

  it('switches to upstream tab when clicked', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('血缘图')).toBeInTheDocument();
    });
    const upstreamTab = screen.getAllByText(/上游依赖/).find(el => el.tagName === 'BUTTON');
    fireEvent.click(upstreamTab!);
    expect(screen.getByText('销售明细表')).toBeInTheDocument();
  });

  it('switches to downstream tab when clicked', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('血缘图')).toBeInTheDocument();
    });
    const downstreamTab = screen.getAllByText(/下游影响/).find(el => el.tagName === 'BUTTON');
    fireEvent.click(downstreamTab!);
    expect(screen.getByText('月度销售报表')).toBeInTheDocument();
  });

  it('switches to impact analysis tab when clicked', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('影响分析')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('影响分析'));
    expect(screen.getByText('影响指标')).toBeInTheDocument();
    expect(screen.getByText('影响报表')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', async () => {
    const onClose = vi.fn();
    render(<MetricLineageModal {...defaultProps} onClose={onClose} />);
    await waitFor(() => {
      expect(screen.getByTestId('modal-close')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId('modal-close'));
    expect(onClose).toHaveBeenCalled();
  });

  it('toggles upstream node expansion', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('血缘图')).toBeInTheDocument();
    });
    const upstreamTab = screen.getAllByText(/上游依赖/).find(el => el.tagName === 'BUTTON');
    fireEvent.click(upstreamTab!);
    const toggleBtns = screen.getAllByText('ChevronRight');
    fireEvent.click(toggleBtns[0]);
  });

  it('displays impact score on impact tab', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('影响分析')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('影响分析'));
    expect(screen.getByText('47')).toBeInTheDocument();
  });

  it('displays critical paths on impact tab', async () => {
    render(<MetricLineageModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('影响分析')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('影响分析'));
    expect(screen.getByText('月度销售报表')).toBeInTheDocument();
  });
});
