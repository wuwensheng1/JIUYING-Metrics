import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Modal } from '../common/Modal';

describe('Modal', () => {
  it('renders nothing when open is false', () => {
    const { container } = render(
      <Modal open={false} onClose={() => {}} title="Test Modal">
        Content
      </Modal>
    );
    expect(container.querySelector('.fixed')).toBeNull();
  });

  it('renders modal when open is true', () => {
    render(
      <Modal open={true} onClose={() => {}} title="Test Modal">
        Content
      </Modal>
    );
    expect(screen.getByText('Test Modal')).toBeInTheDocument();
    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Test Modal">
        Content
      </Modal>
    );
    const closeBtn = screen.getByRole('button');
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when backdrop is clicked', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Test Modal">
        Content
      </Modal>
    );
    const backdrop = document.querySelector('.bg-black');
    fireEvent.click(backdrop!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when Escape key is pressed', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Test Modal">
        Content
      </Modal>
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not call onClose on Escape when modal is closed', () => {
    const onClose = vi.fn();
    render(
      <Modal open={false} onClose={onClose} title="Test Modal">
        Content
      </Modal>
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('renders footer when provided', () => {
    render(
      <Modal open={true} onClose={() => {}} title="Test" footer={<div>Footer</div>}>
        Content
      </Modal>
    );
    expect(screen.getByText('Footer')).toBeInTheDocument();
  });

  it('does not render footer when not provided', () => {
    const { container } = render(
      <Modal open={true} onClose={() => {}} title="Test">
        Content
      </Modal>
    );
    expect(container.querySelector('.bg-gray-50')).toBeNull();
  });

  it('hides close button when showCloseButton is false', () => {
    render(
      <Modal open={true} onClose={() => {}} title="Test" showCloseButton={false}>
        Content
      </Modal>
    );
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('applies sm size class', () => {
    render(
      <Modal open={true} onClose={() => {}} title="Test" size="sm">
        Content
      </Modal>
    );
    const modalContent = screen.getByText('Test').closest('.relative');
    expect(modalContent?.className).toContain('max-w-md');
  });

  it('applies lg size class', () => {
    render(
      <Modal open={true} onClose={() => {}} title="Test" size="lg">
        Content
      </Modal>
    );
    const modalContent = screen.getByText('Test').closest('.relative');
    expect(modalContent?.className).toContain('max-w-4xl');
  });

  it('sets body overflow to hidden when open', () => {
    render(
      <Modal open={true} onClose={() => {}} title="Test">
        Content
      </Modal>
    );
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('restores body overflow on unmount', () => {
    const { unmount } = render(
      <Modal open={true} onClose={() => {}} title="Test">
        Content
      </Modal>
    );
    unmount();
    expect(document.body.style.overflow).toBe('unset');
  });
});
