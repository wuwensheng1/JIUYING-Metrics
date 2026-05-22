import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Select } from '../common/Select';

const options = [
  { value: 'option1', label: 'Option 1' },
  { value: 'option2', label: 'Option 2' },
  { value: 'option3', label: 'Option 3' },
];

describe('Select', () => {
  it('renders with placeholder', () => {
    render(<Select options={options} placeholder="Select an option" />);
    expect(screen.getByText('Select an option')).toBeInTheDocument();
  });

  it('renders selected option label', () => {
    render(<Select options={options} value="option2" />);
    expect(screen.getByText('Option 2')).toBeInTheDocument();
  });

  it('opens dropdown when clicked', () => {
    render(<Select options={options} />);
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Option 1')).toBeInTheDocument();
    expect(screen.getByText('Option 2')).toBeInTheDocument();
    expect(screen.getByText('Option 3')).toBeInTheDocument();
  });

  it('calls onChange when option is selected', () => {
    const onChange = vi.fn();
    render(<Select options={options} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByText('Option 2'));
    expect(onChange).toHaveBeenCalledWith('option2');
  });

  it('closes dropdown after selection', () => {
    render(<Select options={options} />);
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByText('Option 2'));
    expect(screen.queryByText('Option 1')).toBeNull();
  });

  it('does not open dropdown when disabled', () => {
    render(<Select options={options} disabled />);
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(screen.queryByText('Option 1')).toBeNull();
  });

  it('applies disabled styles', () => {
    render(<Select options={options} disabled />);
    expect(screen.getByRole('button').className).toContain('bg-gray-100');
  });

  it('shows check mark for selected option', () => {
    const { container } = render(<Select options={options} value="option2" />);
    fireEvent.click(screen.getByRole('button'));
    const checkIcons = container.querySelectorAll('svg');
    expect(checkIcons.length).toBeGreaterThan(0);
  });

  it('applies custom className', () => {
    const { container } = render(<Select options={options} className="custom-class" />);
    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('closes dropdown when clicking outside', () => {
    render(
      <div>
        <div data-testid="outside">Outside</div>
        <Select options={options} />
      </div>
    );
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Option 1')).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByTestId('outside'));
    expect(screen.queryByText('Option 1')).toBeNull();
  });

  it('applies ring styles when open', () => {
    render(<Select options={options} />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(button.className).toContain('ring-2');
  });
});
