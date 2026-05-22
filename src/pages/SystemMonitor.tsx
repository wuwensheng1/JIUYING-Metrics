import React, { useState, useEffect } from 'react';
import { Card, StatCard } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Table } from '@/components/common/Table';
import {
  Cpu,
  HardDrive,
  MemoryStick,
  Server,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  BarChart3,
  Zap,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  monitorApi,
  SystemMetrics,
  ServiceStatus,
  HealthSummary,
  MonitorStats,
} from '@/services/monitorApi';
import toast from 'react-hot-toast';

const serviceStatusConfig: Record<string, { label: string; status: 'success' | 'warning' | 'error' | 'info' | 'default' }> = {
  UP: { label: '运行中', status: 'success' },
  DEGRADED: { label: '降级', status: 'warning' },
  DOWN: { label: '异常', status: 'error' },
  UNKNOWN: { label: '未知', status: 'default' },
  running: { label: '运行中', status: 'success' },
  stopped: { label: '已停止', status: 'default' },
  error: { label: '异常', status: 'error' },
};

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

const formatUptime = (ms: number): string => {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  return `${hours}小时${minutes}分钟`;
};

export const SystemMonitor: React.FC = () => {
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics | null>(null);
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [apiLogs, setApiLogs] = useState<Record<string, unknown>[]>([]);
  const [healthSummary, setHealthSummary] = useState<HealthSummary | null>(null);
  const [monitorStats, setMonitorStats] = useState<MonitorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [metricsData, svcData, logsData, summaryData, statsData] = await Promise.all([
        monitorApi.getSystemMetrics(),
        monitorApi.getServiceHealth(),
        monitorApi.getRecentApiLogs(),
        monitorApi.getHealthSummary(),
        monitorApi.getMonitorStats(),
      ]);
      setSystemMetrics(metricsData);
      setServices(svcData);
      setApiLogs(logsData);
      setHealthSummary(summaryData);
      setMonitorStats(statsData);
    } catch {
      toast.error('获取监控数据失败');
    }
  };

  useEffect(() => {
    fetchData().finally(() => setLoading(false));
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const serviceColumns = [
    {
      key: 'name',
      title: '服务名称',
      width: 180,
      render: (value: string) => (
        <div className="flex items-center gap-2">
          <Server size={16} className="text-gray-400" />
          <span className="font-medium text-gray-900">{value}</span>
        </div>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (value: string) => (
        <Badge status={serviceStatusConfig[value]?.status || 'default'}>
          {serviceStatusConfig[value]?.label || value}
        </Badge>
      ),
    },
    {
      key: 'responseTime',
      title: '响应时间',
      width: 120,
      render: (value: number) => (
        <div className="flex items-center gap-1">
          <Zap size={14} className={value > 200 ? 'text-orange-500' : 'text-green-500'} />
          <span className={value > 200 ? 'text-orange-600' : 'text-gray-700'}>
            {value > 0 ? `${value}ms` : '-'}
          </span>
        </div>
      ),
    },
    {
      key: 'errorRate',
      title: '错误率',
      width: 100,
      render: (value: number) => (
        <span className={value > 5 ? 'text-red-600 font-medium' : value > 1 ? 'text-orange-600' : 'text-green-600'}>
          {value > 0 ? `${value}%` : '0%'}
        </span>
      ),
    },
    {
      key: 'uptime',
      title: '可用率',
      width: 100,
      render: (value: string) => (
        <span className="text-gray-700">{value || '-'}</span>
      ),
    },
  ];

  const logColumns = [
    {
      key: 'timestamp',
      title: '时间',
      width: 180,
      render: (value: unknown) => (
        <span className="text-sm text-gray-500">
          {typeof value === 'number' ? new Date(value).toLocaleString() : String(value ?? '-')}
        </span>
      ),
    },
    {
      key: 'endpoint',
      title: '接口',
      width: 200,
      render: (value: unknown) => (
        <span className="text-sm font-mono text-gray-700">{String(value ?? '-')}</span>
      ),
    },
    {
      key: 'responseTime',
      title: '响应时间',
      width: 120,
      render: (value: unknown) => (
        <span className="text-sm text-gray-600">
          {typeof value === 'number' ? `${value}ms` : '-'}
        </span>
      ),
    },
    {
      key: 'isError',
      title: '状态',
      width: 80,
      render: (value: unknown) => (
        <Badge status={value ? 'error' : 'success'}>
          {value ? '错误' : '成功'}
        </Badge>
      ),
    },
  ];

  const getUsageColor = (usage: number) => {
    if (usage >= 90) return 'bg-red-500';
    if (usage >= 70) return 'bg-orange-500';
    return 'bg-emerald-500';
  };

  const getUsageTextColor = (usage: number) => {
    if (usage >= 90) return 'text-red-600';
    if (usage >= 70) return 'text-orange-600';
    return 'text-emerald-600';
  };

  const cpuUsage = systemMetrics?.cpu?.usage ?? 0;
  const memUsage = systemMetrics?.memory?.usage ?? 0;
  const jvmUsage = systemMetrics?.jvm?.usage ?? 0;

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 size={40} className="animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">系统监控</h1>
          <p className="text-sm text-gray-500 mt-1">实时监控系统运行状态和资源使用情况</p>
        </div>
        <Button onClick={handleRefresh} disabled={refreshing}>
          <RefreshCw size={18} className={`mr-1 ${refreshing ? 'animate-spin' : ''}`} />
          刷新
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="系统状态"
          value={healthSummary?.overallStatus === 'HEALTHY' ? '健康' : healthSummary?.overallStatus === 'DEGRADED' ? '降级' : healthSummary?.overallStatus ?? '-'}
          icon={<CheckCircle size={20} />}
          trend={healthSummary ? { value: `${healthSummary.services.up}/${healthSummary.services.total} 服务正常`, type: 'up' as const } : undefined}
        />
        <StatCard
          title="CPU使用率"
          value={`${cpuUsage.toFixed(1)}%`}
          icon={<Cpu size={20} />}
          trend={cpuUsage > 80 ? { value: '负载较高', type: 'down' as const } : { value: '运行正常', type: 'up' as const }}
        />
        <StatCard
          title="内存使用率"
          value={`${memUsage.toFixed(1)}%`}
          icon={<Activity size={20} />}
          trend={memUsage > 80 ? { value: '内存紧张', type: 'down' as const } : { value: '运行正常', type: 'up' as const }}
        />
        <StatCard
          title="运行时间"
          value={monitorStats ? formatUptime(monitorStats.uptime) : '-'}
          icon={<Clock size={20} />}
          trend={monitorStats ? { value: `${monitorStats.totalRequests} 请求`, type: 'up' as const } : undefined}
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Cpu size={24} className="text-blue-600" />
            </div>
            <div className="flex-1">
              <div className="text-sm text-gray-500">CPU</div>
              <div className="flex items-baseline gap-2">
                <span className={`text-2xl font-bold ${getUsageTextColor(cpuUsage)}`}>
                  {cpuUsage.toFixed(1)}%
                </span>
                <span className="text-xs text-gray-400">
                  负载 {systemMetrics?.cpu?.loadAverage?.toFixed(2) ?? '-'} / {systemMetrics?.cpu?.processors ?? '-'}核
                </span>
              </div>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all duration-500 ${getUsageColor(cpuUsage)}`}
              style={{ width: `${Math.min(cpuUsage, 100)}%` }}
            />
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
              <MemoryStick size={24} className="text-purple-600" />
            </div>
            <div className="flex-1">
              <div className="text-sm text-gray-500">内存</div>
              <div className="flex items-baseline gap-2">
                <span className={`text-2xl font-bold ${getUsageTextColor(memUsage)}`}>
                  {memUsage.toFixed(1)}%
                </span>
                <span className="text-xs text-gray-400">
                  {formatBytes(systemMetrics?.memory?.used ?? 0)} / {formatBytes(systemMetrics?.memory?.total ?? 0)}
                </span>
              </div>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all duration-500 ${getUsageColor(memUsage)}`}
              style={{ width: `${Math.min(memUsage, 100)}%` }}
            />
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
              <HardDrive size={24} className="text-emerald-600" />
            </div>
            <div className="flex-1">
              <div className="text-sm text-gray-500">JVM堆内存</div>
              <div className="flex items-baseline gap-2">
                <span className={`text-2xl font-bold ${getUsageTextColor(jvmUsage)}`}>
                  {jvmUsage.toFixed(1)}%
                </span>
                <span className="text-xs text-gray-400">
                  {formatBytes(systemMetrics?.jvm?.usedMemory ?? 0)} / {formatBytes(systemMetrics?.jvm?.maxMemory ?? 0)}
                </span>
              </div>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all duration-500 ${getUsageColor(jvmUsage)}`}
              style={{ width: `${Math.min(jvmUsage, 100)}%` }}
            />
          </div>
        </Card>
      </div>

      <Card title="服务状态" actions={
        <div className="flex items-center gap-3 text-sm">
          <span className="flex items-center gap-1">
            <CheckCircle size={14} className="text-green-500" />
            正常 {services.filter(s => s.status === 'UP' || s.status === 'running').length}
          </span>
          <span className="flex items-center gap-1">
            <AlertTriangle size={14} className="text-yellow-500" />
            降级 {services.filter(s => s.status === 'DEGRADED').length}
          </span>
          <span className="flex items-center gap-1">
            <XCircle size={14} className="text-red-500" />
            异常 {services.filter(s => s.status === 'DOWN' || s.status === 'error').length}
          </span>
        </div>
      }>
        <Table columns={serviceColumns} data={services} />
      </Card>

      <Card title="最近API调用">
        <Table columns={logColumns} data={apiLogs} />
      </Card>
    </div>
  );
};
