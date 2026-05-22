import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ErrorBoundary, PageErrorFallback, AsyncErrorFallback, PromiseErrorBoundary } from '../../components/ErrorBoundary';

vi.mock('lucide-react', () => ({
  AlertTriangle: () => <svg data-testid="alert-icon" />,
  RefreshCw: () => <svg data-testid="refresh-icon" />,
  Home: () => <svg data-testid="home-icon" />,
  Mail: () => <svg data-testid="mail-icon" />,
}));

vi.mock('../../components/common/Button', () => ({
  Button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
}));

function ThrowingComponent({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Test error message');
  }
  return <div data-testid="child-content">Child Component</div>;
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders children when no error occurs', () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={false} />
      </ErrorBoundary>
    );
    expect(screen.getByTestId('child-content')).toBeInTheDocument();
    expect(screen.getByText('Child Component')).toBeInTheDocument();
  });

  it('renders default error UI when child throws', () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );
    expect(screen.queryByTestId('child-content')).not.toBeInTheDocument();
    expect(screen.getByText('页面出现了一些问题')).toBeInTheDocument();
  });

  it('renders custom fallback when provided and error occurs', () => {
    render(
      <ErrorBoundary fallback={<div data-testid="custom-fallback">Custom Fallback</div>}>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );
    expect(screen.getByTestId('custom-fallback')).toBeInTheDocument();
    expect(screen.getByText('Custom Fallback')).toBeInTheDocument();
  });

  it('calls onError callback when error is caught', () => {
    const onError = vi.fn();
    render(
      <ErrorBoundary onError={onError}>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0].message).toBe('Test error message');
    expect(onError.mock.calls[0][1]).toBeDefined();
  });

  it('displays error details in development mode', () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );
    expect(screen.getByText('错误详情（开发模式）')).toBeInTheDocument();
  });

  it('handleReload resets state and reloads page', () => {
    const reloadMock = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { reload: reloadMock, href: '' },
      writable: true,
    });

    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );

    const refreshBtn = screen.getByText('刷新页面');
    fireEvent.click(refreshBtn);

    expect(reloadMock).toHaveBeenCalled();
  });

  it('handleGoHome resets state and navigates to home', () => {
    const locationMock = { href: '', reload: vi.fn() };
    Object.defineProperty(window, 'location', {
      value: locationMock,
      writable: true,
    });

    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );

    const homeBtn = screen.getByText('返回首页');
    fireEvent.click(homeBtn);

    expect(locationMock.href).toBe('/');
  });

  it('renders report issue button', () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );
    expect(screen.getByText('报告问题')).toBeInTheDocument();
  });

  it('renders support message', () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );
    expect(screen.getByText(/如果问题持续存在/)).toBeInTheDocument();
  });

  it('logs error in DEV mode', () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );
    expect(console.error).toHaveBeenCalled();
  });
});

describe('PageErrorFallback', () => {
  it('renders with default title and message', () => {
    render(<PageErrorFallback />);
    expect(screen.getByText('加载失败')).toBeInTheDocument();
    expect(screen.getByText('页面加载过程中出现问题')).toBeInTheDocument();
  });

  it('renders with custom title and message', () => {
    render(<PageErrorFallback title="自定义标题" message="自定义消息" />);
    expect(screen.getByText('自定义标题')).toBeInTheDocument();
    expect(screen.getByText('自定义消息')).toBeInTheDocument();
  });

  it('renders retry button when onRetry is provided', () => {
    const onRetry = vi.fn();
    render(<PageErrorFallback onRetry={onRetry} />);
    const retryBtn = screen.getByText('重试');
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalled();
  });

  it('does not render retry button when onRetry is not provided', () => {
    render(<PageErrorFallback />);
    expect(screen.queryByText('重试')).not.toBeInTheDocument();
  });

  it('renders home button', () => {
    render(<PageErrorFallback />);
    expect(screen.getByText('返回首页')).toBeInTheDocument();
  });
});

describe('AsyncErrorFallback', () => {
  it('renders error message', () => {
    render(<AsyncErrorFallback error={new Error('Async error')} resetError={vi.fn()} />);
    expect(screen.getByText('操作失败')).toBeInTheDocument();
    expect(screen.getByText('Async error')).toBeInTheDocument();
  });

  it('calls resetError when retry is clicked', () => {
    const resetError = vi.fn();
    render(<AsyncErrorFallback error={new Error('test')} resetError={resetError} />);
    const retryBtn = screen.getByText('重试');
    fireEvent.click(retryBtn);
    expect(resetError).toHaveBeenCalled();
  });

  it('handles non-Error error object', () => {
    render(<AsyncErrorFallback error={'string error' as any} resetError={vi.fn()} />);
    expect(screen.getByText('操作失败')).toBeInTheDocument();
  });
});

describe('PromiseErrorBoundary', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders children with null error when no error', () => {
    const children = vi.fn((error, retry) => (
      <div data-testid="normal">{error === null ? 'no error' : 'has error'}</div>
    ));

    render(<PromiseErrorBoundary>{children}</PromiseErrorBoundary>);

    expect(children).toHaveBeenCalledWith(null, expect.any(Function));
    expect(screen.getByText('no error')).toBeInTheDocument();
  });

  it('renders AsyncErrorFallback when error occurs', () => {
    function ThrowOnRender() {
      throw new Error('Promise error');
    }

    const children = vi.fn((error, retry) => {
      if (error === null) return <ThrowOnRender />;
      return <div>should not reach</div>;
    });

    render(<PromiseErrorBoundary>{children}</PromiseErrorBoundary>);

    expect(screen.getByText('操作失败')).toBeInTheDocument();
    expect(screen.getByText('Promise error')).toBeInTheDocument();
  });

  it('retries and resets error state', () => {
    let shouldThrow = true;

    function ConditionalThrow() {
      if (shouldThrow) throw new Error('Conditional error');
      return <div data-testid="recovered">Recovered</div>;
    }

    render(
      <PromiseErrorBoundary>
        {(error, retry) => {
          if (error) return <AsyncErrorFallback error={error} resetError={retry} />;
          return <ConditionalThrow />;
        }}
      </PromiseErrorBoundary>
    );

    expect(screen.getByText('操作失败')).toBeInTheDocument();

    shouldThrow = false;
    const retryBtn = screen.getByText('重试');
    fireEvent.click(retryBtn);

    expect(screen.getByTestId('recovered')).toBeInTheDocument();
  });
});
