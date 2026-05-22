import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { dolphinSchedulerApi, DSProjectDTO, DSProcessDefinitionDTO } from '@/services/dolphinSchedulerApi';
import {
  Plus,
  Search,
  Play,
  RefreshCw,
  Loader2,
  FolderKanban,
  Workflow,
  CheckCircle2,
  XCircle,
  ArrowRightLeft,
  Activity,
} from 'lucide-react';
import toast from 'react-hot-toast';

type TabKey = 'projects' | 'workflows';

export const DolphinScheduler: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('projects');
  const [available, setAvailable] = useState<boolean | null>(null);
  const [projects, setProjects] = useState<DSProjectDTO[]>([]);
  const [workflows, setWorkflows] = useState<DSProcessDefinitionDTO[]>([]);
  const [selectedProject, setSelectedProject] = useState<DSProjectDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [triggerModalOpen, setTriggerModalOpen] = useState(false);
  const [triggerCode, setTriggerCode] = useState<number | null>(null);
  const [syncingTaskId, setSyncingTaskId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [projectForm, setProjectForm] = useState({ name: '', description: '' });

  const checkAvailability = async () => {
    try {
      const result = await dolphinSchedulerApi.isAvailable();
      setAvailable(result.available);
    } catch {
      setAvailable(false);
    }
  };

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const result = await dolphinSchedulerApi.listProjects();
      setProjects(result);
    } catch {
      toast.error('获取项目列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkflows = async (projectCode: number) => {
    setLoading(true);
    try {
      const result = await dolphinSchedulerApi.listProcessDefinitions(projectCode);
      setWorkflows(result);
    } catch {
      toast.error('获取工作流列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAvailability();
    fetchProjects();
  }, []);

  const handleCreateProject = async () => {
    if (!projectForm.name) {
      toast.error('请填写项目名称');
      return;
    }
    setSubmitting(true);
    try {
      await dolphinSchedulerApi.createProject({
        name: projectForm.name,
        description: projectForm.description || undefined,
      });
      toast.success('项目创建成功');
      setProjectModalOpen(false);
      setProjectForm({ name: '', description: '' });
      fetchProjects();
    } catch {
      toast.error('项目创建失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectProject = (project: DSProjectDTO) => {
    setSelectedProject(project);
    setActiveTab('workflows');
    fetchWorkflows(project.code);
  };

  const handleTriggerProcess = async () => {
    if (triggerCode === null) return;
    setSubmitting(true);
    try {
      await dolphinSchedulerApi.triggerProcess(triggerCode);
      toast.success('工作流已触发');
      setTriggerModalOpen(false);
    } catch {
      toast.error('触发工作流失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSyncTask = async (taskId: number) => {
    setSyncingTaskId(taskId);
    try {
      await dolphinSchedulerApi.syncTask(taskId);
      toast.success('任务同步成功');
    } catch {
      toast.error('任务同步失败');
    } finally {
      setSyncingTaskId(null);
    }
  };

  const projectColumns = [
    {
      key: 'name',
      title: '项目名称',
      width: 200,
      render: (value: string, row: DSProjectDTO) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-xs text-gray-500">{row.description || '-'}</div>
        </div>
      ),
    },
    {
      key: 'code',
      title: '项目编码',
      width: 120,
      render: (value: number) => <span className="text-sm text-gray-600">{value}</span>,
    },
    {
      key: 'createTime',
      title: '创建时间',
      width: 180,
      render: (value: string) => <span className="text-sm text-gray-500">{value || '-'}</span>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 120,
      render: (_: unknown, row: DSProjectDTO) => (
        <Button variant="text" size="sm" onClick={() => handleSelectProject(row)}>
          <Workflow size={16} className="mr-1" />
          工作流
        </Button>
      ),
    },
  ];

  const workflowColumns = [
    {
      key: 'name',
      title: '工作流名称',
      width: 200,
      render: (value: string, row: DSProcessDefinitionDTO) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-xs text-gray-500">{row.description || '-'}</div>
        </div>
      ),
    },
    {
      key: 'version',
      title: '版本',
      width: 80,
      render: (value: number) => <Badge status="info">v{value}</Badge>,
    },
    {
      key: 'createTime',
      title: '创建时间',
      width: 180,
      render: (value: string) => <span className="text-sm text-gray-500">{value || '-'}</span>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 200,
      render: (_: unknown, row: DSProcessDefinitionDTO) => (
        <div className="flex items-center gap-2">
          <Button
            variant="text"
            size="sm"
            onClick={() => {
              setTriggerCode(row.code);
              setTriggerModalOpen(true);
            }}
          >
            <Play size={16} className="mr-1" />
            触发
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={() => handleSyncTask(row.code)}
            disabled={syncingTaskId === row.code}
          >
            {syncingTaskId === row.code ? (
              <Loader2 size={16} className="animate-spin mr-1" />
            ) : (
              <ArrowRightLeft size={16} className="mr-1" />
            )}
            同步
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">DolphinScheduler 集成</h1>
          <p className="text-sm text-gray-500 mt-1">管理 DolphinScheduler 项目和工作流</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 bg-white">
            <Activity size={16} className={available ? 'text-green-500' : 'text-red-500'} />
            <span className={`text-sm font-medium ${available ? 'text-green-600' : 'text-red-600'}`}>
              {available === null ? '检测中...' : available ? 'DS 已连接' : 'DS 未连接'}
            </span>
          </div>
          <Button variant="secondary" size="sm" onClick={checkAvailability}>
            <RefreshCw size={14} className="mr-1" />
            检测
          </Button>
        </div>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('projects')}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'projects' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <FolderKanban size={14} className="inline mr-1" />
                项目管理
              </button>
              <button
                onClick={() => setActiveTab('workflows')}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'workflows' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Workflow size={14} className="inline mr-1" />
                工作流管理
              </button>
            </div>
            {selectedProject && activeTab === 'workflows' && (
              <span className="text-sm text-gray-500">
                当前项目: <span className="font-medium text-gray-700">{selectedProject.name}</span>
              </span>
            )}
          </div>
          {activeTab === 'projects' && (
            <Button size="sm" onClick={() => setProjectModalOpen(true)}>
              <Plus size={16} className="mr-1" />
              新建项目
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={32} className="animate-spin text-gray-400" />
          </div>
        ) : activeTab === 'projects' ? (
          <Table columns={projectColumns} data={projects} />
        ) : (
          <Table columns={workflowColumns} data={workflows} />
        )}

        {!loading && ((activeTab === 'projects' && projects.length === 0) || (activeTab === 'workflows' && workflows.length === 0)) && (
          <div className="text-center py-12 text-gray-400">
            {activeTab === 'projects' ? <FolderKanban size={48} className="mx-auto mb-3" /> : <Workflow size={48} className="mx-auto mb-3" />}
            <p>{activeTab === 'projects' ? '暂无项目' : selectedProject ? '暂无工作流' : '请先选择一个项目'}</p>
          </div>
        )}
      </Card>

      <Modal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title="新建项目"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              项目名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={projectForm.name}
              onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
              placeholder="请输入项目名称"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              value={projectForm.description}
              onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
              placeholder="请输入项目描述"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              rows={3}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setProjectModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleCreateProject} loading={submitting}>
            创建
          </Button>
        </div>
      </Modal>

      <Modal
        open={triggerModalOpen}
        onClose={() => setTriggerModalOpen(false)}
        title="触发工作流"
      >
        <p className="text-gray-600">确定要触发该工作流执行吗？</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setTriggerModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleTriggerProcess} loading={submitting}>
            <Play size={16} className="mr-1" />
            确认触发
          </Button>
        </div>
      </Modal>
    </div>
  );
};
