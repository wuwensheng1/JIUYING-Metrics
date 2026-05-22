import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryWidget } from '../common/QueryWidget';

vi.mock('@/services/aiApi', () => ({
  aiApi: {
    nl2Sql: vi.fn(() => Promise.resolve({
      intent: 'metric_query',
      sql: 'SELECT date, amount FROM sales',
      result: [
        { date: '2024-01-01', amount: 1000 },
        { date: '2024-01-02', amount: 1200 },
      ],
      columns: ['date', 'amount'],
      interpretation: '销售额呈上升趋势',
    })),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }),
}));

describe('QueryWidget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders with metric name', () => {
    render(<QueryWidget metricName="销售额" />);
    expect(screen.getByText('智能查询')).toBeInTheDocument();
    expect(screen.getByText('查看趋势')).toBeInTheDocument();
  });

  it('renders 环比分析 button when metricCode is provided', () => {
    render(<QueryWidget metricName="销售额" metricCode="M001" />);
    expect(screen.getByText('环比分析')).toBeInTheDocument();
  });

  it('does not render 环比分析 button when no metricCode', () => {
    render(<QueryWidget metricName="销售额" />);
    expect(screen.queryByText('环比分析')).toBeNull();
  });

  it('renders 维度分析 button', () => {
    render(<QueryWidget metricName="销售额" />);
    expect(screen.getByText('维度分析')).toBeInTheDocument();
  });

  it('calls aiApi.nl2Sql when 查看趋势 is clicked', async () => {
    const { aiApi } = await import('@/services/aiApi');
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('查看趋势'));
    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalledWith({
        question: '近7天销售额的趋势',
      });
    });
  });

  it('uses businessDomain in default query', async () => {
    const { aiApi } = await import('@/services/aiApi');
    render(<QueryWidget metricName="销售额" businessDomain="生产" />);
    fireEvent.click(screen.getByText('查看趋势'));
    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalledWith({
        question: '近7天生产域销售额的趋势',
      });
    });
  });

  it('shows loading state during query', async () => {
    const { aiApi } = await import('@/services/aiApi');
    let resolveQuery: () => void;
    (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockImplementationOnce(
      () => new Promise(resolve => { resolveQuery = resolve; })
    );
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('查看趋势'));
    expect(screen.getByText('查询中...')).toBeInTheDocument();
    await (async () => { resolveQuery!(); })();
    await waitFor(() => {
      expect(screen.queryByText('查询中...')).toBeNull();
    });
  });

  it('displays query results after successful query', async () => {
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('查看趋势'));
    await waitFor(() => {
      expect(screen.getByText(/共 2 条记录/)).toBeInTheDocument();
    });
  });

  it('shows interpretation after successful query', async () => {
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('查看趋势'));
    await waitFor(() => {
      expect(screen.getByText('销售额呈上升趋势')).toBeInTheDocument();
    });
  });

  it('shows chart type buttons after query', async () => {
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('查看趋势'));
    await waitFor(() => {
      expect(screen.getByText('折线')).toBeInTheDocument();
      expect(screen.getByText('柱状')).toBeInTheDocument();
      expect(screen.getByText('表格')).toBeInTheDocument();
    });
  });

  it('switches to table view when 表格 is clicked', async () => {
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('查看趋势'));
    await waitFor(() => {
      expect(screen.getByText('表格')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('表格'));
    expect(screen.getByText('date')).toBeInTheDocument();
    expect(screen.getByText('amount')).toBeInTheDocument();
  });

  it('calls nl2Sql with 环比 query when 环比分析 is clicked', async () => {
    const { aiApi } = await import('@/services/aiApi');
    render(<QueryWidget metricName="销售额" metricCode="M001" />);
    fireEvent.click(screen.getByText('环比分析'));
    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalledWith({
        question: '销售额的环比变化情况',
      });
    });
  });

  it('calls nl2Sql with 维度 query when 维度分析 is clicked', async () => {
    const { aiApi } = await import('@/services/aiApi');
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('维度分析'));
    await waitFor(() => {
      expect(aiApi.nl2Sql).toHaveBeenCalledWith({
        question: '按维度分析销售额',
      });
    });
  });

  it('handles empty results', async () => {
    const { aiApi } = await import('@/services/aiApi');
    (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      intent: 'metric_query',
      sql: 'SELECT 1',
      result: [],
      columns: [],
      interpretation: '',
    });
    const toast = (await import('react-hot-toast')).default;
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('查看趋势'));
    await waitFor(() => {
      expect(toast).toHaveBeenCalled();
    });
  });

  it('handles query error', async () => {
    const { aiApi } = await import('@/services/aiApi');
    (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('查看趋势'));
    await waitFor(() => {
      expect(screen.queryByText('查询中...')).toBeNull();
    });
  });

  it('applies custom className', () => {
    const { container } = render(<QueryWidget metricName="销售额" className="custom" />);
    expect(container.querySelector('.custom')).toBeInTheDocument();
  });

  it('switches to bar chart view when 柱状 is clicked', async () => {
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('查看趋势'));
    await waitFor(() => {
      expect(screen.getByText('柱状')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('柱状'));
    expect(screen.getByText('折线')).toBeInTheDocument();
  });

  it('switches back to line chart when 折线 is clicked', async () => {
    render(<QueryWidget metricName="销售额" />);
    fireEvent.click(screen.getByText('查看趋势'));
    await waitFor(() => {
      expect(screen.getByText('折线')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('柱状'));
    fireEvent.click(screen.getByText('折线'));
    expect(screen.getByText('柱状')).toBeInTheDocument();
  });
});
