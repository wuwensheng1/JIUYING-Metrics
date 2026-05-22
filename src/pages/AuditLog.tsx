import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Select } from '@/components/common/Select';
import { Table } from '@/components/common/Table';
import {
  Search,
  Download,
  Filter,
  Clock,
  User,
  FileText,
  Shield,
  Eye,
  Calendar,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { auditApi, AuditDTO } from '@/services/auditApi';

type OperationType = 'create' | 'update' | 'delete' | 'approve' | 'deploy' | 'register' | 'test' | 'start' | 'stop' | 'execute' | 'handle' | 'check' | 'generate' | 'send' | 'rollback' | 'submit' | 'cancel' | 'escalate' | 'refresh' | 'pull' | 'ask' | 'import' | 'batch' | 'reset' | 'change' | string;

interface AuditRecord {
  id: number;
  timestamp: string;
  operator: string;
  operationType: OperationType;
  targetObject: string;
  detail: string;
  ipAddress: string;
}

const operationTypeConfig: Record<string, { label: string; status: 'success' | 'warning' | 'error' | 'info' | 'default' }> = {
  create: { label: '创建', status: 'success' },
  update: { label: '修改', status: 'info' },
  delete: { label: '删除', status: 'error' },
  approve: { label: '审批', status: 'warning' },
  deploy: { label: '部署', status: 'info' },
  register: { label: '注册', status: 'success' },
  test: { label: '测试', status: 'info' },
  start: { label: '启动', status: 'success' },
  stop: { label: '停止', status: 'default' },
  execute: { label: '执行', status: 'info' },
  handle: { label: '处理', status: 'warning' },
  check: { label: '检查', status: 'info' },
  generate: { label: '生成', status: 'success' },
  send: { label: '发送', status: 'info' },
  rollback: { label: '回滚', status: 'error' },
  submit: { label: '提交', status: 'info' },
  cancel: { label: '取消', status: 'default' },
  escalate: { label: '升级', status: 'warning' },
  refresh: { label: '刷新', status: 'info' },
  pull: { label: '拉取', status: 'info' },
  ask: { label: '查询', status: 'info' },
  import: { label: '导入', status: 'success' },
  batch: { label: '批量', status: 'info' },
  reset: { label: '重置', status: 'warning' },
  change: { label: '变更', status: 'info' },
};

const getOperationTypeConfig = (opType: string): { label: string; status: 'success' | 'warning' | 'error' | 'info' | 'default' } => {
  if (!opType) return { label: '未知', status: 'default' as const };
  const lower = opType.toLowerCase();
  if (operationTypeConfig[lower]) return operationTypeConfig[lower];
  if (lower.startsWith('create')) return { label: '创建', status: 'success' as const };
  if (lower.startsWith('update') || lower.startsWith('change')) return { label: '修改', status: 'info' as const };
  if (lower.startsWith('delete') || lower.startsWith('remove')) return { label: '删除', status: 'error' as const };
  if (lower.startsWith('approve')) return { label: '审批', status: 'warning' as const };
  if (lower.startsWith('deploy') || lower.startsWith('start') || lower.startsWith('execute')) return { label: '执行', status: 'info' as const };
  if (lower.startsWith('stop') || lower.startsWith('cancel')) return { label: '停止', status: 'default' as const };
  if (lower.startsWith('handle') || lower.startsWith('escalate')) return { label: '处理', status: 'warning' as const };
  if (lower.startsWith('register') || lower.startsWith('import')) return { label: '注册', status: 'success' as const };
  if (lower.startsWith('test') || lower.startsWith('check')) return { label: '检查', status: 'info' as const };
  if (lower.startsWith('generate') || lower.startsWith('send')) return { label: '生成', status: 'info' as const };
  if (lower.startsWith('rollback')) return { label: '回滚', status: 'error' as const };
  if (lower.startsWith('submit') || lower.startsWith('batch')) return { label: '提交', status: 'info' as const };
  if (lower.startsWith('refresh') || lower.startsWith('pull')) return { label: '同步', status: 'info' as const };
  if (lower.startsWith('ask') || lower.startsWith('query')) return { label: '查询', status: 'info' as const };
  if (lower.startsWith('reset')) return { label: '重置', status: 'warning' as const };
  const parts = opType.split('_');
  if (parts.length > 1) {
    const action = (parts[parts.length - 1] || '').toLowerCase();
    if (operationTypeConfig[action]) return operationTypeConfig[action];
  }
  const colonParts = opType.split(':');
  if (colonParts.length > 1) {
    const action = (colonParts[colonParts.length - 1] || '').toLowerCase();
    return getOperationTypeConfig(action);
  }
  return { label: opType, status: 'default' as const };
};

const operationTypeOptions = [
  { value: '', label: '全部类型' },
  { value: 'create', label: '创建' },
  { value: 'update', label: '修改' },
  { value: 'delete', label: '删除' },
  { value: 'approve', label: '审批' },
  { value: 'deploy', label: '部署' },
];

export const AuditLog: React.FC = () => {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [filterOperator, setFilterOperator] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AuditRecord | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [logs, setLogs] = useState<AuditRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const pageSize = 10;

  const mapDtoToRecord = (dto: AuditDTO): AuditRecord => ({
    id: dto.id,
    timestamp: dto.createdAt,
    operator: dto.operator,
    operationType: dto.operationType as OperationType,
    targetObject: dto.targetObject,
    detail: dto.detail,
    ipAddress: dto.ipAddress,
  });

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const result = await auditApi.listLogs({
        operationType: filterType || undefined,
        startTime: startDate || undefined,
        endTime: endDate || undefined,
        page: currentPage,
        size: pageSize,
      });
      const records = (result.records || []).map(mapDtoToRecord);
      setLogs(records);
      setTotalRecords(result.total);
    } catch (error: unknown) {
      toast.error('获取审计日志失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [currentPage, filterType, startDate, endDate]);

  const filteredLogs = logs.filter((log) => {
    const matchKeyword =
      !searchKeyword ||
      (log.targetObject || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (log.detail || '').toLowerCase().includes(searchKeyword.toLowerCase());
    const matchOperator =
      !filterOperator || (log.operator || '').includes(filterOperator);
    return matchKeyword && matchOperator;
  });

  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));

  const stats = {
    total: totalRecords,
    today: logs.filter((l) => l.timestamp?.startsWith(new Date().toISOString().slice(0, 10))).length,
    create: logs.filter((l) => l.operationType === 'create').length,
    update: logs.filter((l) => l.operationType === 'update').length,
    delete: logs.filter((l) => l.operationType === 'delete').length,
    approve: logs.filter((l) => l.operationType === 'approve').length,
    deploy: logs.filter((l) => l.operationType === 'deploy').length,
  };

  const handleViewDetail = (record: AuditRecord) => {
    setSelectedRecord(record);
    setDetailModalOpen(true);
  };

  const handleExport = () => {
    const csvHeader = '时间,操作人,操作类型,操作对象,操作详情,IP地址\n';
    const csvBody = filteredLogs
      .map(
        (l) =>
          `${l.timestamp},${l.operator},${getOperationTypeConfig(l.operationType).label},${l.targetObject},${l.detail},${l.ipAddress}`
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + csvHeader + csvBody], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `审计日志_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('导出成功');
  };

  const handleReset = () => {
    setSearchKeyword('');
    setFilterType('');
    setFilterOperator('');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  const columns = [
    {
      key: 'timestamp',
      title: '时间',
      width: 170,
      render: (value: string) => (
        <div className="flex items-center gap-1 text-sm text-gray-600">
          <Clock size={14} className="text-gray-400" />
          {value}
        </div>
      ),
    },
    {
      key: 'operator',
      title: '操作人',
      width: 100,
      render: (value: string) => (
        <div className="flex items-center gap-1">
          <User size={14} className="text-gray-400" />
          <span className="font-medium text-gray-900">{value}</span>
        </div>
      ),
    },
    {
      key: 'operationType',
      title: '操作类型',
      width: 100,
      render: (value: OperationType) => {
        const cfg = getOperationTypeConfig(value);
        return (
          <Badge status={cfg.status}>
            {cfg.label}
          </Badge>
        );
      },
    },
    {
      key: 'targetObject',
      title: '操作对象',
      width: 200,
      render: (value: string) => (
        <span className="font-medium text-gray-900">{value}</span>
      ),
    },
    {
      key: 'detail',
      title: '操作详情',
      width: 300,
      render: (value: string) => (
        <span className="text-sm text-gray-600 truncate block max-w-[280px]" title={value}>
          {value}
        </span>
      ),
    },
    {
      key: 'ipAddress',
      title: 'IP地址',
      width: 140,
      render: (value: string) => (
        <span className="text-sm text-gray-500 font-mono">{value}</span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 80,
      render: (_: unknown, row: AuditRecord) => (
        <Button variant="text" size="sm" onClick={() => handleViewDetail(row)}>
          <Eye size={16} />
        </Button>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">审计日志</h1>
          <p className="text-sm text-gray-500 mt-1">查看系统操作记录和审计追踪</p>
        </div>
        <Button onClick={handleExport}>
          <Download size={18} className="mr-1" />
          导出日志
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-blue-200 flex items-center justify-center">
              <FileText size={24} className="text-blue-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-900">{stats.total}</div>
              <div className="text-sm text-blue-700">日志总数</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-green-200 flex items-center justify-center">
              <Calendar size={24} className="text-green-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-900">{stats.today}</div>
              <div className="text-sm text-green-700">今日操作</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-purple-200 flex items-center justify-center">
              <Shield size={24} className="text-purple-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-900">{stats.create + stats.update}</div>
              <div className="text-sm text-purple-700">变更操作</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-orange-200 flex items-center justify-center">
              <RefreshCw size={24} className="text-orange-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-900">{stats.approve + stats.deploy}</div>
              <div className="text-sm text-orange-700">审批/部署</div>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="搜索操作对象或详情..."
                value={searchKeyword}
                onChange={(e) => { setSearchKeyword(e.target.value); setCurrentPage(1); }}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-64"
              />
            </div>
            <Select
              value={filterType}
              onChange={(val) => { setFilterType(val as string); setCurrentPage(1); }}
              options={operationTypeOptions}
            />
            <Input
              placeholder="操作人"
              value={filterOperator}
              onChange={(e) => { setFilterOperator(e.target.value); setCurrentPage(1); }}
              className="w-32"
            />
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setCurrentPage(1); }}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
              />
              <span className="text-gray-400">至</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setCurrentPage(1); }}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
              />
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={handleReset}>
            <Filter size={14} className="mr-1" />
            重置
          </Button>
        </div>

        <Table columns={columns} data={filteredLogs} loading={loading} />

        {totalRecords > 0 && (
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-500">
              共 {totalRecords} 条记录，第 {currentPage} / {totalPages} 页
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(currentPage - 1)}
              >
                <ChevronLeft size={16} />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
              >
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="操作详情"
      >
        {selectedRecord && (
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  selectedRecord.operationType === 'create' ? 'bg-green-100 text-green-600' :
                  selectedRecord.operationType === 'update' ? 'bg-blue-100 text-blue-600' :
                  selectedRecord.operationType === 'delete' ? 'bg-red-100 text-red-600' :
                  selectedRecord.operationType === 'approve' ? 'bg-yellow-100 text-yellow-600' :
                  'bg-indigo-100 text-indigo-600'
                }`}>
                  <Shield size={20} />
                </div>
                <div>
                  <div className="font-semibold text-gray-900">{selectedRecord.targetObject}</div>
                  <Badge status={getOperationTypeConfig(selectedRecord.operationType).status}>
                    {getOperationTypeConfig(selectedRecord.operationType).label}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">操作时间</div>
                <div className="font-medium text-gray-900 flex items-center gap-1">
                  <Clock size={14} className="text-gray-400" />
                  {selectedRecord.timestamp}
                </div>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">操作人</div>
                <div className="font-medium text-gray-900 flex items-center gap-1">
                  <User size={14} className="text-gray-400" />
                  {selectedRecord.operator}
                </div>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">IP地址</div>
                <div className="font-medium text-gray-900 font-mono">{selectedRecord.ipAddress}</div>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">操作类型</div>
                <Badge status={getOperationTypeConfig(selectedRecord.operationType).status}>
                  {getOperationTypeConfig(selectedRecord.operationType).label}
                </Badge>
              </div>
            </div>

            <div className="p-3 bg-white border border-gray-200 rounded">
              <div className="text-xs text-gray-500 mb-1">操作详情</div>
              <div className="text-sm text-gray-900">{selectedRecord.detail}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
