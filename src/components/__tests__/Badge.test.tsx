import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '../common/Badge';

describe('Badge', () => {
  it('renders children text', () => {
    render(<Badge>Active</Badge>);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('applies success styles', () => {
    render(<Badge status="success">Active</Badge>);
    expect(screen.getByText('Active').className).toContain('bg-green-100');
  });

  it('applies warning styles', () => {
    render(<Badge status="warning">Pending</Badge>);
    expect(screen.getByText('Pending').className).toContain('bg-yellow-100');
  });

  it('applies error styles', () => {
    render(<Badge status="error">Failed</Badge>);
    expect(screen.getByText('Failed').className).toContain('bg-red-100');
  });

  it('applies info styles', () => {
    render(<Badge status="info">Info</Badge>);
    expect(screen.getByText('Info').className).toContain('bg-blue-100');
  });

  it('applies default styles when no status', () => {
    render(<Badge>Default</Badge>);
    expect(screen.getByText('Default').className).toContain('bg-gray-100');
  });

  it('applies small size styles', () => {
    render(<Badge size="sm">Small</Badge>);
    expect(screen.getByText('Small').className).toContain('px-2');
  });

  it('applies medium size styles by default', () => {
    render(<Badge>Medium</Badge>);
    expect(screen.getByText('Medium').className).toContain('px-2.5');
  });

  it('applies custom className', () => {
    render(<Badge className="custom">Custom</Badge>);
    expect(screen.getByText('Custom').className).toContain('custom');
  });

  it('applies rounded-full class', () => {
    render(<Badge>Badge</Badge>);
    expect(screen.getByText('Badge').className).toContain('rounded-full');
  });
});
