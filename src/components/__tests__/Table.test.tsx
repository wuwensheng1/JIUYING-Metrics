import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Table } from '../common/Table';

describe('Table', () => {
  const columns = [
    { key: 'name', title: 'Name' },
    { key: 'age', title: 'Age' },
  ];

  const data = [
    { name: 'Alice', age: 30 },
    { name: 'Bob', age: 25 },
  ];

  it('renders table with data', () => {
    render(<Table columns={columns} data={data} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Age')).toBeInTheDocument();
  });

  it('renders empty text when no data', () => {
    render(<Table columns={columns} data={[]} />);
    expect(screen.getByText('暂无数据')).toBeInTheDocument();
  });

  it('renders custom empty text', () => {
    render(<Table columns={columns} data={[]} emptyText="No data available" />);
    expect(screen.getByText('No data available')).toBeInTheDocument();
  });

  it('renders loading skeleton', () => {
    const { container } = render(<Table columns={columns} data={data} loading={true} />);
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('calls onRowClick when row is clicked', () => {
    const onRowClick = vi.fn();
    render(<Table columns={columns} data={data} onRowClick={onRowClick} />);
    fireEvent.click(screen.getByText('Alice'));
    expect(onRowClick).toHaveBeenCalledWith(data[0]);
  });

  it('applies cursor-pointer when onRowClick is provided', () => {
    const { container } = render(<Table columns={columns} data={data} onRowClick={() => {}} />);
    const row = container.querySelector('tbody tr');
    expect(row?.className).toContain('cursor-pointer');
  });

  it('renders custom column render function', () => {
    const customColumns = [
      { key: 'name', title: 'Name', render: (value: unknown) => <strong>{String(value)}</strong> },
      { key: 'age', title: 'Age' },
    ];
    render(<Table columns={customColumns} data={data} />);
    expect(screen.getByText('Alice').tagName).toBe('STRONG');
  });

  it('renders column with width style', () => {
    const widthColumns = [
      { key: 'name', title: 'Name', width: 200 },
      { key: 'age', title: 'Age' },
    ];
    render(<Table columns={widthColumns} data={data} />);
    const th = screen.getByText('Name');
    expect(th.style.width).toBe('200px');
  });

  it('applies custom className', () => {
    const { container } = render(<Table columns={columns} data={data} className="custom" />);
    expect(container.firstChild).toHaveClass('custom');
  });

  it('renders cell values as strings', () => {
    const numData = [{ name: 'Test', age: 42 }];
    render(<Table columns={columns} data={numData} />);
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('renders empty string for null values', () => {
    const nullData = [{ name: null, age: 25 }];
    render(<Table columns={columns} data={nullData as any} />);
    const cells = screen.getAllByRole('cell');
    expect(cells[0].textContent).toBe('');
  });
});
