import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { dashboardApi, DashboardDTO } from '@/services/dashboardApi';
import {
  Plus,
  Edit2,
  Trash2,
  LayoutDashboard,
  Search,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const DashboardManage: React.FC = () => {
  const [dashboards, setDashboards] = useState<DashboardDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDashboard, setEditingDashboard] = useState<DashboardDTO | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [layoutModalOpen, setLayoutModalOpen] = useState(false);
  const [layoutTarget, setLayoutTarget] = useState<DashboardDTO | null>(null);
  const [layoutData, setLayoutData] = useState('');
  const [cardsData, setCardsData] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });

  const fetchDashboards = async () => {
    setLoading(true);
    try {
      const result = await dashboardApi.list();
      setDashboards(result);
    } catch {
      toast.error('获取看板列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboards();
  }, []);

  const filteredDashboards = dashboards.filter((d) =>
    !searchKeyword || (d.name || '').toLowerCase().includes(searchKeyword.toLowerCase())
  );

  const handleAdd = () => {
    setEditingDashboard(null);
    setFormData({ name: '', description: '' });
    setModalOpen(true);
  };

  const handleEdit = (dashboard: DashboardDTO) => {
    setEditingDashboard(dashboard);
    setFormData({ name: dashboard.name, description: dashboard.description || '' });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      toast.error('请填写看板名称');
      return;
    }
    setSubmitting(true);
    try {
      if (editingDashboard) {
        await dashboardApi.updateLayout(editingDashboard.id, {
          layout: editingDashboard.layout || '{}',
        });
        toast.success('看板更新成功');
      } else {
        await dashboardApi.create({
          name: formData.name,
          description: formData.description || undefined,
        });
        toast.success('看板创建成功');
      }
      setModalOpen(false);
      fetchDashboards();
    } catch {
      toast.error(editingDashboard ? '看板更新失败' : '看板创建失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmId !== null) {
      try {
        await dashboardApi.delete(deleteConfirmId);
        toast.success('看板删除成功');
        setDeleteConfirmId(null);
        fetchDashboards();
      } catch {
        toast.error('删除失败');
      }
    }
  };

  const handleEditLayout = (dashboard: DashboardDTO) => {
    setLayoutTarget(dashboard);
    setLayoutData(dashboard.layout || '{}');
    setCardsData(dashboard.cards || '[]');
    setLayoutModalOpen(true);
  };

  const handleSaveLayout = async () => {
    if (!layoutTarget) return;
    setSubmitting(true);
    try {
      await dashboardApi.updateLayout(layoutTarget.id, { layout: layoutData });
      await dashboardApi.updateCards(layoutTarget.id, { cards: cardsData });
      toast.success('布局保存成功');
      setLayoutModalOpen(false);
      fetchDashboards();
    } catch {
      toast.error('布局保存失败');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      title: '看板名称',
      width: 200,
      render: (value: string, row: DashboardDTO) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-xs text-gray-500">{row.description || '-'}</div>
        </div>
      ),
    },
    {
      key: 'createdAt',
      title: '创建时间',
      width: 180,
      render: (value: string) => (
        <span className="text-sm text-gray-500">{value || '-'}</span>
      ),
    },
    {
      key: 'updatedAt',
      title: '更新时间',
      width: 180,
      render: (value: string) => (
        <span className="text-sm text-gray-500">{value || '-'}</span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 240,
      render: (_: unknown, row: DashboardDTO) => (
        <div className="flex items-center gap-2">
          <Button variant="text" size="sm" onClick={() => handleEditLayout(row)}>
            <LayoutDashboard size={16} />
            布局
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
          <h1 className="text-2xl font-bold text-gray-900">看板管理</h1>
          <p className="text-sm text-gray-500 mt-1">管理仪表盘看板的创建、布局和删除</p>
        </div>
        <Button onClick={handleAdd}>
          <Plus size={18} className="mr-1" />
          新建看板
        </Button>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="搜索看板..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-64"
            />
          </div>
          <Button variant="secondary" size="sm" onClick={fetchDashboards}>
            <RefreshCw size={14} className="mr-1" />
            刷新
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={32} className="animate-spin text-gray-400" />
          </div>
        ) : (
          <Table columns={columns} data={filteredDashboards} />
        )}

        {!loading && filteredDashboards.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <LayoutDashboard size={48} className="mx-auto mb-3" />
            <p>暂无看板数据</p>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDashboard ? '编辑看板' : '新建看板'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              看板名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="请输入看板名称"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="请输入看板描述"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              rows={3}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSubmit} loading={submitting}>
            {editingDashboard ? '保存' : '创建'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={layoutModalOpen}
        onClose={() => setLayoutModalOpen(false)}
        title={`编辑布局 - ${layoutTarget?.name || ''}`}
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">布局配置 (JSON)</label>
            <textarea
              value={layoutData}
              onChange={(e) => setLayoutData(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-sm"
              rows={8}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">卡片配置 (JSON)</label>
            <textarea
              value={cardsData}
              onChange={(e) => setCardsData(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-sm"
              rows={8}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setLayoutModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSaveLayout} loading={submitting}>
            保存布局
          </Button>
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="确认删除"
      >
        <p className="text-gray-600">确定要删除该看板吗？此操作无法撤销。</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>
            取消
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            删除
          </Button>
        </div>
      </Modal>
    </div>
  );
};
