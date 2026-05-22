import React, { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/common/Card';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Select } from '@/components/common/Select';
import { scheduleApi, ScheduleTaskDTO, ScheduleLogDTO } from '@/services/scheduleApi';
import { ScheduleTask } from '@/types';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Play,
  Pause,
  Clock,
  FileText,
  Loader,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const SchedulePage: React.FC = () => {
  const [tasks, setTasks] = useState<ScheduleTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [executionModalOpen, setExecutionModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [runningTaskId, setRunningTaskId] = useState<number | null>(null);
  const [taskLogs, setTaskLogs] = useState<any[]>([]);
  const [taskExecutions, setTaskExecutions] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [loadingExecutions, setLoadingExecutions] = useState(false);

  const parseCronDescription = (cron: string): string => {
    if (cron.startsWith('0 * * * *')) return '每小时整点执行';
    if (cron.startsWith('0 0 * * *')) return '每天凌晨执行';
    if (cron.startsWith('0 0 * * 0')) return '每周日凌晨执行';
    if (cron.startsWith('0 0 1 * *')) return '每月1日凌晨执行';
    if (cron.startsWith('0 */6 * * *')) return '每6小时执行';
    if (cron.startsWith('0 */2 * * *')) return '每2小时执行';
    return `自定义调度: ${cron}`;
  };

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const result = await scheduleApi.listTasks();
      setTasks((result.records || []).map((dto: ScheduleTaskDTO) => ({
        id: dto.id,
        taskName: dto.taskName,
        taskType: dto.taskType,
        cronExpression: dto.cronExpression,
        dataSourceId: dto.dataSourceId || 0,
        status: dto.status as ScheduleTask['status'],
        lastRunTime: dto.lastRunTime,
        nextRunTime: dto.nextRunTime,
        createdAt: dto.createdAt,
        description: dto.config,
      })));
    } catch (error: unknown) {
      toast.error('获取调度任务列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const [formData, setFormData] = useState({
    taskName: '',
    taskType: 'sync',
    cron: '0 * * * *',
    description: '',
    datasourceId: '',
  });

  const taskTypes = [
    { value: 'quality_check', label: '质量检测' },
    { value: 'alert_check', label: '告警检测' },
    { value: 'report_generate', label: '报告生成' },
    { value: 'metric_sync', label: '指标同步' },
    { value: 'data_pipeline', label: '数据管道' },
  ];

  const cronOptions = [
    { value: '0 * * * *', label: '每小时整点' },
    { value: '0 0 * * *', label: '每天凌晨' },
    { value: '0 0 * * 0', label: '每周日凌晨' },
    { value: '0 0 1 * *', label: '每月1日凌晨' },
    { value: '0 */6 * * *', label: '每6小时' },
    { value: '0 */2 * * *', label: '每2小时' },
  ];

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchKeyword =
        !searchKeyword ||
        (task.taskName || '').toLowerCase().includes(searchKeyword.toLowerCase());

      const matchStatus = !filterStatus || task.status === filterStatus;

      return matchKeyword && matchStatus;
    });
  }, [tasks, searchKeyword, filterStatus]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const running = tasks.filter((t) => t.status === 'running').length;
    const stopped = tasks.filter((t) => t.status === 'stopped').length;
    const failed = tasks.filter((t) => t.status === 'failed').length;

    return { total, running, stopped, failed };
  }, [tasks]);

  const handleExecuteTask = async (task: ScheduleTask) => {
    setRunningTaskId(task.id);
    try {
      await scheduleApi.start(task.id);
      toast.success(`任务「${task.taskName}」已启动`);
      fetchTasks();
    } catch (error: unknown) {
      toast.error('任务执行出错');
    } finally {
      setRunningTaskId(null);
    }
  };

  const handleViewLogs = async (taskId: number) => {
    setLogModalOpen(true);
    setLoadingLogs(true);

    try {
      const result = await scheduleApi.listLogs(taskId);
      setTaskLogs((result.records || []).map((dto: ScheduleLogDTO) => ({
        timestamp: dto.startTime,
        level: dto.status === 'success' ? 'success' : dto.status === 'failed' ? 'error' : 'info',
        message: dto.logContent,
      })));
    } catch (error: unknown) {
      toast.error('获取日志失败');
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleViewExecutions = async (taskId: number) => {
    setExecutionModalOpen(true);
    setLoadingExecutions(true);

    try {
      const result = await scheduleApi.listLogs(taskId);
      setTaskExecutions((result.records || []).map((dto: ScheduleLogDTO) => ({
        startTime: dto.startTime,
        endTime: dto.endTime,
        duration: dto.durationMs,
        status: dto.status,
        recordsProcessed: 0,
        errorMessage: '',
      })));
    } catch (error: unknown) {
      toast.error('获取执行记录失败');
    } finally {
      setLoadingExecutions(false);
    }
  };

  const handleToggleStatus = async (task: ScheduleTask) => {
    try {
      if (task.status === 'running') {
        await scheduleApi.stop(task.id);
        toast.success('任务已停止');
      } else {
        await scheduleApi.start(task.id);
        toast.success('任务已启动');
      }
      fetchTasks();
    } catch (error: unknown) {
      toast.error('状态更新失败');
    }
  };

  const handleEdit = (task: ScheduleTask) => {
    setEditingTask(task);
    setFormData({
      taskName: task.taskName,
      taskType: task.taskType,
      cron: task.cronExpression,
      description: task.description || '',
      datasourceId: String(task.dataSourceId || ''),
    });
    setModalOpen(true);
  };

  const handleAdd = () => {
    setEditingTask(null);
    setFormData({
      taskName: '',
      taskType: 'sync',
      cron: '0 * * * *',
      description: '',
      datasourceId: '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.taskName) {
      toast.error('请填写任务名称');
      return;
    }

    try {
      if (editingTask) {
        await scheduleApi.update(editingTask.id, {
          taskName: formData.taskName,
          taskType: formData.taskType,
          cronExpression: formData.cron,
          config: formData.description,
        });
        toast.success('任务更新成功');
      } else {
        await scheduleApi.create({
          taskName: formData.taskName,
          taskType: formData.taskType,
          cronExpression: formData.cron,
          config: formData.description,
        });
        toast.success('任务创建成功');
      }

      setModalOpen(false);
      fetchTasks();
    } catch (error: unknown) {
      toast.error(editingTask ? '任务更新失败' : '任务创建失败');
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmId !== null) {
      try {
        await scheduleApi.delete(deleteConfirmId);
        toast.success('任务删除成功');
        setDeleteConfirmId(null);
        fetchTasks();
      } catch (error: unknown) {
        toast.error('删除失败');
      }
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />;
      case 'stopped':
        return <div className="w-2 h-2 bg-gray-400 rounded-full" />;
      case 'failed':
        return <XCircle size={14} className="text-red-500" />;
      default:
        return <div className="w-2 h-2 bg-gray-400 rounded-full" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { status: 'success' | 'warning' | 'error' | 'default'; label: string }> = {
      running: { status: 'success', label: '运行中' },
      stopped: { status: 'default', label: '已停止' },
      failed: { status: 'error', label: '失败' },
    };
    const config = statusMap[status] || { status: 'default', label: status };
    return <Badge status={config.status}>{config.label}</Badge>;
  };

  const getTypeBadge = (type: string) => {
    const typeMap: Record<string, string> = {
      sync: '同步',
      ETL: '处理',
      report: '报表',
      cleanup: '清理',
      backup: '备份',
    };
    return <Badge status="info">{typeMap[type] || type}</Badge>;
  };

  const getLogLevelIcon = (level: string) => {
    switch (level) {
      case 'success':
        return <CheckCircle size={14} className="text-green-600" />;
      case 'error':
        return <XCircle size={14} className="text-red-600" />;
      case 'warning':
        return <AlertTriangle size={14} className="text-yellow-600" />;
      default:
        return <Clock size={14} className="text-gray-400" />;
    }
  };

  const columns = [
    {
      key: 'taskName',
      title: '任务名称',
      width: 200,
      render: (value: string, row: ScheduleTask) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-xs text-gray-500">{row.description}</div>
        </div>
      ),
    },
    {
      key: 'taskType',
      title: '类型',
      width: 80,
      render: (value: string) => getTypeBadge(value),
    },
    {
      key: 'cronExpression',
      title: '调度规则',
      width: 150,
      render: (value: string) => (
        <span className="text-sm text-gray-600">
          {parseCronDescription(value)}
        </span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (value: string) => (
        <div className="flex items-center gap-2">
          {getStatusIcon(value)}
          {getStatusBadge(value)}
        </div>
      ),
    },
    {
      key: 'lastRunTime',
      title: '最后运行',
      width: 160,
      render: (value: string) => (
        <span className="text-sm text-gray-500">{value || '-'}</span>
      ),
    },
    {
      key: 'nextRunTime',
      title: '下次运行',
      width: 160,
      render: (value: string) => (
        <span className="text-sm text-gray-500">{value || '-'}</span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 280,
      render: (_: unknown, row: ScheduleTask) => (
        <div className="flex items-center gap-2">
          <Button
            variant="text"
            size="sm"
            onClick={() => handleExecuteTask(row)}
            disabled={runningTaskId === row.id}
          >
            {runningTaskId === row.id ? (
              <Loader size={16} className="animate-spin" />
            ) : (
              <Play size={16} />
            )}
            {runningTaskId === row.id ? '执行中' : '执行'}
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={() => handleToggleStatus(row)}
          >
            {row.status === 'running' ? <Pause size={16} /> : <Play size={16} />}
            {row.status === 'running' ? '停止' : '启动'}
          </Button>
          <Button variant="text" size="sm" onClick={() => handleViewLogs(row.id)}>
            <Terminal size={16} />
          </Button>
          <Button variant="text" size="sm" onClick={() => handleViewExecutions(row.id)}>
            <FileText size={16} />
          </Button>
          <Button variant="text" size="sm" onClick={() => handleEdit(row)}>
            <Edit2 size={16} />
          </Button>
          <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(row.id)}>
            <Trash2 size={16} className="text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">调度任务管理</h1>
          <p className="text-sm text-gray-500 mt-1">管理数据同步和ETL任务</p>
        </div>
        <Button onClick={handleAdd}>
          <Plus size={18} className="mr-1" />
          新建任务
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
              <div className="text-sm text-blue-700">任务总数</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-green-200 flex items-center justify-center">
              <Play size={24} className="text-green-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-900">{stats.running}</div>
              <div className="text-sm text-green-700">运行中</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-gray-50 to-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-gray-200 flex items-center justify-center">
              <Pause size={24} className="text-gray-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats.stopped}</div>
              <div className="text-sm text-gray-700">已停止</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-red-200 flex items-center justify-center">
              <XCircle size={24} className="text-red-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-900">{stats.failed}</div>
              <div className="text-sm text-red-700">执行失败</div>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="搜索任务..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-64"
              />
            </div>
            <Select
              value={filterStatus}
              onChange={(val) => setFilterStatus(val as string)}
              options={[
                { value: '', label: '全部状态' },
                { value: 'running', label: '运行中' },
                { value: 'stopped', label: '已停止' },
                { value: 'failed', label: '失败' },
              ]}
            />
          </div>
        </div>

        <Table columns={columns} data={filteredTasks} />

        {filteredTasks.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Clock size={48} className="mx-auto mb-3" />
            <p>暂无调度任务</p>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? '编辑任务' : '新建任务'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              任务名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.taskName}
              onChange={(e) => setFormData({ ...formData, taskName: e.target.value })}
              placeholder="请输入任务名称"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">任务类型</label>
              <Select
                value={formData.taskType}
                onChange={(val) => setFormData({ ...formData, taskType: val as string })}
                options={taskTypes}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">调度规则</label>
              <Select
                value={formData.cron}
                onChange={(val) => setFormData({ ...formData, cron: val as string })}
                options={cronOptions}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="请输入任务描述"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              rows={3}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSubmit}>{editingTask ? '保存' : '创建'}</Button>
        </div>
      </Modal>

      <Modal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        title="任务日志"
      >
        <div className="bg-gray-900 rounded-lg p-4 max-h-96 overflow-y-auto font-mono text-sm">
          {loadingLogs ? (
            <div className="flex items-center justify-center py-8">
              <Loader size={32} className="animate-spin text-white" />
              <span className="ml-3 text-gray-300">正在加载日志...</span>
            </div>
          ) : (
            <div className="space-y-1">
              {taskLogs.map((log, idx) => (
                <div key={idx} className="flex items-start gap-2 text-gray-300">
                  <span className="text-gray-500 flex-shrink-0">{log.timestamp}</span>
                  <span className="flex-shrink-0">{getLogLevelIcon(log.level)}</span>
                  <span className={
                    log.level === 'error' ? 'text-red-400' :
                    log.level === 'warning' ? 'text-yellow-400' :
                    log.level === 'success' ? 'text-green-400' : 'text-gray-400'
                  }>
                    {log.message}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={executionModalOpen}
        onClose={() => setExecutionModalOpen(false)}
        title="执行记录"
      >
        <div>
          {loadingExecutions ? (
            <div className="flex items-center justify-center py-12">
              <Loader size={32} className="animate-spin text-emerald-600" />
              <span className="ml-3 text-gray-600">正在加载执行记录...</span>
            </div>
          ) : (
            <Table
              columns={[
                {
                  key: 'startTime',
                  title: '开始时间',
                  width: 180,
                  render: (value: string) => <span className="text-sm">{value}</span>,
                },
                {
                  key: 'endTime',
                  title: '结束时间',
                  width: 180,
                  render: (value: string) => <span className="text-sm">{value || '-'}</span>,
                },
                {
                  key: 'duration',
                  title: '耗时',
                  width: 100,
                  render: (value: number) => <span className="text-sm">{value ? `${(value / 1000).toFixed(1)}秒` : '-'}</span>,
                },
                {
                  key: 'status',
                  title: '状态',
                  width: 100,
                  render: (value: string) => (
                    value === 'success' ? (
                      <Badge status="success">成功</Badge>
                    ) : value === 'failed' ? (
                      <Badge status="error">失败</Badge>
                    ) : (
                      <Badge status="warning">运行中</Badge>
                    )
                  ),
                },
                {
                  key: 'recordsProcessed',
                  title: '处理记录',
                  width: 120,
                  render: (value: number) => <span className="text-sm">{value?.toLocaleString() || '-'}</span>,
                },
                {
                  key: 'errorMessage',
                  title: '错误信息',
                  width: 200,
                  render: (value: string) => <span className="text-sm text-red-600">{value || '-'}</span>,
                },
              ]}
              data={taskExecutions}
            />
          )}
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="确认删除"
      >
        <p className="text-gray-600">确定要删除该任务吗？此操作无法撤销。</p>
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
