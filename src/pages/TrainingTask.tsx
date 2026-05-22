import React, { useState, useEffect } from 'react';
import { Brain, Plus, Play, Pause, Trash2, Eye, Search, Clock, CheckCircle, AlertCircle, XCircle } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Badge } from '../components/common/Badge';
import { trainingApi, TrainingDTO } from '../services/trainingApi';
import { aiModelApi } from '../services/aiModelApi';
import { dynamicDataSourceApi } from '../services/dynamicDataSourceApi';
import toast from 'react-hot-toast';

interface TrainingTask {
  id: string;
  name: string;
  modelType: string;
  dataset: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'paused';
  progress: number;
  startTime?: string;
  endTime?: string;
  duration?: string;
  accuracy?: number;
  loss?: number;
  epochs: number;
  currentEpoch: number;
  creator: string;
  createTime: string;
}

const initialModelTypes: string[] = [];

export const TrainingTask: React.FC = () => {
  const [tasks, setTasks] = useState<TrainingTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TrainingTask | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [modelTypes, setModelTypes] = useState<string[]>(initialModelTypes);
  const [datasets, setDatasets] = useState<string[]>([]);

  const mapDtoToTask = (dto: TrainingDTO): TrainingTask => ({
    id: String(dto.id),
    name: dto.taskName,
    modelType: dto.modelType,
    dataset: dto.dataset,
    status: dto.status as TrainingTask['status'],
    progress: dto.progress,
    startTime: dto.startTime || undefined,
    endTime: dto.endTime || undefined,
    epochs: dto.epochs,
    currentEpoch: dto.currentEpoch,
    accuracy: dto.accuracy || undefined,
    loss: dto.loss || undefined,
    creator: dto.creator,
    createTime: dto.createdAt?.split('T')[0] || '',
  });

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const result = await trainingApi.listTasks();
      setTasks(result.records.map(mapDtoToTask));
    } catch (error: unknown) {
      toast.error('获取训练任务列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    aiModelApi.list(1, 100).then(res => {
      const types = [...new Set((res.records || []).map((m: { modelType: string }) => m.modelType).filter(Boolean))];
      setModelTypes(types.length > 0 ? types : initialModelTypes);
    }).catch(() => { toast.error('获取模型列表失败'); });
    dynamicDataSourceApi.list().then(sources => {
      setDatasets(sources.map(s => s.name || s.code));
    }).catch(() => {});
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    modelType: '',
    dataset: '',
    epochs: '100',
    learningRate: '0.001',
    batchSize: '32',
    description: '',
  });

  const filteredTasks = tasks.filter((task) => {
    const matchKeyword =
      !searchKeyword ||
      (task.name || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (task.id || '').toLowerCase().includes(searchKeyword.toLowerCase());
    const matchStatus = !filterStatus || task.status === filterStatus;
    return matchKeyword && matchStatus;
  });

  const getStatusBadge = (status: TrainingTask['status']) => {
    const statusMap: Record<TrainingTask['status'], { label: string; type: 'success' | 'warning' | 'error' | 'info' }> = {
      pending: { label: '等待中', type: 'info' },
      running: { label: '训练中', type: 'warning' },
      completed: { label: '已完成', type: 'success' },
      failed: { label: '失败', type: 'error' },
      paused: { label: '已暂停', type: 'info' },
    };
    const config = statusMap[status];
    return <Badge status={config.type}>{config.label}</Badge>;
  };

  const getStatusIcon = (status: TrainingTask['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle size={20} className="text-emerald-500" />;
      case 'failed':
        return <XCircle size={20} className="text-red-500" />;
      case 'running':
      case 'pending':
        return <Clock size={20} className="text-yellow-500" />;
      case 'paused':
        return <Pause size={20} className="text-gray-500" />;
      default:
        return null;
    }
  };

  const handleSubmit = async () => {
    try {
      await trainingApi.create({
        taskName: formData.name,
        modelType: formData.modelType,
        dataset: formData.dataset,
        epochs: parseInt(formData.epochs),
      });
      toast.success('训练任务创建成功');
      setModalOpen(false);
      setFormData({
        name: '',
        modelType: '',
        dataset: '',
        epochs: '100',
        learningRate: '0.001',
        batchSize: '32',
        description: '',
      });
      fetchTasks();
    } catch (error: unknown) {
      toast.error('创建训练任务失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await trainingApi.delete(Number(id));
      toast.success('删除成功');
      setDeleteConfirmId(null);
      fetchTasks();
    } catch (error: unknown) {
      toast.error('删除失败');
    }
  };

  const toggleTaskStatus = async (id: string, newStatus: TrainingTask['status']) => {
    try {
      if (newStatus === 'paused') {
        await trainingApi.pause(Number(id));
      } else if (newStatus === 'running') {
        await trainingApi.resume(Number(id));
      }
      toast.success('状态更新成功');
      fetchTasks();
    } catch (error: unknown) {
      toast.error('状态更新失败');
    }
  };

  const viewTaskDetails = (task: TrainingTask) => {
    setSelectedTask(task);
    setViewModalOpen(true);
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">训练任务管理</h1>
        <p className="text-sm text-gray-500 mt-1">管理AI模型训练任务和监控训练进度</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Brain size={20} className="text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">总任务数</p>
              <p className="text-2xl font-bold text-gray-900">{tasks.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center">
              <Clock size={20} className="text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">训练中</p>
              <p className="text-2xl font-bold text-gray-900">
                {tasks.filter((t) => t.status === 'running').length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
              <CheckCircle size={20} className="text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">已完成</p>
              <p className="text-2xl font-bold text-gray-900">
                {tasks.filter((t) => t.status === 'completed').length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
              <AlertCircle size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">失败</p>
              <p className="text-2xl font-bold text-gray-900">
                {tasks.filter((t) => t.status === 'failed').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="搜索任务名称或ID..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <Select
                value={filterStatus}
                onChange={(val) => setFilterStatus(val as string)}
                options={[
                  { value: '', label: '全部状态' },
                  { value: 'pending', label: '等待中' },
                  { value: 'running', label: '训练中' },
                  { value: 'completed', label: '已完成' },
                  { value: 'failed', label: '失败' },
                  { value: 'paused', label: '已暂停' },
                ]}
              />
            </div>
            <Button onClick={() => setModalOpen(true)}>
              <Plus size={18} className="mr-1" />
              新建任务
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">任务信息</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">模型类型</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">数据集</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">进度</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">创建时间</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredTasks.map((task) => (
                <tr key={task.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(task.status)}
                      <div>
                        <div className="font-medium text-gray-900">{task.name}</div>
                        <div className="text-sm text-gray-500 font-mono">{task.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">{task.modelType}</td>
                  <td className="px-4 py-4 text-sm text-gray-600">{task.dataset}</td>
                  <td className="px-4 py-4">{getStatusBadge(task.status)}</td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 max-w-32">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all ${
                              task.status === 'failed' ? 'bg-red-500' :
                              task.status === 'completed' ? 'bg-emerald-500' :
                              'bg-yellow-500'
                            }`}
                            style={{ width: `${task.progress}%` }}
                          />
                        </div>
                      </div>
                      <span className="text-sm text-gray-600 font-mono w-12">{task.progress}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-500">{task.createTime}</td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1">
                      <Button variant="text" size="sm" onClick={() => viewTaskDetails(task)}>
                        <Eye size={16} />
                      </Button>
                      {task.status === 'pending' && (
                        <Button variant="text" size="sm" onClick={() => toggleTaskStatus(task.id, 'running')}>
                          <Play size={16} />
                        </Button>
                      )}
                      {task.status === 'running' && (
                        <Button variant="text" size="sm" onClick={() => toggleTaskStatus(task.id, 'paused')}>
                          <Pause size={16} />
                        </Button>
                      )}
                      {task.status === 'paused' && (
                        <Button variant="text" size="sm" onClick={() => toggleTaskStatus(task.id, 'running')}>
                          <Play size={16} />
                        </Button>
                      )}
                      <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(task.id)}>
                        <Trash2 size={16} className="text-red-500" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredTasks.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <Brain size={48} className="mx-auto mb-3 text-gray-300" />
            <p>暂无训练任务</p>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="新建训练任务"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              任务名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="请输入任务名称"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                模型类型 <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.modelType}
                onChange={(val) => setFormData({ ...formData, modelType: val as string })}
                options={modelTypes.map((m) => ({ value: m, label: m }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                数据集 <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.dataset}
                onChange={(val) => setFormData({ ...formData, dataset: val as string })}
                options={datasets.map((d) => ({ value: d, label: d }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">训练轮数(Epochs)</label>
              <Input
                value={formData.epochs}
                onChange={(e) => setFormData({ ...formData, epochs: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">学习率</label>
              <Input
                value={formData.learningRate}
                onChange={(e) => setFormData({ ...formData, learningRate: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">批次大小</label>
              <Input
                value={formData.batchSize}
                onChange={(e) => setFormData({ ...formData, batchSize: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">任务描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              placeholder="请输入任务描述"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>取消</Button>
          <Button onClick={handleSubmit}>创建任务</Button>
        </div>
      </Modal>

      <Modal
        open={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        title="任务详情"
        size="lg"
      >
        {selectedTask && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-500">任务名称</label>
                <p className="font-medium text-gray-900">{selectedTask.name}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">任务ID</label>
                <p className="font-medium text-gray-900 font-mono">{selectedTask.id}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">模型类型</label>
                <p className="font-medium text-gray-900">{selectedTask.modelType}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">数据集</label>
                <p className="font-medium text-gray-900">{selectedTask.dataset}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">状态</label>
                <div className="mt-1">{getStatusBadge(selectedTask.status)}</div>
              </div>
              <div>
                <label className="text-sm text-gray-500">创建者</label>
                <p className="font-medium text-gray-900">{selectedTask.creator}</p>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">训练进度</h3>
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">进度</span>
                  <span className="font-medium">{selectedTask.progress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${
                      selectedTask.status === 'failed' ? 'bg-red-500' :
                      selectedTask.status === 'completed' ? 'bg-emerald-500' :
                      'bg-yellow-500'
                    }`}
                    style={{ width: `${selectedTask.progress}%` }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-500">当前轮数</label>
                  <p className="font-medium text-gray-900">{selectedTask.currentEpoch} / {selectedTask.epochs}</p>
                </div>
                {selectedTask.accuracy !== undefined && (
                  <div>
                    <label className="text-sm text-gray-500">准确率</label>
                    <p className="font-medium text-gray-900">{selectedTask.accuracy}%</p>
                  </div>
                )}
                {selectedTask.loss !== undefined && (
                  <div>
                    <label className="text-sm text-gray-500">Loss</label>
                    <p className="font-medium text-gray-900">{selectedTask.loss}</p>
                  </div>
                )}
              </div>
            </div>

            {selectedTask.startTime && (
              <div className="border-t border-gray-200 pt-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">时间信息</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-gray-500">开始时间</label>
                    <p className="font-medium text-gray-900">{selectedTask.startTime}</p>
                  </div>
                  {selectedTask.endTime && (
                    <div>
                      <label className="text-sm text-gray-500">结束时间</label>
                      <p className="font-medium text-gray-900">{selectedTask.endTime}</p>
                    </div>
                  )}
                  {selectedTask.duration && (
                    <div>
                      <label className="text-sm text-gray-500">训练时长</label>
                      <p className="font-medium text-gray-900">{selectedTask.duration}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        <div className="flex justify-end mt-6">
          <Button variant="secondary" onClick={() => setViewModalOpen(false)}>关闭</Button>
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="确认删除"
      >
        <p className="text-gray-600">确定要删除该训练任务吗？此操作无法撤销。</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>取消</Button>
          <Button onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)} className="bg-red-500 hover:bg-red-600">删除</Button>
        </div>
      </Modal>
    </div>
  );
};
