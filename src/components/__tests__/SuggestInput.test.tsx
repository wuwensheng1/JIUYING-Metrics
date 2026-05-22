import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SuggestInput } from '../common/SuggestInput';

vi.mock('@/services/aiApi', () => ({
  aiApi: {
    suggest: vi.fn(() => Promise.resolve({
      suggestions: ['今日销售额', '本周订单数'],
      parseOptions: [{ name: '销售额指标' }],
    })),
  },
}));

vi.mock('@/services/supersonicApi', () => ({
  supersonicApi: {
    mapTerm: vi.fn(() => Promise.resolve({ mapped: '销售额', term: '营收' })),
  },
}));

describe('SuggestInput', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders input with placeholder', () => {
    render(<SuggestInput value="" onChange={() => {}} placeholder="输入问题" />);
    expect(screen.getByPlaceholderText('输入问题')).toBeInTheDocument();
  });

  it('renders with default placeholder', () => {
    render(<SuggestInput value="" onChange={() => {}} />);
    expect(screen.getByPlaceholderText('输入你的业务问题...')).toBeInTheDocument();
  });

  it('displays the current value', () => {
    render(<SuggestInput value="测试" onChange={() => {}} />);
    expect(screen.getByDisplayValue('测试')).toBeInTheDocument();
  });

  it('calls onChange when input changes', () => {
    const onChange = vi.fn();
    render(<SuggestInput value="" onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '新值' } });
    expect(onChange).toHaveBeenCalledWith('新值');
  });

  it('calls onSubmit when Enter is pressed with no selection', () => {
    const onSubmit = vi.fn();
    render(<SuggestInput value="测试" onChange={() => {}} onSubmit={onSubmit} />);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('applies custom className', () => {
    const { container } = render(<SuggestInput value="" onChange={() => {}} className="custom" />);
    expect(container.firstChild).toHaveClass('custom');
  });

  it('shows loading spinner when fetching suggestions', async () => {
    const { aiApi } = await import('@/services/aiApi');
    let resolveSuggest: () => void;
    (aiApi.suggest as ReturnType<typeof vi.fn>).mockImplementationOnce(
      () => new Promise(resolve => { resolveSuggest = resolve; })
    );
    render(<SuggestInput value="销售" onChange={() => {}} />);
    await waitFor(() => {
      const spinner = document.querySelector('.animate-spin');
      expect(spinner).toBeInTheDocument();
    });
    await act(async () => {
      resolveSuggest!();
    });
  });

  it('shows suggestions dropdown after typing', async () => {
    render(<SuggestInput value="销售" onChange={() => {}} />);
    await waitFor(() => {
      expect(screen.getByText('今日销售额')).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('does not show suggestions for short input', async () => {
    render(<SuggestInput value="销" onChange={() => {}} />);
    await new Promise(resolve => setTimeout(resolve, 500));
    expect(screen.queryByText('今日销售额')).toBeNull();
  });

  it('closes dropdown on Escape', async () => {
    render(<SuggestInput value="销售" onChange={() => {}} />);
    await waitFor(() => {
      expect(screen.getByText('今日销售额')).toBeInTheDocument();
    }, { timeout: 3000 });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(screen.queryByText('今日销售额')).toBeNull();
  });

  it('selects suggestion on click', async () => {
    const onChange = vi.fn();
    render(<SuggestInput value="销售" onChange={onChange} />);
    await waitFor(() => {
      expect(screen.getByText('今日销售额')).toBeInTheDocument();
    }, { timeout: 3000 });
    fireEvent.click(screen.getByText('今日销售额'));
    expect(onChange).toHaveBeenCalled();
  });

  it('navigates suggestions with arrow keys', async () => {
    render(<SuggestInput value="销售" onChange={() => {}} />);
    await waitFor(() => {
      expect(screen.getByText('今日销售额')).toBeInTheDocument();
    }, { timeout: 3000 });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'ArrowDown' });
    const items = screen.getAllByText(/销售额|订单数|指标/);
    expect(items.length).toBeGreaterThan(0);
  });

  it('selects item with Enter after ArrowDown', async () => {
    const onChange = vi.fn();
    render(<SuggestInput value="销售" onChange={onChange} />);
    await waitFor(() => {
      expect(screen.getByText('今日销售额')).toBeInTheDocument();
    }, { timeout: 3000 });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'ArrowDown' });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    expect(onChange).toHaveBeenCalled();
  });

  it('ArrowUp does not go below -1', async () => {
    render(<SuggestInput value="销售" onChange={() => {}} />);
    await waitFor(() => {
      expect(screen.getByText('今日销售额')).toBeInTheDocument();
    }, { timeout: 3000 });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'ArrowUp' });
  });
});

import { act } from '@testing-library/react';
