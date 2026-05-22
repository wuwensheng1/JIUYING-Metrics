import React, { Component, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Mail } from 'lucide-react';
import { Button } from './common/Button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({
      error,
      errorInfo,
    });

    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught an error:', error, errorInfo);
    } else {
      console.error('ErrorBoundary caught an error:', (error instanceof Error ? error.message : undefined));
    }

    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    this.logError(error, errorInfo);
  }

  logError = (error: Error, errorInfo: React.ErrorInfo) => {
    const errorLog = {
      message: (error instanceof Error ? error.message : undefined),
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    };

    if (import.meta.env.DEV) {
      console.error('Error Log:', JSON.stringify(errorLog, null, 2));
    } else {
      console.error('Error occurred:', errorLog.message, errorLog.timestamp);
    }
  };

  handleReload = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full">
            <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-red-100 rounded-full mb-6">
                <AlertTriangle size={40} className="text-red-500" />
              </div>

              <h1 className="text-2xl font-bold text-gray-900 mb-3">
                页面出现了一些问题
              </h1>

              <p className="text-gray-500 mb-6">
                很抱歉，页面在加载过程中遇到了错误。请尝试刷新页面或返回首页。
              </p>

              {this.state.error && (
                <details className="text-left mb-6 p-4 bg-gray-50 rounded-lg">
                  <summary className="font-medium text-gray-700 cursor-pointer">
                    错误详情（开发模式）
                  </summary>
                  <pre className="mt-3 text-xs text-red-600 overflow-auto max-h-48 whitespace-pre-wrap">
                    {this.state.error?.message}
                    {'\n\n'}
                    {this.state.error?.stack}
                  </pre>
                </details>
              )}

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={this.handleReload}>
                  <RefreshCw size={16} className="mr-2" />
                  刷新页面
                </Button>
                <Button variant="secondary" onClick={this.handleGoHome}>
                  <Home size={16} className="mr-2" />
                  返回首页
                </Button>
                <Button variant="text" onClick={() => window.open('mailto:support@example.com?subject=Error Report', '_blank')}>
                  <Mail size={16} className="mr-2" />
                  报告问题
                </Button>
              </div>

              <p className="text-xs text-gray-400 mt-8">
                如果问题持续存在，请联系技术支持团队。
              </p>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export const PageErrorFallback: React.FC<{
  title?: string;
  message?: string;
  onRetry?: () => void;
}> = ({
  title = '加载失败',
  message = '页面加载过程中出现问题',
  onRetry
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
        <AlertTriangle size={32} className="text-red-500" />
      </div>

      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500 text-center mb-6 max-w-md">{message}</p>

      <div className="flex gap-3">
        {onRetry && (
          <Button onClick={onRetry}>
            <RefreshCw size={14} className="mr-2" />
            重试
          </Button>
        )}
        <Button variant="secondary" onClick={() => window.location.href = '/'}>
          <Home size={14} className="mr-2" />
          返回首页
        </Button>
      </div>
    </div>
  );
};

export const AsyncErrorFallback: React.FC<{
  error: Error;
  resetError: () => void;
}> = ({ error, resetError }) => {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle size={20} className="text-red-500 mt-0.5" />
        <div className="flex-1">
          <h4 className="font-medium text-red-900 mb-1">操作失败</h4>
          <p className="text-sm text-red-700 mb-3">{(error instanceof Error ? error.message : undefined)}</p>
          <Button variant="danger" size="sm" onClick={resetError}>
            <RefreshCw size={14} className="mr-1" />
            重试
          </Button>
        </div>
      </div>
    </div>
  );
};

export class PromiseErrorBoundary extends Component<
  { children: (error: Error | null, retry: () => void) => ReactNode },
  State
> {
  constructor(props: { children: (error: Error | null, retry: () => void) => ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <AsyncErrorFallback
          error={this.state.error!}
          resetError={this.handleRetry}
        />
      );
    }

    return this.props.children(null, this.handleRetry);
  }
}
