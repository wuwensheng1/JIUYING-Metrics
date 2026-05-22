import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Card, StatCard } from '../common/Card';

describe('Card', () => {
  it('renders children', () => {
    render(<Card>Card Content</Card>);
    expect(screen.getByText('Card Content')).toBeInTheDocument();
  });

  it('renders title when provided', () => {
    render(<Card title="Card Title">Content</Card>);
    expect(screen.getByText('Card Title')).toBeInTheDocument();
  });

  it('does not render header when no title or actions', () => {
    const { container } = render(<Card>Content</Card>);
    expect(container.querySelector('.border-b')).toBeNull();
  });

  it('renders actions when provided', () => {
    render(<Card actions={<button>Action</button>}>Content</Card>);
    expect(screen.getByText('Action')).toBeInTheDocument();
  });

  it('renders header when only actions are provided', () => {
    const { container } = render(<Card actions={<button>Action</button>}>Content</Card>);
    expect(container.querySelector('.border-b')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(<Card className="custom-class">Content</Card>);
    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('applies noPadding when noPadding is true', () => {
    const { container } = render(<Card noPadding>Content</Card>);
    const contentDiv = container.querySelector('.p-4');
    expect(contentDiv).toBeNull();
  });

  it('applies padding by default', () => {
    const { container } = render(<Card>Content</Card>);
    const contentDiv = container.querySelector('.p-4');
    expect(contentDiv).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const onClick = vi.fn();
    render(<Card onClick={onClick}>Content</Card>);
    fireEvent.click(screen.getByText('Content'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('applies cursor-pointer when onClick is provided', () => {
    const { container } = render(<Card onClick={() => {}}>Content</Card>);
    expect(container.firstChild).toHaveClass('cursor-pointer');
  });
});

describe('StatCard', () => {
  it('renders title and value', () => {
    render(<StatCard title="Total Sales" value={1000} />);
    expect(screen.getByText('Total Sales')).toBeInTheDocument();
    expect(screen.getByText('1000')).toBeInTheDocument();
  });

  it('renders string value', () => {
    render(<StatCard title="Status" value="Active" />);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('renders icon when provided', () => {
    render(<StatCard title="Test" value={100} icon={<span data-testid="icon">📊</span>} />);
    expect(screen.getByTestId('icon')).toBeInTheDocument();
  });

  it('renders up trend', () => {
    render(<StatCard title="Test" value={100} trend={{ value: '+10%', type: 'up' }} />);
    expect(screen.getByText('↑')).toBeInTheDocument();
    expect(screen.getByText('+10%')).toBeInTheDocument();
  });

  it('renders down trend', () => {
    render(<StatCard title="Test" value={100} trend={{ value: '-5%', type: 'down' }} />);
    expect(screen.getByText('↓')).toBeInTheDocument();
    expect(screen.getByText('-5%')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(<StatCard title="Test" value={100} className="custom" />);
    expect(container.firstChild).toHaveClass('custom');
  });

  it('does not render trend when not provided', () => {
    const { container } = render(<StatCard title="Test" value={100} />);
    expect(container.querySelector('.text-green-600')).toBeNull();
    expect(container.querySelector('.text-red-600')).toBeNull();
  });
});
