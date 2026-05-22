import { apiGet } from './api';

export interface CpuInfo {
  usage: number;
  loadAverage: number;
  processors: number;
}

export interface MemoryInfo {
  total: number;
  used: number;
  free: number;
  usage: number;
}

export interface SystemMetrics {
  cpu: CpuInfo;
  memory: MemoryInfo;
  jvm: {
    totalMemory: number;
    usedMemory: number;
    freeMemory: number;
    maxMemory: number;
    usage: number;
  };
  uptime: number;
  timestamp: number;
}

export interface ServiceStatus {
  id: number;
  name: string;
  status: string;
  responseTime: number;
  errorRate: number;
  uptime: string;
  lastCheck: string;
}

export interface MonitorStats {
  cpuUsage: number;
  memoryUsage: number;
  uptime: number;
  totalRequests: number;
  errorCount: number;
  timestamp: number;
}

export interface HealthSummary {
  overallStatus: string;
  services: {
    total: number;
    up: number;
    down: number;
  };
  system: {
    cpuUsage: number;
    memoryUsage: number;
  };
  timestamp: number;
}

export interface DatabaseMetrics {
  databaseProductName: string;
  databaseProductVersion: string;
  driverName: string;
  driverVersion: string;
  totalConnections: number;
  activeConnections: number;
  idleConnections: number;
  timestamp: number;
  error?: string;
}

export interface CacheMetrics {
  usedMemory: string;
  usedMemoryHuman: string;
  usedMemoryPeak: string;
  usedMemoryPeakHuman: string;
  keyspaceHits: number;
  keyspaceMisses: number;
  hitRate: number;
  dbSize: number;
  timestamp: number;
  error?: string;
}

export interface ApiMetrics {
  totalCalls: number;
  totalErrors: number;
  successRate: number;
  errorRate: number;
  avgResponseTime: number;
  totalResponseTime: number;
  timestamp: number;
}

export interface JvmDetails {
  vmName: string;
  vmVersion: string;
  vmVendor: string;
  startTime: number;
  uptime: number;
  inputArguments: string[];
  heapMemory: {
    max: number;
    used: number;
    committed: number;
    init: number;
  };
  nonHeapMemory: {
    max: number;
    used: number;
    committed: number;
    init: number;
  };
  memoryPools: Array<{
    name: string;
    type: string;
    used: number;
    max: number;
  }>;
  garbageCollectors: Array<{
    name: string;
    collectionCount: number;
    collectionTime: number;
  }>;
}

export interface ThreadMetrics {
  threadCount: number;
  peakThreadCount: number;
  daemonThreadCount: number;
  totalStartedThreadCount: number;
  threadStates: Record<string, number>;
}

export interface DiskMetrics {
  partitions: Array<{
    path: string;
    totalSpace: number;
    freeSpace: number;
    usableSpace: number;
    usagePercent: number;
  }>;
  timestamp: number;
}

export const monitorApi = {
  getSystemMetrics: () =>
    apiGet<SystemMetrics>('/system/monitor/metrics'),
  getServiceHealth: () =>
    apiGet<ServiceStatus[]>('/system/monitor/health'),
  getRecentApiLogs: () =>
    apiGet<Record<string, unknown>[]>('/system/monitor/api/logs'),
  getHealthSummary: () =>
    apiGet<HealthSummary>('/system/monitor/health-summary'),
  getDatabaseMetrics: () =>
    apiGet<DatabaseMetrics>('/system/monitor/database'),
  getCacheMetrics: () =>
    apiGet<CacheMetrics>('/system/monitor/cache'),
  getApiMetrics: () =>
    apiGet<ApiMetrics>('/system/monitor/api'),
  getJvmDetails: () =>
    apiGet<JvmDetails>('/system/monitor/jvm'),
  getThreadMetrics: () =>
    apiGet<ThreadMetrics>('/system/monitor/threads'),
  getDiskMetrics: () =>
    apiGet<DiskMetrics>('/system/monitor/disk'),
  getMonitorStats: () =>
    apiGet<MonitorStats>('/system/monitor/stats'),
};
