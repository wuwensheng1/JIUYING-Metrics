import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TextArea } from '../common/TextArea';

describe('TextArea', () => {
  it('renders with placeholder', () => {
    render(<TextArea placeholder="Enter description" />);
    expect(screen.getByPlaceholderText('Enter description')).toBeInTheDocument();
  });

  it('renders with value', () => {
    render(<TextArea value="test content" onChange={() => {}} />);
    expect(screen.getByDisplayValue('test content')).toBeInTheDocument();
  });

  it('calls onChange when value changes', () => {
    const onChange = vi.fn();
    render(<TextArea onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'new content' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('renders with default rows of 4', () => {
    render(<TextArea />);
    expect(screen.getByRole('textbox').getAttribute('rows')).toBe('4');
  });

  it('renders with custom rows', () => {
    render(<TextArea rows={6} />);
    expect(screen.getByRole('textbox').getAttribute('rows')).toBe('6');
  });

  it('disables textarea when disabled prop is true', () => {
    render(<TextArea disabled />);
    expect(screen.getByRole('textbox')).toBeDisabled();
  });

  it('applies disabled styles', () => {
    render(<TextArea disabled />);
    expect(screen.getByRole('textbox').className).toContain('bg-gray-100');
  });

  it('applies custom className', () => {
    render(<TextArea className="custom-class" />);
    expect(screen.getByRole('textbox').className).toContain('custom-class');
  });

  it('applies resize-none class', () => {
    render(<TextArea />);
    expect(screen.getByRole('textbox').className).toContain('resize-none');
  });
});
