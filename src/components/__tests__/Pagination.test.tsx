import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Pagination } from '../common/Pagination';

describe('Pagination', () => {
  it('renders with correct item range', () => {
    render(<Pagination current={1} pageSize={10} total={50} onChange={() => {}} />);
    expect(screen.getByText(/显示 1 到 10 条，共 50 条/)).toBeInTheDocument();
  });

  it('renders with correct end item on last page', () => {
    render(<Pagination current={5} pageSize={10} total={47} onChange={() => {}} />);
    expect(screen.getByText(/显示 41 到 47 条，共 47 条/)).toBeInTheDocument();
  });

  it('calls onChange with next page when next button is clicked', () => {
    const onChange = vi.fn();
    render(<Pagination current={1} pageSize={10} total={50} onChange={onChange} />);
    const nextButtons = screen.getAllByRole('button');
    const nextBtn = nextButtons[nextButtons.length - 1];
    fireEvent.click(nextBtn);
    expect(onChange).toHaveBeenCalledWith(2, 10);
  });

  it('calls onChange with previous page when prev button is clicked', () => {
    const onChange = vi.fn();
    render(<Pagination current={2} pageSize={10} total={50} onChange={onChange} />);
    const prevButtons = screen.getAllByRole('button');
    const prevBtn = prevButtons[0];
    fireEvent.click(prevBtn);
    expect(onChange).toHaveBeenCalledWith(1, 10);
  });

  it('disables prev button on first page', () => {
    render(<Pagination current={1} pageSize={10} total={50} onChange={() => {}} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons[0]).toBeDisabled();
  });

  it('disables next button on last page', () => {
    render(<Pagination current={5} pageSize={10} total={50} onChange={() => {}} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons[buttons.length - 1]).toBeDisabled();
  });

  it('renders page number buttons', () => {
    render(<Pagination current={1} pageSize={10} total={30} onChange={() => {}} />);
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('highlights current page', () => {
    render(<Pagination current={2} pageSize={10} total={30} onChange={() => {}} />);
    const activeButton = screen.getByText('2');
    expect(activeButton.className).toContain('bg-primary');
  });

  it('calls onChange when page number is clicked', () => {
    const onChange = vi.fn();
    render(<Pagination current={1} pageSize={10} total={30} onChange={onChange} />);
    fireEvent.click(screen.getByText('2'));
    expect(onChange).toHaveBeenCalledWith(2, 10);
  });

  it('renders size changer when showSizeChanger is true', () => {
    render(<Pagination current={1} pageSize={10} total={50} onChange={() => {}} showSizeChanger={true} />);
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('does not render size changer when showSizeChanger is false', () => {
    render(<Pagination current={1} pageSize={10} total={50} onChange={() => {}} showSizeChanger={false} />);
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('calls onChange with page 1 when page size changes', () => {
    const onChange = vi.fn();
    render(<Pagination current={3} pageSize={10} total={100} onChange={onChange} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '20' } });
    expect(onChange).toHaveBeenCalledWith(1, 20);
  });

  it('shows ellipsis for many pages', () => {
    render(<Pagination current={5} pageSize={10} total={100} onChange={() => {}} />);
    const ellipsis = screen.getAllByText('...');
    expect(ellipsis.length).toBeGreaterThan(0);
  });

  it('renders with single page', () => {
    render(<Pagination current={1} pageSize={10} total={5} onChange={() => {}} />);
    expect(screen.getByText('1')).toBeInTheDocument();
  });
});
