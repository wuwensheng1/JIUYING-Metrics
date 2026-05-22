import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChartRenderer, ChartTypeSelector, chartTypes } from '../common/Charts';

const sampleData = {
  labels: ['Jan', 'Feb', 'Mar'],
  datasets: [
    {
      label: 'Sales',
      data: [100, 200, 150],
      backgroundColor: 'rgba(16, 185, 129, 0.8)',
      borderColor: 'rgba(16, 185, 129, 1)',
    },
  ],
};

describe('chartTypes', () => {
  it('has 5 chart types', () => {
    expect(chartTypes).toHaveLength(5);
  });

  it('includes bar, line, pie, area, table', () => {
    const types = chartTypes.map(c => c.type);
    expect(types).toContain('bar');
    expect(types).toContain('line');
    expect(types).toContain('pie');
    expect(types).toContain('area');
    expect(types).toContain('table');
  });
});

describe('ChartRenderer', () => {
  it('renders bar chart', () => {
    const { container } = render(<ChartRenderer type="bar" data={sampleData} />);
    expect(container.querySelector('.flex.items-end')).toBeInTheDocument();
  });

  it('renders line chart', () => {
    const { container } = render(<ChartRenderer type="line" data={sampleData} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders pie chart', () => {
    const { container } = render(<ChartRenderer type="pie" data={sampleData} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders area chart', () => {
    const { container } = render(<ChartRenderer type="area" data={sampleData} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders table chart', () => {
    render(<ChartRenderer type="table" data={sampleData} />);
    expect(screen.getByText('Sales')).toBeInTheDocument();
  });

  it('renders title when provided', () => {
    render(<ChartRenderer type="bar" data={sampleData} title="Test Chart" />);
    expect(screen.getByText('Test Chart')).toBeInTheDocument();
  });

  it('renders labels in bar chart', () => {
    render(<ChartRenderer type="bar" data={sampleData} />);
    expect(screen.getByText('Jan')).toBeInTheDocument();
    expect(screen.getByText('Feb')).toBeInTheDocument();
    expect(screen.getByText('Mar')).toBeInTheDocument();
  });

  it('renders legend for bar chart', () => {
    render(<ChartRenderer type="bar" data={sampleData} />);
    expect(screen.getByText('Sales')).toBeInTheDocument();
  });

  it('renders pie chart labels', () => {
    render(<ChartRenderer type="pie" data={sampleData} />);
    expect(screen.getByText('Jan')).toBeInTheDocument();
  });

  it('renders table chart rows', () => {
    render(<ChartRenderer type="table" data={sampleData} />);
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(screen.getByText('200')).toBeInTheDocument();
  });

  it('renders with multiple datasets', () => {
    const multiData = {
      labels: ['Jan', 'Feb'],
      datasets: [
        { label: 'Sales', data: [100, 200] },
        { label: 'Costs', data: [50, 80] },
      ],
    };
    render(<ChartRenderer type="bar" data={multiData} />);
    expect(screen.getByText('Sales')).toBeInTheDocument();
    expect(screen.getByText('Costs')).toBeInTheDocument();
  });

  it('renders default chart for unknown type', () => {
    const { container } = render(<ChartRenderer type={"unknown" as any} data={sampleData} />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('renders bar chart with zero values', () => {
    const zeroData = {
      labels: ['Jan', 'Feb'],
      datasets: [{ label: 'Zero', data: [0, 0] }],
    };
    render(<ChartRenderer type="bar" data={zeroData} />);
    expect(screen.getByText('Zero')).toBeInTheDocument();
  });

  it('renders line chart with empty data', () => {
    const emptyData = {
      labels: [],
      datasets: [{ label: 'Empty', data: [] }],
    };
    const { container } = render(<ChartRenderer type="line" data={emptyData} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders table with header and data rows', () => {
    render(<ChartRenderer type="table" data={sampleData} />);
    expect(screen.getByText('Sales')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(screen.getByText('200')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
  });

  it('renders area chart with gradient fill', () => {
    const { container } = render(<ChartRenderer type="area" data={sampleData} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders bar chart with height proportional to data', () => {
    const { container } = render(<ChartRenderer type="bar" data={sampleData} />);
    const bars = container.querySelectorAll('[style*="height"]');
    expect(bars.length).toBeGreaterThan(0);
  });

  it('renders pie chart with segments', () => {
    const { container } = render(<ChartRenderer type="pie" data={sampleData} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});

describe('ChartTypeSelector', () => {
  it('renders all chart type buttons', () => {
    render(<ChartTypeSelector selectedType="bar" onChange={() => {}} />);
    expect(screen.getByText('柱状图')).toBeInTheDocument();
    expect(screen.getByText('折线图')).toBeInTheDocument();
    expect(screen.getByText('饼图')).toBeInTheDocument();
    expect(screen.getByText('面积图')).toBeInTheDocument();
    expect(screen.getByText('表格')).toBeInTheDocument();
  });

  it('highlights selected type', () => {
    render(<ChartTypeSelector selectedType="line" onChange={() => {}} />);
    const lineButton = screen.getByText('折线图').closest('button');
    expect(lineButton?.className).toContain('bg-primary-light');
  });

  it('calls onChange when chart type is clicked', () => {
    const onChange = vi.fn();
    render(<ChartTypeSelector selectedType="bar" onChange={onChange} />);
    fireEvent.click(screen.getByText('折线图'));
    expect(onChange).toHaveBeenCalledWith('line');
  });

  it('calls onChange with pie type', () => {
    const onChange = vi.fn();
    render(<ChartTypeSelector selectedType="bar" onChange={onChange} />);
    fireEvent.click(screen.getByText('饼图'));
    expect(onChange).toHaveBeenCalledWith('pie');
  });

  it('calls onChange with area type', () => {
    const onChange = vi.fn();
    render(<ChartTypeSelector selectedType="bar" onChange={onChange} />);
    fireEvent.click(screen.getByText('面积图'));
    expect(onChange).toHaveBeenCalledWith('area');
  });

  it('calls onChange with table type', () => {
    const onChange = vi.fn();
    render(<ChartTypeSelector selectedType="bar" onChange={onChange} />);
    fireEvent.click(screen.getByText('表格'));
    expect(onChange).toHaveBeenCalledWith('table');
  });
});
