import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Table } from '@/components/common/Table';
import { TableColumn } from '@/types';
import {
  approvalApi,
  ApprovalDTO,
} from '@/services/systemApi';
import {
  ApprovalRecord,
  ApprovalHistory,
  ApprovalStatus,
  ApprovalType,
  ApprovalLevel,
  ApprovalAction,
  ApprovalStep,
  BatchApprovalResult,
} from '@/services/approvalService';
import { useApprovalStore } from '@/stores/approvalStore';
import {
  Search,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  History,
  Filter,
  User,
  Calendar,
  AlertTriangle,
  RefreshCw,
  Eye,
  Layers,
  CheckSquare,
  Square,
  ListChecks,
} from 'lucide-react';
import toast from 'react-hot-toast';

const statusConfig: Record<ApprovalStatus, { label: string; color: string; icon: React.ReactNode }> = {
  pending: { label: '待审批', color: 'bg-yellow-100 text-yellow-800', icon: <Clock size={14} /> },
  approved: { label: '已通过', color: 'bg-green-100 text-green-800', icon: <CheckCircle size={14} /> },
  rejected: { label: '已拒绝', color: 'bg-red-100 text-red-800', icon: <XCircle size={14} /> },
  cancelled: { label: '已撤回', color: 'bg-gray-100 text-gray-800', icon: <XCircle size={14} /> },
};

const typeConfig: Record<ApprovalType, { label: string; color: string }> = {
  metric: { label: '指标', color: 'bg-blue-100 text-blue-700' },
  dimension: { label: '维度', color: 'bg-purple-100 text-purple-700' },
  model: { label: '模型', color: 'bg-indigo-100 text-indigo-700' },
  datasource: { label: '数据源', color: 'bg-orange-100 text-orange-700' },
  permission: { label: '权限', color: 'bg-pink-100 text-pink-700' },
};

const actionConfig: Record<string, string> = {
  create: '创建',
  update: '更新',
  delete: '删除',
  grant: '授权',
  revoke: '撤销',
};

const levelConfig: Record<ApprovalLevel, { label: string; color: string }> = {
  level1: { label: '一级审批', color: 'bg-blue-100 text-blue-700' },
  level2: { label: '二级审批', color: 'bg-purple-100 text-purple-700' },
  level3: { label: '三级审批', color: 'bg-orange-100 text-orange-700' },
  final: { label: '最终审批', color: 'bg-red-100 text-red-700' },
};

function mapApprovalDTOToRecord(dto: ApprovalDTO): ApprovalRecord {
  const typeVal = (['metric', 'dimension', 'model', 'datasource', 'permission'].includes(dto.type)
    ? dto.type : 'metric') as ApprovalType;
  const statusVal = (['pending', 'approved', 'rejected', 'cancelled'].includes(dto.status)
    ? dto.status : 'pending') as ApprovalStatus;
  const stepStatus = statusVal === 'pending' ? 'pending' : statusVal;
  const steps: ApprovalStep[] = [
    {
      level: 'level1',
      levelName: '一级审批',
      approver: {
        id: String(dto.approverId || ''),
        name: dto.approverName || '',
        department: '',
      },
      status: stepStatus,
      comment: dto.approveComment || undefined,
      actionTime: dto.approvedAt || undefined,
      order: 1,
    },
  ];
  return {
    id: String(dto.id),
    title: dto.title,
    type: typeVal,
    action: 'update' as ApprovalAction,
    status: statusVal,
    currentLevel: 'level1',
    totalLevels: 1,
    applicant: {
      id: String(dto.applicantId),
      name: dto.applicantName,
      department: '',
      email: '',
    },
    targetObject: {
      code: dto.metricCode || '',
      name: dto.metricName || '',
      description: dto.content || undefined,
    },
    changes: [],
    reason: dto.reason || '',
    steps,
    createdAt: dto.createdAt,
    updatedAt: dto.approvedAt || dto.createdAt,
  };
}

export const ApprovalPage: React.FC = () => {
  const {
    approvalList,
    selectedApproval,
    approvalHistory,
    filters,
    pagination,
    loading,
    detailLoading,
    historyLoading,
    operationLoading,
    setApprovalList,
    setSelectedApproval,
    setApprovalHistory,
    setFilters,
    setPagination,
    setLoading,
    setDetailLoading,
    setHistoryLoading,
    setOperationLoading,
    setError,
    updateApprovalStatus,
    clearAll,
  } = useApprovalStore();

  const [showFilters, setShowFilters] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [currentAction, setCurrentAction] = useState<'approve' | 'reject'>('approve');
  const [actionComment, setActionComment] = useState('');

  const [selectedApprovalIds, setSelectedApprovalIds] = useState<string[]>([]);
  const [batchActionModalOpen, setBatchActionModalOpen] = useState(false);
  const [batchAction, setBatchAction] = useState<'approve' | 'reject'>('approve');
  const [batchComment, setBatchComment] = useState('');
  const [batchProcessing, setBatchProcessing] = useState(false);
  const [batchResult, setBatchResult] = useState<BatchApprovalResult | null>(null);
  const [batchResultModalOpen, setBatchResultModalOpen] = useState(false);

  useEffect(() => {
    fetchApprovalList();
  }, [filters, pagination.page, pagination.pageSize]);

  const fetchApprovalList = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await approvalApi.listPending(pagination.page, pagination.pageSize);

      setApprovalList(response.records.map(mapApprovalDTOToRecord), response.total);
      setSelectedApprovalIds([]);
    } catch (err: unknown) {
      setError('获取审批列表失败，请重试');
      toast.error('获取审批列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (approval: ApprovalRecord) => {
    setSelectedApproval(approval);
    setDetailLoading(true);
    setDetailModalOpen(true);

    try {
      const detail = await approvalApi.getById(Number(approval.id));
      if (detail) {
        setSelectedApproval(mapApprovalDTOToRecord(detail));
      }
    } catch (err: unknown) {
      toast.error('获取审批详情失败');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleViewHistory = async (approval: ApprovalRecord) => {
    setSelectedApproval(approval);
    setHistoryLoading(true);
    setHistoryModalOpen(true);

    try {
      const history: ApprovalHistory[] = [
        {
          id: `hist_${approval.id}_0`,
          approvalId: approval.id,
          action: 'submitted',
          actor: {
            id: approval.applicant.id,
            name: approval.applicant.name,
            role: '申请人',
          },
          timestamp: approval.createdAt,
        },
      ];
      approval.steps.forEach((step, index) => {
        if (step.status !== 'pending') {
          history.push({
            id: `hist_${approval.id}_${index + 1}`,
            approvalId: approval.id,
            action: step.status === 'approved' ? 'approved' : 'rejected',
            actor: {
              id: step.approver.id,
              name: step.approver.name,
              role: step.levelName,
            },
            comment: step.comment,
            timestamp: step.actionTime || '',
            level: step.level,
          });
        }
      });
      setApprovalHistory(history.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()));
    } catch (err: unknown) {
      toast.error('获取审批历史失败');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleActionClick = (action: 'approve' | 'reject') => {
    setCurrentAction(action);
    setActionComment('');
    setActionModalOpen(true);
  };

  const handleActionSubmit = async () => {
    if (!selectedApproval) return;

    if (currentAction === 'reject' && !actionComment.trim()) {
      toast.error('请填写拒绝原因');
      return;
    }

    setOperationLoading(true);

    try {
      await approvalApi.approve(Number(selectedApproval.id), {
        approved: currentAction === 'approve',
        comment: actionComment || undefined,
      });

      const newStatus: ApprovalStatus = currentAction === 'approve' ? 'approved' : 'rejected';
      updateApprovalStatus(selectedApproval.id, newStatus);
      toast.success(currentAction === 'approve' ? '审批已通过' : '审批已拒绝');
      setActionModalOpen(false);
      setDetailModalOpen(false);
    } catch (err: unknown) {
      toast.error('操作失败，请重试');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleSelectAll = () => {
    const pendingApprovals = approvalList.filter(a => a.status === 'pending');
    const pendingIds = pendingApprovals.map(a => a.id);
    
    if (selectedApprovalIds.length === pendingIds.length && pendingIds.length > 0) {
      setSelectedApprovalIds([]);
    } else {
      setSelectedApprovalIds(pendingIds);
    }
  };

  const handleSelectOne = (approvalId: string) => {
    setSelectedApprovalIds(prev => {
      if (prev.includes(approvalId)) {
        return prev.filter(id => id !== approvalId);
      }
      return [...prev, approvalId];
    });
  };

  const handleBatchActionClick = (action: 'approve' | 'reject') => {
    if (selectedApprovalIds.length === 0) {
      toast.error('请先选择要审批的记录');
      return;
    }
    setBatchAction(action);
    setBatchComment('');
    setBatchActionModalOpen(true);
  };

  const handleBatchActionSubmit = async () => {
    if (batchAction === 'reject' && !batchComment.trim()) {
      toast.error('请填写拒绝原因');
      return;
    }

    setBatchProcessing(true);

    try {
      const isApprove = batchAction === 'approve';
      let successCount = 0;
      let failedCount = 0;
      const failedItems: { approvalId: string; reason: string }[] = [];

      for (const id of selectedApprovalIds) {
        try {
          await approvalApi.approve(Number(id), {
            approved: isApprove,
            comment: batchComment || undefined,
          });
          successCount++;
          updateApprovalStatus(id, isApprove ? 'approved' : 'rejected');
        } catch (err: unknown) {
          failedCount++;
          failedItems.push({ approvalId: id, reason: '操作失败' });
        }
      }

      const result: BatchApprovalResult = {
        success: failedCount === 0,
        totalCount: selectedApprovalIds.length,
        successCount,
        failedCount,
        failedItems,
      };

      setBatchResult(result);
      setBatchActionModalOpen(false);
      setBatchResultModalOpen(true);

      if (result.success) {
        toast.success(`批量${isApprove ? '通过' : '拒绝'}成功，共 ${successCount} 条`);
      } else {
        toast.error(`批量${isApprove ? '通过' : '拒绝'}完成，成功 ${successCount} 条，失败 ${failedCount} 条`);
      }
    } catch (err: unknown) {
      toast.error('批量操作失败，请重试');
    } finally {
      setBatchProcessing(false);
      setSelectedApprovalIds([]);
    }
  };

  const handlePageChange = (newPage: number) => {
    setPagination({ page: newPage });
  };

  const handleFilterChange = (key: keyof typeof filters, value: unknown) => {
    setFilters({ [key]: value });
    setPagination({ page: 1 });
  };

  const clearFilters = () => {
    setFilters({ status: [], type: [], keyword: '', currentLevel: undefined });
    setPagination({ page: 1 });
  };

  const pendingCount = approvalList.filter(a => a.status === 'pending').length;
  const allSelected = pendingCount > 0 && selectedApprovalIds.length === pendingCount;
  const someSelected = selectedApprovalIds.length > 0 && selectedApprovalIds.length < pendingCount;

  const columns: TableColumn<ApprovalRecord>[] = [
    {
      title: (
        <button
          onClick={handleSelectAll}
          className="flex items-center gap-1 hover:text-primary"
        >
          {allSelected ? (
            <CheckSquare size={18} className="text-primary" />
          ) : someSelected ? (
            <div className="relative">
              <Square size={18} className="text-primary" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-2 h-2 bg-primary rounded-sm" />
              </div>
            </div>
          ) : (
            <Square size={18} />
          )}
        </button>
      ),
      key: 'selection',
      width: 50,
      render: (_: unknown, record: ApprovalRecord) => {
        if (record.status !== 'pending') {
          return <Square size={18} className="text-gray-300" />;
        }
        return (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSelectOne(record.id);
            }}
            className="hover:text-primary"
          >
            {selectedApprovalIds.includes(record.id) ? (
              <CheckSquare size={18} className="text-primary" />
            ) : (
              <Square size={18} />
            )}
          </button>
        );
      },
    },
    {
      title: '申请标题',
      key: 'title',
      render: (text: unknown, record: ApprovalRecord) => (
        <div className="flex items-center gap-2">
          <span className={`p-1 rounded ${typeConfig[record.type].color}`}>
            <FileText size={14} />
          </span>
          <div>
            <div className="font-medium text-gray-900">{String(text)}</div>
            <div className="text-xs text-gray-500">{record.id}</div>
          </div>
        </div>
      ),
    },
    {
      title: '类型',
      key: 'type',
      render: (type: unknown, record: ApprovalRecord) => (
        <span className={`px-2 py-1 rounded text-xs ${typeConfig[record.type].color}`}>
          {typeConfig[record.type].label}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (action: unknown, record: ApprovalRecord) => (
        <span className="text-sm text-gray-700">{actionConfig[record.action] || record.action}</span>
      ),
    },
    {
      title: '状态',
      key: 'status',
      render: (status: unknown, record: ApprovalRecord) => (
        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${statusConfig[record.status].color}`}>
          {statusConfig[record.status].icon}
          {statusConfig[record.status].label}
        </span>
      ),
    },
    {
      title: '当前层级',
      key: 'currentLevel',
      render: (level: unknown, record: ApprovalRecord) => (
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 rounded text-xs ${levelConfig[record.currentLevel].color}`}>
            {levelConfig[record.currentLevel].label}
          </span>
          <span className="text-xs text-gray-500">
            ({record.steps.filter(s => s.status === 'approved').length}/{record.totalLevels})
          </span>
        </div>
      ),
    },
    {
      title: '申请人',
      key: 'applicant',
      render: (applicant: unknown, record: ApprovalRecord) => (
        <div>
          <div className="font-medium text-gray-900">{record.applicant.name}</div>
          <div className="text-xs text-gray-500">{record.applicant.department}</div>
        </div>
      ),
    },
    {
      title: '申请时间',
      key: 'createdAt',
      render: (date: unknown, record: ApprovalRecord) => (
        <div className="text-sm text-gray-600">
          {new Date(record.createdAt).toLocaleString('zh-CN')}
        </div>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: unknown, record: ApprovalRecord) => (
        <div className="flex items-center gap-2">
          <Button
            variant="text"
            size="sm"
            onClick={() => handleViewDetail(record)}
          >
            <Eye size={14} />
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={() => handleViewHistory(record)}
          >
            <History size={14} />
          </Button>
          {record.status === 'pending' && (
            <>
              <Button
                variant="text"
                size="sm"
                onClick={() => {
                  setSelectedApproval(record);
                  handleActionClick('approve');
                }}
                className="text-green-600 hover:text-green-700"
              >
                <CheckCircle size={14} />
              </Button>
              <Button
                variant="text"
                size="sm"
                onClick={() => {
                  setSelectedApproval(record);
                  handleActionClick('reject');
                }}
                className="text-red-600 hover:text-red-700"
              >
                <XCircle size={14} />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const renderApprovalSteps = (approval: ApprovalRecord) => {
    return (
      <div className="space-y-4">
        {approval.steps.map((step, index) => (
          <div key={step.level} className="flex items-start gap-4">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                step.status === 'approved' ? 'bg-green-500 text-white' :
                step.status === 'rejected' ? 'bg-red-500 text-white' :
                'bg-gray-200 text-gray-500'
              }`}>
                {step.status === 'approved' ? (
                  <CheckCircle size={16} />
                ) : step.status === 'rejected' ? (
                  <XCircle size={16} />
                ) : (
                  <span className="text-sm font-medium">{index + 1}</span>
                )}
              </div>
              {index < approval.steps.length - 1 && (
                <div className={`w-0.5 h-12 ${step.status === 'approved' ? 'bg-green-300' : 'bg-gray-200'}`} />
              )}
            </div>
            <div className="flex-1 pb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className={`px-2 py-0.5 rounded text-xs ${levelConfig[step.level].color}`}>
                  {step.levelName}
                </span>
                <span className={`px-2 py-0.5 rounded text-xs ${statusConfig[step.status].color}`}>
                  {statusConfig[step.status].label}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <User size={14} className="text-gray-400" />
                <span className="text-gray-900">{step.approver.name}</span>
                <span className="text-gray-500">({step.approver.department})</span>
              </div>
              {step.comment && (
                <div className="mt-2 p-2 bg-gray-50 rounded text-sm text-gray-700">
                  {step.comment}
                </div>
              )}
              {step.actionTime && (
                <div className="mt-1 text-xs text-gray-500 flex items-center gap-1">
                  <Calendar size={12} />
                  {new Date(step.actionTime).toLocaleString('zh-CN')}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 mb-1">
              <FileText className="inline-block mr-2 text-primary" size={28} />
              审批流程管理
            </h1>
            <p className="text-gray-500 text-sm">管理和审批各类数据变更申请</p>
          </div>
          {approvalList.length > 0 && (
            <Button variant="secondary" size="sm" onClick={clearAll}>
              <RefreshCw size={14} className="mr-1" />
              重置
            </Button>
          )}
        </div>

        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              搜索
            </label>
            <div className="relative">
              <Input
                placeholder="搜索申请标题、申请人、对象编码或名称..."
                value={filters.keyword}
                onChange={(e) => handleFilterChange('keyword', e.target.value)}
                className="w-full pl-10"
              />
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>
          </div>

          <Button variant="secondary" onClick={() => setShowFilters(!showFilters)}>
            <Filter size={14} className="mr-1" />
            筛选
            {(filters.status.length > 0 || filters.type.length > 0) && (
              <Badge status="info" size="sm" className="ml-2">
                {filters.status.length + filters.type.length}
              </Badge>
            )}
          </Button>

          <Button onClick={fetchApprovalList} disabled={loading}>
            <Search size={14} className="mr-1" />
            查询
          </Button>
        </div>

        {showFilters && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">审批状态</label>
                <div className="flex flex-wrap gap-2">
                  {(['pending', 'approved', 'rejected', 'cancelled'] as ApprovalStatus[]).map((status) => (
                    <button
                      key={status}
                      onClick={() => {
                        const newStatuses = filters.status.includes(status)
                          ? filters.status.filter(s => s !== status)
                          : [...filters.status, status];
                        handleFilterChange('status', newStatuses);
                      }}
                      className={`px-3 py-1 text-sm rounded-full border transition-colors ${
                        filters.status.includes(status)
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-primary'
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        {statusConfig[status].icon}
                        {statusConfig[status].label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">申请类型</label>
                <div className="flex flex-wrap gap-2">
                  {(['metric', 'dimension', 'model', 'datasource', 'permission'] as ApprovalType[]).map((type) => (
                    <button
                      key={type}
                      onClick={() => {
                        const newTypes = filters.type.includes(type)
                          ? filters.type.filter(t => t !== type)
                          : [...filters.type, type];
                        handleFilterChange('type', newTypes);
                      }}
                      className={`px-3 py-1 text-sm rounded-full border transition-colors ${
                        filters.type.includes(type)
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-primary'
                      }`}
                    >
                      {typeConfig[type].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {(filters.status.length > 0 || filters.type.length > 0 || filters.keyword) && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                <Button variant="text" size="sm" onClick={clearFilters}>
                  清除所有筛选
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Clock size={20} className="text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">待审批</p>
              <p className="text-2xl font-bold text-gray-900">
                {approvalList.filter(a => a.status === 'pending').length}
              </p>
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
                {approvalList.filter(a => a.status === 'approved').length}
              </p>
            </div>
          </div>
        </Card>

        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-100 rounded-lg">
              <XCircle size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">已拒绝</p>
              <p className="text-2xl font-bold text-gray-900">
                {approvalList.filter(a => a.status === 'rejected').length}
              </p>
            </div>
          </div>
        </Card>

        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <FileText size={20} className="text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">总申请数</p>
              <p className="text-2xl font-bold text-gray-900">{pagination.total}</p>
            </div>
          </div>
        </Card>
      </div>

      {selectedApprovalIds.length > 0 && (
        <Card className="!p-4 bg-primary/5 border-primary">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ListChecks size={20} className="text-primary" />
              <span className="font-medium text-gray-900">
                已选择 {selectedApprovalIds.length} 条待审批记录
              </span>
            </div>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedApprovalIds([])}
              >
                取消选择
              </Button>
              <Button
                size="sm"
                onClick={() => handleBatchActionClick('approve')}
              >
                <CheckCircle size={14} className="mr-1" />
                批量通过
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => handleBatchActionClick('reject')}
              >
                <XCircle size={14} className="mr-1" />
                批量拒绝
              </Button>
            </div>
          </div>
        </Card>
      )}

      <Card title="审批列表">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <RefreshCw size={32} className="animate-spin text-gray-400" />
          </div>
        ) : (
          <>
            <Table<ApprovalRecord>
              columns={columns}
              data={approvalList}
            />
            {approvalList.length > 0 && (
              <div className="mt-4 flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  共 {pagination.total} 条记录，第 {pagination.page} / {Math.ceil(pagination.total / pagination.pageSize)} 页
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => handlePageChange(pagination.page - 1)}
                  >
                    上一页
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page >= Math.ceil(pagination.total / pagination.pageSize)}
                    onClick={() => handlePageChange(pagination.page + 1)}
                  >
                    下一页
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="审批详情"
        size="lg"
      >
        {detailLoading ? (
          <div className="flex items-center justify-center h-64">
            <RefreshCw size={32} className="animate-spin text-gray-400" />
          </div>
        ) : selectedApproval ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={`p-2 rounded-lg ${typeConfig[selectedApproval.type].color}`}>
                  <FileText size={20} />
                </span>
                <div>
                  <h3 className="font-semibold text-gray-900">{selectedApproval.title}</h3>
                  <p className="text-sm text-gray-500">{selectedApproval.id}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded text-sm ${statusConfig[selectedApproval.status].color}`}>
                  {statusConfig[selectedApproval.status].icon}
                  {statusConfig[selectedApproval.status].label}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">申请类型</label>
                <span className={`px-3 py-1 rounded text-sm ${typeConfig[selectedApproval.type].color}`}>
                  {typeConfig[selectedApproval.type].label}
                </span>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">操作类型</label>
                <span className="text-gray-900">{actionConfig[selectedApproval.action]}</span>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">申请人</label>
                <div>
                  <span className="text-gray-900">{selectedApproval.applicant.name}</span>
                  <span className="ml-2 text-sm text-gray-500">({selectedApproval.applicant.department})</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">申请时间</label>
                <span className="text-gray-900">{new Date(selectedApproval.createdAt).toLocaleString('zh-CN')}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">目标对象</label>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="font-medium text-gray-900">{selectedApproval.targetObject.name}</div>
                <div className="text-sm text-gray-500">{selectedApproval.targetObject.code}</div>
                {selectedApproval.targetObject.description && (
                  <div className="mt-2 text-sm text-gray-700">{selectedApproval.targetObject.description}</div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">申请理由</label>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-gray-700">{selectedApproval.reason}</p>
              </div>
            </div>

            {selectedApproval.changes.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-2">变更内容</label>
                <div className="space-y-2">
                  {selectedApproval.changes.map((change, index) => (
                    <div key={index} className="p-3 bg-gray-50 rounded-lg">
                      <div className="text-sm font-medium text-gray-700 mb-1">{change.field}</div>
                      {change.oldValue !== undefined && (
                        <div className="text-xs text-red-600 line-through">
                          旧值: {String(change.oldValue)}
                        </div>
                      )}
                      {change.newValue !== undefined && (
                        <div className="text-xs text-green-600">
                          新值: {String(change.newValue)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-500 mb-2">
                <Layers size={14} className="inline mr-1" />
                审批流程
              </label>
              {renderApprovalSteps(selectedApproval)}
            </div>

            {selectedApproval.status === 'pending' && (
              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <Button
                  onClick={() => handleActionClick('approve')}
                  className="flex-1"
                >
                  <CheckCircle size={16} className="mr-1" />
                  通过
                </Button>
                <Button
                  variant="danger"
                  onClick={() => handleActionClick('reject')}
                  className="flex-1"
                >
                  <XCircle size={16} className="mr-1" />
                  拒绝
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">暂无数据</div>
        )}
      </Modal>

      <Modal
        open={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title="审批历史"
        size="md"
      >
        {historyLoading ? (
          <div className="flex items-center justify-center h-64">
            <RefreshCw size={32} className="animate-spin text-gray-400" />
          </div>
        ) : (
          <div className="space-y-4">
            {approvalHistory.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <History size={32} className="mx-auto mb-2" />
                <p>暂无审批历史</p>
              </div>
            ) : (
              approvalHistory.map((item, index) => (
                <div key={item.id} className="flex items-start gap-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    item.action === 'approved' ? 'bg-green-100 text-green-600' :
                    item.action === 'rejected' ? 'bg-red-100 text-red-600' :
                    item.action === 'submitted' ? 'bg-blue-100 text-blue-600' :
                    item.action === 'cancelled' ? 'bg-gray-100 text-gray-600' :
                    'bg-yellow-100 text-yellow-600'
                  }`}>
                    {item.action === 'approved' ? <CheckCircle size={16} /> :
                     item.action === 'rejected' ? <XCircle size={16} /> :
                     item.action === 'submitted' ? <FileText size={16} /> :
                     item.action === 'cancelled' ? <XCircle size={16} /> :
                     <AlertTriangle size={16} />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900">{item.actor.name}</span>
                      <span className="text-sm text-gray-500">{item.actor.role}</span>
                      <span className={`px-2 py-0.5 rounded text-xs ${
                        item.action === 'approved' ? 'bg-green-100 text-green-700' :
                        item.action === 'rejected' ? 'bg-red-100 text-red-700' :
                        item.action === 'submitted' ? 'bg-blue-100 text-blue-700' :
                        item.action === 'cancelled' ? 'bg-gray-100 text-gray-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {item.action === 'approved' ? '审批通过' :
                         item.action === 'rejected' ? '审批拒绝' :
                         item.action === 'submitted' ? '提交申请' :
                         item.action === 'cancelled' ? '撤回申请' :
                         '升级审批'}
                      </span>
                    </div>
                    {item.comment && (
                      <div className="p-2 bg-gray-50 rounded text-sm text-gray-700 mb-1">
                        {item.comment}
                      </div>
                    )}
                    <div className="text-xs text-gray-500">
                      {new Date(item.timestamp).toLocaleString('zh-CN')}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={actionModalOpen}
        onClose={() => setActionModalOpen(false)}
        title={currentAction === 'approve' ? '审批通过' : '审批拒绝'}
        size="md"
      >
        <div className="space-y-4">
          {selectedApproval && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="font-medium text-gray-900">{selectedApproval.title}</div>
              <div className="text-sm text-gray-500 mt-1">
                申请人: {selectedApproval.applicant.name} | 
                {selectedApproval.applicant.department}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {currentAction === 'approve' ? '审批意见' : '拒绝原因'} <span className="text-red-500">*</span>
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
              disabled={operationLoading}
              className="flex-1"
              variant={currentAction === 'approve' ? 'primary' : 'danger'}
            >
              {operationLoading ? (
                <RefreshCw size={16} className="animate-spin mr-1" />
              ) : currentAction === 'approve' ? (
                <CheckCircle size={16} className="mr-1" />
              ) : (
                <XCircle size={16} className="mr-1" />
              )}
              {currentAction === 'approve' ? '确认通过' : '确认拒绝'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => setActionModalOpen(false)}
              disabled={operationLoading}
              className="flex-1"
            >
              取消
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={batchActionModalOpen}
        onClose={() => setBatchActionModalOpen(false)}
        title={batchAction === 'approve' ? '批量审批通过' : '批量审批拒绝'}
        size="md"
      >
        <div className="space-y-4">
          <div className="p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center gap-2 text-blue-700">
              <ListChecks size={20} />
              <span className="font-medium">已选择 {selectedApprovalIds.length} 条审批记录</span>
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto space-y-2">
            {approvalList
              .filter(a => selectedApprovalIds.includes(a.id))
              .map(approval => (
                <div key={approval.id} className="p-3 bg-gray-50 rounded-lg flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-900">{approval.title}</div>
                    <div className="text-sm text-gray-500">
                      {approval.applicant.name} | {typeConfig[approval.type].label}
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs ${typeConfig[approval.type].color}`}>
                    {actionConfig[approval.action]}
                  </span>
                </div>
              ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {batchAction === 'approve' ? '批量审批意见' : '批量拒绝原因'} <span className="text-red-500">*</span>
            </label>
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              rows={4}
              placeholder={batchAction === 'approve' ? '请输入批量审批意见（可选）' : '请输入批量拒绝原因'}
              value={batchComment}
              onChange={(e) => setBatchComment(e.target.value)}
            />
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handleBatchActionSubmit}
              disabled={batchProcessing}
              className="flex-1"
              variant={batchAction === 'approve' ? 'primary' : 'danger'}
            >
              {batchProcessing ? (
                <RefreshCw size={16} className="animate-spin mr-1" />
              ) : batchAction === 'approve' ? (
                <CheckCircle size={16} className="mr-1" />
              ) : (
                <XCircle size={16} className="mr-1" />
              )}
              确认批量{batchAction === 'approve' ? '通过' : '拒绝'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => setBatchActionModalOpen(false)}
              disabled={batchProcessing}
              className="flex-1"
            >
              取消
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={batchResultModalOpen}
        onClose={() => setBatchResultModalOpen(false)}
        title="批量审批结果"
        size="md"
        footer={
          <div className="flex justify-end">
            <Button onClick={() => setBatchResultModalOpen(false)}>
              确定
            </Button>
          </div>
        }
      >
        {batchResult && (
          <div className="space-y-4">
            <div className={`p-4 rounded-lg ${batchResult.success ? 'bg-green-50' : 'bg-yellow-50'}`}>
              <div className="flex items-center gap-2 mb-3">
                {batchResult.success ? (
                  <CheckCircle size={24} className="text-green-600" />
                ) : (
                  <AlertTriangle size={24} className="text-yellow-600" />
                )}
                <span className={`font-medium ${batchResult.success ? 'text-green-700' : 'text-yellow-700'}`}>
                  {batchResult.success ? '批量审批成功' : '批量审批部分成功'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 bg-white rounded">
                  <div className="text-2xl font-bold text-gray-900">{batchResult.totalCount}</div>
                  <div className="text-sm text-gray-500">总计</div>
                </div>
                <div className="p-3 bg-white rounded">
                  <div className="text-2xl font-bold text-green-600">{batchResult.successCount}</div>
                  <div className="text-sm text-gray-500">成功</div>
                </div>
                <div className="p-3 bg-white rounded">
                  <div className="text-2xl font-bold text-red-600">{batchResult.failedCount}</div>
                  <div className="text-sm text-gray-500">失败</div>
                </div>
              </div>
            </div>

            {batchResult.failedItems.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">失败详情</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {batchResult.failedItems.map((item, index) => (
                    <div key={index} className="p-3 bg-red-50 rounded-lg flex items-start gap-2">
                      <XCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">{item.approvalId}</div>
                        <div className="text-sm text-red-600">{item.reason}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
