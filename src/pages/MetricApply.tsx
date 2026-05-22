import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { metricApplyApi, MetricApplyDTO } from '@/services/metricApplyApi';
import {
  Plus,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  RefreshCw,
  Loader2,
  Send,
} from 'lucide-react';
import toast from 'react-hot-toast';

const statusConfig: Record<string, { label: string; status: 'success' | 'warning' | 'error' | 'default' }> = {
  pending: { label: '待审批', status: 'warning' },
  approved: { label: '已通过', status: 'success' },
  rejected: { label: '已拒绝', status: 'error' },
  cancelled: { label: '已撤回', status: 'default' },
};

const applyTypeConfig: Record<string, string> = {
  create: '新建指标',
  update: '修改指标',
  delete: '删除指标',
  publish: '发布指标',
  deprecate: '废弃指标',
};

type TabKey = 'my' | 'pending';

export const MetricApply: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('my');
  const [myApplies, setMyApplies] = useState<MetricApplyDTO[]>([]);
  const [pendingApplies, setPendingApplies] = useState<MetricApplyDTO[]>([]);
  const [myTotal, setMyTotal] = useState(0);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [myPage, setMyPage] = useState(1);
  const [pendingPage, setPendingPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [currentAction, setCurrentAction] = useState<'approve' | 'reject'>('approve');
  const [selectedApply, setSelectedApply] = useState<MetricApplyDTO | null>(null);
  const [actionComment, setActionComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');

  const [formData, setFormData] = useState({
    metricCode: '',
    metricName: '',
    applyType: 'create',
    reason: '',
  });

  const fetchMyApplies = async () => {
    setLoading(true);
    try {
      const result = await metricApplyApi.listMyApplies(myPage, 20);
      setMyApplies(result.records);
      setMyTotal(result.total);
    } catch {
      toast.error('获取我的申请列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingApplies = async () => {
    setLoading(true);
    try {
      const result = await metricApplyApi.listPendingApplies(pendingPage, 20);
      setPendingApplies(result.records);
      setPendingTotal(result.total);
    } catch {
      toast.error('获取待审批列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'my') {
      fetchMyApplies();
    } else {
      fetchPendingApplies();
    }
  }, [activeTab, myPage, pendingPage]);

  const handleSubmitApply = async () => {
    if (!formData.reason) {
      toast.error('请填写申请原因');
      return;
    }
    setSubmitting(true);
    try {
      await metricApplyApi.submitApply({
        metricCode: formData.metricCode || undefined,
        metricName: formData.metricName || undefined,
        applyType: formData.applyType,
        reason: formData.reason,
      });
      toast.success('申请提交成功');
      setApplyModalOpen(false);
      setFormData({ metricCode: '', metricName: '', applyType: 'create', reason: '' });
      fetchMyApplies();
    } catch {
      toast.error('申请提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleActionClick = (apply: MetricApplyDTO, action: 'approve' | 'reject') => {
    setSelectedApply(apply);
    setCurrentAction(action);
    setActionComment('');
    setActionModalOpen(true);
  };

  const handleActionSubmit = async () => {
    if (!selectedApply) return;
    if (currentAction === 'reject' && !actionComment.trim()) {
      toast.error('请填写拒绝原因');
      return;
    }
    setSubmitting(true);
    try {
      if (currentAction === 'approve') {
        await metricApplyApi.approve(selectedApply.id, { comment: actionComment || undefined });
        toast.success('审批通过');
      } else {
        await metricApplyApi.reject(selectedApply.id, { comment: actionComment || undefined });
        toast.success('已拒绝');
      }
      setActionModalOpen(false);
      fetchPendingApplies();
    } catch {
      toast.error('操作失败');
    } finally {
      setSubmitting(false);
    }
  };

  const currentData = activeTab === 'my' ? myApplies : pendingApplies;
  const filteredData = currentData.filter(
    (d) =>
      !searchKeyword ||
      (d.metricName || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (d.metricCode || '').toLowerCase().includes(searchKeyword.toLowerCase())
  );

  const columns = [
    {
      key: 'metricName',
      title: '指标名称',
      width: 180,
      render: (value: string, row: MetricApplyDTO) => (
        <div>
          <div className="font-medium text-gray-900">{value || '-'}</div>
          <div className="text-xs text-gray-500">{row.metricCode || '-'}</div>
        </div>
      ),
    },
    {
      key: 'applyType',
      title: '申请类型',
      width: 120,
      render: (value: string) => (
        <Badge status="info">{applyTypeConfig[value] || value}</Badge>
      ),
    },
    {
      key: 'reason',
      title: '申请原因',
      width: 200,
      render: (value: string) => (
        <span className="text-sm text-gray-600 truncate block max-w-[200px]">{value || '-'}</span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (value: string) => {
        const config = statusConfig[value] || { label: value, status: 'default' as const };
        return <Badge status={config.status}>{config.label}</Badge>;
      },
    },
    {
      key: 'applicantName',
      title: '申请人',
      width: 100,
      render: (value: string) => <span className="text-sm text-gray-700">{value || '-'}</span>,
    },
    {
      key: 'createdAt',
      title: '申请时间',
      width: 160,
      render: (value: string) => <span className="text-sm text-gray-500">{value || '-'}</span>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 160,
      render: (_: unknown, row: MetricApplyDTO) => {
        if (activeTab === 'pending' && row.status === 'pending') {
          return (
            <div className="flex items-center gap-2">
              <Button
                variant="text"
                size="sm"
                onClick={() => handleActionClick(row, 'approve')}
                className="text-green-600 hover:text-green-700"
              >
                <CheckCircle size={16} />
              </Button>
              <Button
                variant="text"
                size="sm"
                onClick={() => handleActionClick(row, 'reject')}
                className="text-red-600 hover:text-red-700"
              >
                <XCircle size={16} />
              </Button>
            </div>
          );
        }
        return <span className="text-xs text-gray-400">-</span>;
      },
    },
  ];

  const pendingCount = pendingApplies.filter((a) => a.status === 'pending').length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">指标申请</h1>
          <p className="text-sm text-gray-500 mt-1">提交指标申请、查看审批进度</p>
        </div>
        <Button onClick={() => setApplyModalOpen(true)}>
          <Plus size={18} className="mr-1" />
          提交申请
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <FileText size={20} className="text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">我的申请</p>
              <p className="text-2xl font-bold text-gray-900">{myTotal}</p>
            </div>
          </div>
        </Card>
        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Clock size={20} className="text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">待审批</p>
              <p className="text-2xl font-bold text-gray-900">{pendingCount}</p>
            </div>
          </div>
        </Card>
        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle size={20} className="text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">已通过</p>
              <p className="text-2xl font-bold text-gray-900">
                {myApplies.filter((a) => a.status === 'approved').length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('my')}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'my' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                我的申请
              </button>
              <button
                onClick={() => setActiveTab('pending')}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'pending' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                待审批 {pendingCount > 0 && <span className="ml-1 text-xs text-red-500">({pendingCount})</span>}
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="搜索指标名称或编码..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-56"
              />
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={activeTab === 'my' ? fetchMyApplies : fetchPendingApplies}>
            <RefreshCw size={14} className="mr-1" />
            刷新
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={32} className="animate-spin text-gray-400" />
          </div>
        ) : (
          <Table columns={columns} data={filteredData} />
        )}

        {!loading && filteredData.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <FileText size={48} className="mx-auto mb-3" />
            <p>暂无申请数据</p>
          </div>
        )}
      </Card>

      <Modal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title="提交指标申请"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="指标编码"
              value={formData.metricCode}
              onChange={(e) => setFormData({ ...formData, metricCode: e.target.value })}
              placeholder="请输入指标编码"
            />
            <Input
              label="指标名称"
              value={formData.metricName}
              onChange={(e) => setFormData({ ...formData, metricName: e.target.value })}
              placeholder="请输入指标名称"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">申请类型</label>
            <select
              value={formData.applyType}
              onChange={(e) => setFormData({ ...formData, applyType: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="create">新建指标</option>
              <option value="update">修改指标</option>
              <option value="delete">删除指标</option>
              <option value="publish">发布指标</option>
              <option value="deprecate">废弃指标</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              申请原因 <span className="text-red-500">*</span>
            </label>
            <textarea
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              placeholder="请输入申请原因"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              rows={4}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setApplyModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSubmitApply} loading={submitting}>
            <Send size={16} className="mr-1" />
            提交申请
          </Button>
        </div>
      </Modal>

      <Modal
        open={actionModalOpen}
        onClose={() => setActionModalOpen(false)}
        title={currentAction === 'approve' ? '审批通过' : '审批拒绝'}
      >
        <div className="space-y-4">
          {selectedApply && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="font-medium text-gray-900">{selectedApply.metricName || selectedApply.metricCode}</div>
              <div className="text-sm text-gray-500 mt-1">
                申请人: {selectedApply.applicantName} | 类型: {applyTypeConfig[selectedApply.applyType] || selectedApply.applyType}
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {currentAction === 'approve' ? '审批意见' : '拒绝原因'}
              {currentAction === 'reject' && <span className="text-red-500"> *</span>}
            </label>
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              rows={4}
              placeholder={currentAction === 'approve' ? '请输入审批意见（可选）' : '请输入拒绝原因'}
              value={actionComment}
              onChange={(e) => setActionComment(e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <Button
              onClick={handleActionSubmit}
              loading={submitting}
              variant={currentAction === 'approve' ? 'primary' : 'danger'}
              className="flex-1"
            >
              {currentAction === 'approve' ? <CheckCircle size={16} className="mr-1" /> : <XCircle size={16} className="mr-1" />}
              {currentAction === 'approve' ? '确认通过' : '确认拒绝'}
            </Button>
            <Button variant="secondary" onClick={() => setActionModalOpen(false)} className="flex-1">
              取消
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
