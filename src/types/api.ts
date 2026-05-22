export interface ApiResponse<T = any> {
  code: number;
  data: T;
  message: string;
  timestamp?: string;
}

export interface ApiError {
  code: number;
  message: string;
  details?: string;
  timestamp?: string;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
  total?: number;
}

export interface PaginatedResponse<T> {
  list: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export type ApiStatus = 'idle' | 'loading' | 'success' | 'error';

export interface ApiState<T> {
  data: T | null;
  status: ApiStatus;
  error: ApiError | null;
  loading: boolean;
}

export class ApiException extends Error {
  code: number;
  details?: string;
  timestamp: string;

  constructor(code: number, message: string, details?: string) {
    super(message);
    this.name = 'ApiException';
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

export const createApiState = <T>(): ApiState<T> => ({
  data: null,
  status: 'idle',
  error: null,
  loading: false,
});

export const handleApiError = (error: unknown): ApiError => {
  if (error instanceof ApiException) {
    return {
      code: error.code,
      message: (error instanceof Error ? error.message : ''),
      details: error.details,
      timestamp: error.timestamp,
    };
  }

  if (error instanceof Error) {
    return {
      code: -1,
      message: (error instanceof Error ? error.message : undefined) || '网络错误，请稍后重试',
      timestamp: new Date().toISOString(),
    };
  }

  return {
    code: -1,
    message: '未知错误，请稍后重试',
    timestamp: new Date().toISOString(),
  };
};

export const isSuccessCode = (code: number): boolean => {
  return code >= 200 && code < 300;
};

export const ERROR_CODES = {
  SUCCESS: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_ERROR: 500,
  NETWORK_ERROR: -1,
} as const;

export const ERROR_MESSAGES: Record<number, string> = {
  200: '操作成功',
  400: '请求参数错误',
  401: '未登录或登录已过期，请重新登录',
  403: '没有权限访问该资源',
  404: '请求的资源不存在',
  500: '服务器内部错误，请稍后重试',
  [-1]: '网络错误，请检查网络连接',
  0: '未知错误，请稍后重试',
};

export const getErrorMessage = (code: number, customMessage?: string): string => {
  if (customMessage) return customMessage;
  return ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES] || ERROR_MESSAGES[-1];
};

export const delay = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

export const retry = async <T>(
  fn: () => Promise<T>,
  options: {
    retries?: number;
    delay?: number;
    exponential?: boolean;
  } = {}
): Promise<T> => {
  const { retries = 3, delay: initialDelay = 1000, exponential = true } = options;

  let lastError: Error;

  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error: unknown) {
      lastError = error as Error;

      if (i < retries - 1) {
        const waitTime = exponential
          ? initialDelay * Math.pow(2, i)
          : initialDelay;

        await delay(waitTime);
      }
    }
  }

  throw lastError!;
};

export const withTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutError?: Error
): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(
        () => reject(timeoutError || new Error('请求超时')),
        timeoutMs
      )
    ),
  ]);
};

export const createRequestId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};
