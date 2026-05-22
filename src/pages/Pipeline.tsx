import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Table } from '@/components/common/Table';
import {
  Plus,
  Play,
  Square,
  Trash2,
  RefreshCw,
  Clock,
  Database,
  FileText,
} from 'lucide-react';
import {
  pipelineApi,
  PipelineDefinition,
  ExecutionLog,
  CreatePipelineRequest,
} from '@/services/pipelineApi';
import toast from 'react-hot-toast';

const statusBadgeMap: Record<string, { status: 'success' | 'warning' | 'error' | 'default'; label: string }> = {
  running: { status: 'success', label: '运行中' },
  stopped: { status: 'warning', label: '已停止' },
  failed: { status: 'error', label: '失败' },
  disabled: { status: 'default', label: '已禁用' },
};

const getStatusBadge = (status: string) => {
  const config = statusBadgeMap[status] || { status: 'default' as const, label: status };
  return <Badge status={config.status}>{config.label}</Badge>;
};

export const PipelinePage: React.FC = () => {
  const [pipelines, setPipelines] = useState<PipelineDefinition[]>([]);
  const [loading, setLoading] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logs, setLogs] = useState<ExecutionLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [selectedPipeline, setSelectedPipeline] = useState<PipelineDefinition | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const [formData, setFormData] = useState<CreatePipelineRequest>({
    name: '',
    sourceQuery: '',
    targetTable: '',
    dataSourceId: 0,
    cronExpression: '',
    description: '',
  });

  useEffect(() => {
    fetchPipelines();
  }, []);

  const fetchPipelines = async () => {
    setLoading(true);
    try {
      const result = await pipelineApi.list();
      setPipelines(result.records);
    } catch (err: unknown) {
      toast.error('获取管道列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!formData.name || !formData.sourceQuery || !formData.targetTable || !formData.cronExpression) {
      toast.error('请填写必填项');
      return;
    }
    try {
      await pipelineApi.create(formData);
      toast.success('管道创建成功');
      setCreateModalOpen(false);
      fetchPipelines();
    } catch (err: unknown) {
      toast.error('创建管道失败');
    }
  };

  const handleStart = async (id: number) => {
    setActionLoading(id);
    try {
      await pipelineApi.start(id);
      toast.success('管道已启动');
      fetchPipelines();
    } catch (err: unknown) {
      toast.error('启动管道失败');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStop = async (id: number) => {
    setActionLoading(id);
    try {
      await pipelineApi.stop(id);
      toast.success('管道已停止');
      fetchPipelines();
    } catch (err: unknown) {
      toast.error('停止管道失败');
    } finally {
      setActionLoading(null);
    }
  };

  const handleExecute = async (id: number) => {
    setActionLoading(id);
    try {
      await pipelineApi.execute(id);
      toast.success('管道执行成功');
      fetchPipelines();
    } catch (err: unknown) {
      toast.error('执行管道失败');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmId !== null) {
      try {
        await pipelineApi.delete(deleteConfirmId);
        toast.success('管道删除成功');
        fetchPipelines();
      } catch (err: unknown) {
        toast.error('删除管道失败');
      }
      setDeleteConfirmId(null);
    }
  };

  const handleViewLogs = async (pipeline: PipelineDefinition) => {
    setSelectedPipeline(pipeline);
    setLogModalOpen(true);
    setLogsLoading(true);
    try {
      const result = await pipelineApi.listLogs(pipeline.id);
      setLogs(result);
    } catch (err: unknown) {
      toast.error('获取日志失败');
    } finally {
      setLogsLoading(false);
    }
  };

  const openCreateModal = () => {
    setFormData({
      name: '',
      sourceQuery: '',
      targetTable: '',
      dataSourceId: 0,
      cronExpression: '',
      description: '',
    });
    setCreateModalOpen(true);
  };

  const columns = [
    {
      key: 'name',
      title: '管道名称',
      width: 180,
      render: (value: string, row: PipelineDefinition) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-xs text-gray-500">{row.description}</div>
        </div>
      ),
    },
    {
      key: 'dataSourceId',
      title: '数据源ID',
      width: 100,
      render: (value: number) => (
        <div className="flex items-center gap-1">
          <Database size={14} className="text-gray-400" />
          <span>{value}</span>
        </div>
      ),
    },
    {
      key: 'targetTable',
      title: '目标表',
      width: 150,
      render: (value: string) => (
        <span className="text-sm text-gray-700 font-mono">{value}</span>
      ),
    },
    {
      key: 'cronExpression',
      title: 'Cron 表达式',
      width: 140,
      render: (value: string) => (
        <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-800">{value}</code>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (value: string) => getStatusBadge(value),
    },
    {
      key: 'lastRunTime',
      title: '最后运行时间',
      width: 170,
      render: (value: string | null) => (
        <div className="flex items-center gap-1 text-sm text-gray-500">
          <Clock size={14} />
          <span>{value || '-'}</span>
        </div>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 260,
      render: (_: unknown, row: PipelineDefinition) => (
        <div className="flex items-center gap-1">
          <Button
            variant="text"
            size="sm"
            onClick={() => handleStart(row.id)}
            disabled={actionLoading === row.id || row.status === 'running'}
          >
            <Play size={16} className="text-green-600" />
            启动
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={() => handleStop(row.id)}
            disabled={actionLoading === row.id || row.status === 'stopped'}
          >
            <Square size={16} className="text-yellow-600" />
            停止
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={() => handleExecute(row.id)}
            disabled={actionLoading === row.id}
          >
            <RefreshCw size={16} className="text-blue-600" />
            执行
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={() => handleViewLogs(row)}
          >
            <FileText size={16} className="text-gray-600" />
            日志
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={() => setDeleteConfirmId(row.id)}
          >
            <Trash2 size={16} className="text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  const logColumns = [
    {
      key: 'id',
      title: 'ID',
      width: 60,
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (value: string) => getStatusBadge(value),
    },
    {
      key: 'startTime',
      title: '开始时间',
      width: 170,
      render: (value: string | null) => <span className="text-sm text-gray-500">{value || '-'}</span>,
    },
    {
      key: 'endTime',
      title: '结束时间',
      width: 170,
      render: (value: string | null) => <span className="text-sm text-gray-500">{value || '-'}</span>,
    },
    {
      key: 'durationMs',
      title: '耗时(ms)',
      width: 100,
      render: (value: number | null) => <span>{value ?? '-'}</span>,
    },
    {
      key: 'logContent',
      title: '日志内容',
      width: 300,
      render: (value: string | null) => (
        <pre className="text-xs text-gray-600 whitespace-pre-wrap max-h-24 overflow-y-auto">{value || '-'}</pre>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">数据管道</h1>
          <p className="text-sm text-gray-500 mt-1">管理数据管道的创建、调度与执行</p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus size={18} className="mr-1" />
          新建管道
        </Button>
      </div>

      <Card>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw size={32} className="animate-spin text-gray-400" />
          </div>
        ) : (
          <Table columns={columns} data={pipelines} />
        )}

        {!loading && pipelines.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Database size={48} className="mx-auto mb-3" />
            <p>暂无数据管道</p>
          </div>
        )}
      </Card>

      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="新建管道"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              管道名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="请输入管道名称"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              源查询语句 <span className="text-red-500">*</span>
            </label>
            <textarea
              value={formData.sourceQuery}
              onChange={(e) => setFormData({ ...formData, sourceQuery: e.target.value })}
              placeholder="SELECT * FROM source_table WHERE ..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-sm"
              rows={5}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                目标表 <span className="text-red-500">*</span>
              </label>
              <Input
                value={formData.targetTable}
                onChange={(e) => setFormData({ ...formData, targetTable: e.target.value })}
                placeholder="target_table"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                数据源ID <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                value={formData.dataSourceId ? String(formData.dataSourceId) : ''}
                onChange={(e) => setFormData({ ...formData, dataSourceId: Number(e.target.value) })}
                placeholder="请输入数据源ID"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cron 表达式 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.cronExpression}
              onChange={(e) => setFormData({ ...formData, cronExpression: e.target.value })}
              placeholder="0 0 * * *"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="请输入管道描述"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              rows={3}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setCreateModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleCreate}>创建</Button>
        </div>
      </Modal>

      <Modal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        title={`${selectedPipeline?.name || ''} - 执行日志`}
        size="lg"
      >
        {logsLoading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw size={32} className="animate-spin text-emerald-600" />
            <span className="ml-3 text-gray-600">正在加载日志...</span>
          </div>
        ) : (
          <Table columns={logColumns} data={logs} emptyText="暂无执行日志" />
        )}
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="确认删除"
      >
        <p className="text-gray-600">确定要删除该管道吗？此操作无法撤销。</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>
            取消
          </Button>
          <Button onClick={handleDelete} className="bg-red-500 hover:bg-red-600">
            删除
          </Button>
        </div>
      </Modal>
    </div>
  );
};
