import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Input } from '../common/Input';

describe('Input', () => {
  it('renders with placeholder', () => {
    render(<Input placeholder="Enter text" />);
    expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument();
  });

  it('renders with value', () => {
    render(<Input value="test value" onChange={() => {}} />);
    expect(screen.getByDisplayValue('test value')).toBeInTheDocument();
  });

  it('calls onChange when value changes', () => {
    const onChange = vi.fn();
    render(<Input onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'new value' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('renders with label', () => {
    render(<Input label="Username" />);
    expect(screen.getByText('Username')).toBeInTheDocument();
  });

  it('renders error message', () => {
    render(<Input error="This field is required" />);
    expect(screen.getByText('This field is required')).toBeInTheDocument();
  });

  it('applies error styles when error is present', () => {
    render(<Input error="Error" />);
    const input = screen.getByRole('textbox');
    expect(input.className).toContain('border-red-500');
  });

  it('renders with prefix', () => {
    render(<Input prefix={<span data-testid="prefix">$</span>} />);
    expect(screen.getByTestId('prefix')).toBeInTheDocument();
  });

  it('renders with suffix', () => {
    render(<Input suffix={<span data-testid="suffix">kg</span>} />);
    expect(screen.getByTestId('suffix')).toBeInTheDocument();
  });

  it('disables input when disabled prop is true', () => {
    render(<Input disabled />);
    expect(screen.getByRole('textbox')).toBeDisabled();
  });

  it('applies disabled styles when disabled', () => {
    render(<Input disabled />);
    expect(screen.getByRole('textbox').className).toContain('bg-gray-100');
  });

  it('renders with name attribute', () => {
    render(<Input name="email" />);
    expect(screen.getByRole('textbox').getAttribute('name')).toBe('email');
  });

  it('renders with autoComplete attribute', () => {
    render(<Input autoComplete="off" />);
    expect(screen.getByRole('textbox').getAttribute('autocomplete')).toBe('off');
  });

  it('renders as password type', () => {
    render(<Input type="password" placeholder="Password" />);
    expect(screen.getByPlaceholderText('Password').getAttribute('type')).toBe('password');
  });

  it('renders as email type', () => {
    render(<Input type="email" placeholder="Email" />);
    expect(screen.getByPlaceholderText('Email').getAttribute('type')).toBe('email');
  });

  it('renders as number type', () => {
    render(<Input type="number" placeholder="Number" />);
    expect(screen.getByPlaceholderText('Number').getAttribute('type')).toBe('number');
  });

  it('applies custom className', () => {
    render(<Input className="custom-class" />);
    expect(screen.getByRole('textbox').parentElement?.parentElement?.className).toContain('custom-class');
  });

  it('applies pl-10 when prefix is present', () => {
    render(<Input prefix={<span>$</span>} />);
    expect(screen.getByRole('textbox').className).toContain('pl-10');
  });

  it('applies pr-10 when suffix is present', () => {
    render(<Input suffix={<span>kg</span>} />);
    expect(screen.getByRole('textbox').className).toContain('pr-10');
  });
});
