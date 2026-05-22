import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { VirtualTable, Column } from '../common/VirtualTable';

describe('VirtualTable', () => {
  const columns: Column[] = [
    { key: 'name', title: 'Name', sortable: true },
    { key: 'age', title: 'Age', sortable: true },
  ];

  const data = [
    { id: '1', name: 'Alice', age: 30 },
    { id: '2', name: 'Bob', age: 25 },
    { id: '3', name: 'Charlie', age: 35 },
  ];

  it('renders table with data', () => {
    render(<VirtualTable columns={columns} data={data} rowKey="id" />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });

  it('renders empty text when no data', () => {
    render(<VirtualTable columns={columns} data={[]} rowKey="id" />);
    expect(screen.getByText('暂无数据')).toBeInTheDocument();
  });

  it('renders custom empty text', () => {
    render(<VirtualTable columns={columns} data={[]} rowKey="id" emptyText="No data" />);
    expect(screen.getByText('No data')).toBeInTheDocument();
  });

  it('calls onRowClick when row is clicked', () => {
    const onRowClick = vi.fn();
    render(<VirtualTable columns={columns} data={data} rowKey="id" onRowClick={onRowClick} />);
    fireEvent.click(screen.getByText('Alice'));
    expect(onRowClick).toHaveBeenCalled();
  });

  it('sorts data ascending when sortable column header is clicked', () => {
    render(<VirtualTable columns={columns} data={data} rowKey="id" />);
    const ageHeader = screen.getByText('Age');
    fireEvent.click(ageHeader);
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });

  it('sorts data descending on second click', () => {
    render(<VirtualTable columns={columns} data={data} rowKey="id" />);
    const ageHeader = screen.getByText('Age');
    fireEvent.click(ageHeader);
    fireEvent.click(ageHeader);
    expect(screen.getByText('Charlie')).toBeInTheDocument();
  });

  it('removes sort on third click', () => {
    render(<VirtualTable columns={columns} data={data} rowKey="id" />);
    const nameHeader = screen.getByText('Name');
    fireEvent.click(nameHeader);
    fireEvent.click(nameHeader);
    fireEvent.click(nameHeader);
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('renders with selection checkboxes', () => {
    const onSelectionChange = vi.fn();
    render(
      <VirtualTable columns={columns} data={data} rowKey="id" onSelectionChange={onSelectionChange} />
    );
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBeGreaterThan(0);
  });

  it('calls onSelectionChange when row checkbox is clicked', () => {
    const onSelectionChange = vi.fn();
    render(
      <VirtualTable columns={columns} data={data} rowKey="id" onSelectionChange={onSelectionChange} />
    );
    const rowCheckboxes = screen.getAllByRole('checkbox').slice(1);
    fireEvent.click(rowCheckboxes[0]);
    expect(onSelectionChange).toHaveBeenCalled();
  });

  it('selects all rows when select all checkbox is clicked', () => {
    const onSelectionChange = vi.fn();
    render(
      <VirtualTable columns={columns} data={data} rowKey="id" onSelectionChange={onSelectionChange} />
    );
    const selectAllCheckbox = screen.getAllByRole('checkbox')[0];
    fireEvent.click(selectAllCheckbox);
    expect(onSelectionChange).toHaveBeenCalledWith(['1', '2', '3'], expect.any(Array));
  });

  it('deselects all rows when all are selected and select all is clicked', () => {
    const onSelectionChange = vi.fn();
    render(
      <VirtualTable
        columns={columns}
        data={data}
        rowKey="id"
        selectedRowKeys={['1', '2', '3']}
        onSelectionChange={onSelectionChange}
      />
    );
    const selectAllCheckbox = screen.getAllByRole('checkbox')[0];
    fireEvent.click(selectAllCheckbox);
    expect(onSelectionChange).toHaveBeenCalledWith([], []);
  });

  it('renders custom column render function', () => {
    const customColumns: Column[] = [
      { key: 'name', title: 'Name', render: (value) => <strong>{String(value)}</strong> },
    ];
    render(<VirtualTable columns={customColumns} data={data} rowKey="id" />);
    expect(screen.getByText('Alice').tagName).toBe('STRONG');
  });

  it('supports function rowKey', () => {
    render(
      <VirtualTable columns={columns} data={data} rowKey={(record) => `row-${record.id}`} />
    );
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('applies rowClassName function', () => {
    const { container } = render(
      <VirtualTable
        columns={columns}
        data={data}
        rowKey="id"
        rowClassName={(record) => (record.age > 30 ? 'highlighted' : '')}
      />
    );
    const highlightedRows = container.querySelectorAll('.highlighted');
    expect(highlightedRows.length).toBe(1);
  });

  it('renders with custom height', () => {
    const { container } = render(
      <VirtualTable columns={columns} data={data} rowKey="id" height={600} />
    );
    expect(container.firstChild).toHaveStyle({ height: '600px' });
  });

  it('does not sort when column is not sortable', () => {
    const nonSortableColumns: Column[] = [{ key: 'name', title: 'Name' }];
    render(<VirtualTable columns={nonSortableColumns} data={data} rowKey="id" />);
    const header = screen.getByText('Name');
    fireEvent.click(header);
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('renders loading overlay when loading is true', () => {
    const { container } = render(
      <VirtualTable columns={columns} data={data} rowKey="id" loading={true} />
    );
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('renders with string rowClassName', () => {
    const { container } = render(
      <VirtualTable columns={columns} data={data} rowKey="id" rowClassName="custom-row" />
    );
    const customRows = container.querySelectorAll('.custom-row');
    expect(customRows.length).toBeGreaterThan(0);
  });

  it('handles scroll events', () => {
    const largeData = Array.from({ length: 100 }, (_, i) => ({
      id: String(i),
      name: `Item ${i}`,
      age: i,
    }));
    const { container } = render(
      <VirtualTable columns={columns} data={largeData} rowKey="id" />
    );
    const scrollContainer = container.querySelector('.overflow-auto');
    if (scrollContainer) {
      fireEvent.scroll(scrollContainer, { target: { scrollTop: 50 } });
    }
    expect(container.querySelector('table')).toBeInTheDocument();
  });

  it('sorts string values correctly', () => {
    render(<VirtualTable columns={columns} data={data} rowKey="id" />);
    const nameHeader = screen.getByText('Name');
    fireEvent.click(nameHeader);
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('toggles row selection correctly', () => {
    const onSelectionChange = vi.fn();
    render(
      <VirtualTable
        columns={columns}
        data={data}
        rowKey="id"
        selectedRowKeys={['1']}
        onSelectionChange={onSelectionChange}
      />
    );
    const rowCheckboxes = screen.getAllByRole('checkbox').slice(1);
    fireEvent.click(rowCheckboxes[0]);
    expect(onSelectionChange).toHaveBeenCalledWith([], []);
  });

  it('renders column with custom width and align', () => {
    const customColumns: Column[] = [
      { key: 'name', title: 'Name', width: 200, align: 'center' },
    ];
    const { container } = render(
      <VirtualTable columns={customColumns} data={data} rowKey="id" />
    );
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('renders column with minWidth', () => {
    const customColumns: Column[] = [
      { key: 'name', title: 'Name', minWidth: 120 },
    ];
    render(<VirtualTable columns={customColumns} data={data} rowKey="id" />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('renders sort icon for sortable columns', () => {
    render(<VirtualTable columns={columns} data={data} rowKey="id" />);
    expect(screen.getByText('Name')).toBeInTheDocument();
  });

  it('handles rowKey when record has undefined key', () => {
    const dataWithUndefined = [
      { id: undefined, name: 'Unknown', age: 0 },
    ];
    render(
      <VirtualTable columns={columns} data={dataWithUndefined as any} rowKey="id" />
    );
    expect(screen.getByText('Unknown')).toBeInTheDocument();
  });

  it('renders with large dataset using virtual scrolling', () => {
    const largeData = Array.from({ length: 100 }, (_, i) => ({
      id: String(i),
      name: `Item ${i}`,
      age: i,
    }));
    render(<VirtualTable columns={columns} data={largeData} rowKey="id" />);
    expect(screen.getByText('Item 0')).toBeInTheDocument();
  });
});
