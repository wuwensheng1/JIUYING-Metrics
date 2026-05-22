import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { 
  approvalService, 
  DepartmentApproval,
  MultiDepartmentApprovalRequest 
} from '@/services/approvalService';
import { lineageService, Department } from '@/services/lineageService';
import { notificationService } from '@/services/notificationService';
import { useAuthStore } from '@/stores/authStore';
import { organizationApi, OrganizationDTO } from '@/services/systemApi';
import {
  Building2,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Send,
  Loader,
  GitBranch,
  Info,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface MultiDepartmentApprovalModalProps {
  metricCode: string;
  metricName: string;
  metricId: number;
  metricType: 'atomic' | 'derived';
  action: 'create' | 'update' | 'delete';
  oldData?: Record<string, unknown>;
  newData: Record<string, unknown>;
  open: boolean;
  onClose: () => void;
  onSuccess: (approvalId: string) => void;
}

export const MultiDepartmentApprovalModal: React.FC<MultiDepartmentApprovalModalProps> = ({
  metricCode,
  metricName,
  metricId,
  metricType,
  action,
  oldData,
  newData,
  open,
  onClose,
  onSuccess,
}) => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [affectedDepartments, setAffectedDepartments] = useState<Department[]>([]);
  const [reason, setReason] = useState('');
  const [approvalType, setApprovalType] = useState<'normal' | 'urgent'>('normal');
  const [step, setStep] = useState<'analyze' | 'confirm'>('analyze');
  const [relatedMetrics, setRelatedMetrics] = useState<Array<{ code: string; name: string }>>([]);
  const [availableOrgs, setAvailableOrgs] = useState<OrganizationDTO[]>([]);
  const [orgSearch, setOrgSearch] = useState('');
  const [manualMode, setManualMode] = useState(false);

  useEffect(() => {
    if (open && step === 'analyze') {
      analyzeAffectedDepartments();
    }
  }, [open]);

  const analyzeAffectedDepartments = async () => {
    setAnalyzing(true);
    try {
      const result = await lineageService.getAffectedDepartments(metricCode);
      setAffectedDepartments(result.departments);
      setRelatedMetrics(result.relatedMetrics);
      
      if (result.departments.length > 0) {
        setStep('confirm');
      } else {
        try {
          const orgs = await organizationApi.list();
          setAvailableOrgs(orgs);
        } catch {
          setAvailableOrgs([]);
        }
        setManualMode(true);
        setStep('confirm');
        toast('未自动检测到受影响部门，请手动选择', { icon: 'ℹ️' });
      }
    } catch (error: unknown) {
      toast.error('分析受影响部门失败');
      console.error(error);
      try {
        const orgs = await organizationApi.list();
        setAvailableOrgs(orgs);
      } catch {
        setAvailableOrgs([]);
      }
      setManualMode(true);
      setStep('confirm');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async () => {
    if (!reason.trim()) {
      toast.error('请填写申请理由');
      return;
    }

    if (affectedDepartments.length === 0) {
      toast.error('请至少选择一个受影响部门');
      return;
    }

    setLoading(true);

    try {
      const departmentApprovals: DepartmentApproval[] = affectedDepartments.map(dept => ({
        departmentId: dept.id,
        departmentName: dept.name,
        departmentHead: {
          id: dept.headUserId,
          name: dept.headUserName,
        },
        status: 'pending' as const,
      }));

      const result = await approvalService.submitMultiDepartmentApproval({
        metricCode,
        metricName,
        metricId,
        metricType,
        action,
        oldData,
        newData,
        reason,
        approvalType,
        affectedDepartments: departmentApprovals,
      });

      if (result.success && result.approvalId) {
        const notificationRecipients = affectedDepartments.map(dept => ({
          userId: dept.headUserId,
          userName: dept.headUserName,
          department: dept.name,
        }));

        await notificationService.notifyMultiDepartmentApproval({
          approvalId: result.approvalId,
          metricCode,
          metricName,
          action: action === 'update' ? '修改' : action === 'create' ? '创建' : '删除',
          applicantName: user?.name || '未知用户',
          departments: notificationRecipients,
          pendingApprovers: affectedDepartments.map(d => d.headUserName),
        });

        toast.success(result.message);
        onSuccess(result.approvalId);
        handleClose();
      } else {
        toast.error(result.message);
      }
    } catch (error: unknown) {
      toast.error('提交审批失败');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setReason('');
    setApprovalType('normal');
    setAffectedDepartments([]);
    setStep('analyze');
    setAvailableOrgs([]);
    setOrgSearch('');
    setManualMode(false);
    onClose();
  };

  const toggleDepartment = (dept: Department) => {
    setAffectedDepartments(prev => {
      const exists = prev.find(d => d.id === dept.id);
      if (exists) {
        return prev.filter(d => d.id !== dept.id);
      }
      return [...prev, dept];
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge status="success">已通过</Badge>;
      case 'rejected':
        return <Badge status="error">已拒绝</Badge>;
      case 'pending':
        return <Badge status="warning">待审批</Badge>;
      default:
        return <Badge status="default">未知</Badge>;
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="多部门审批申请"
      size="lg"
    >
      <div className="space-y-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Info size={20} className="text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-900 mb-1">多部门审批说明</h4>
              <p className="text-sm text-blue-700">
                指标修改会影响下游依赖该指标的其他指标和报表。为了确保变更的安全性，
                需要通知并获得所有受影响部门的负责人审批通过后，变更才能生效。
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">指标编码</label>
            <div className="px-3 py-2 bg-gray-50 rounded-lg text-gray-900">
              {metricCode}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">指标名称</label>
            <div className="px-3 py-2 bg-gray-50 rounded-lg text-gray-900">
              {metricName}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">操作类型</label>
            <div className="px-3 py-2 bg-gray-50 rounded-lg text-gray-900">
              {action === 'update' ? '修改' : action === 'create' ? '创建' : '删除'}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">指标类型</label>
            <div className="px-3 py-2 bg-gray-50 rounded-lg text-gray-900">
              {metricType === 'atomic' ? '原始指标' : '衍生指标'}
            </div>
          </div>
        </div>

        {analyzing && (
          <div className="flex items-center justify-center py-8">
            <Loader size={24} className="animate-spin text-primary mr-2" />
            <span className="text-gray-600">正在分析受影响部门...</span>
          </div>
        )}

        {step === 'confirm' && !analyzing && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <GitBranch size={16} className="inline mr-1" />
                受影响的部门（需要各部门负责人审批）
              </label>

              {affectedDepartments.length > 0 && (
                <div className="space-y-3 mb-4">
                  {affectedDepartments.map(dept => (
                    <div
                      key={dept.id}
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        true
                          ? 'border-primary bg-primary/5'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Building2 size={20} className="text-primary" />
                          <div>
                            <div className="font-medium text-gray-900">{dept.name}</div>
                            <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                              <Users size={14} />
                              <span>负责人：{dept.headUserName}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge('pending')}
                          <button
                            onClick={() => toggleDepartment(dept)}
                            className="p-1 hover:bg-red-50 rounded text-red-400 hover:text-red-600"
                            title="移除"
                          >
                            <XCircle size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {manualMode && (
                <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center gap-2 mb-3">
                    <Search size={16} className="text-gray-400" />
                    <input
                      type="text"
                      placeholder="搜索组织..."
                      value={orgSearch}
                      onChange={(e) => setOrgSearch(e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-2">
                    {availableOrgs
                      .filter(org => !orgSearch || org.orgName.toLowerCase().includes(orgSearch.toLowerCase()) || org.orgCode.toLowerCase().includes(orgSearch.toLowerCase()))
                      .filter(org => !affectedDepartments.find(d => d.code === org.orgCode))
                      .map(org => (
                        <button
                          key={org.id}
                          onClick={() => {
                            const dept: Department = {
                              id: `dept_${org.id}`,
                              name: org.orgName,
                              code: org.orgCode,
                              headUserId: `owner_${org.id}`,
                              headUserName: org.orgName + '负责人',
                            };
                            setAffectedDepartments(prev => [...prev, dept]);
                          }}
                          className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-white hover:shadow-sm transition-all text-left"
                        >
                          <Building2 size={16} className="text-gray-400" />
                          <div>
                            <div className="text-sm font-medium text-gray-900">{org.orgName}</div>
                            <div className="text-xs text-gray-500">{org.orgCode}</div>
                          </div>
                          <span className="ml-auto text-xs text-primary">+ 添加</span>
                        </button>
                      ))}
                    {availableOrgs.filter(org => !orgSearch || org.orgName.toLowerCase().includes(orgSearch.toLowerCase())).length === 0 && (
                      <div className="text-center py-4 text-sm text-gray-400">无匹配组织</div>
                    )}
                  </div>
                </div>
              )}

              {affectedDepartments.length === 0 && !manualMode && (
                <div className="text-center py-8 text-gray-400">
                  <AlertTriangle size={32} className="mx-auto mb-2" />
                  <p>未检测到受影响部门</p>
                  <p className="text-sm mt-1">如果该指标有下游依赖，请手动添加受影响部门</p>
                </div>
              )}
            </div>

            {relatedMetrics.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  影响的下游指标
                </label>
                <div className="flex flex-wrap gap-2">
                  {relatedMetrics.map(metric => (
                    <span
                      key={metric.code}
                      className="px-3 py-1 bg-orange-50 text-orange-700 rounded-full text-sm"
                    >
                      {metric.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                申请类型
              </label>
              <div className="flex gap-3">
                <button
                  onClick={() => setApprovalType('normal')}
                  className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                    approvalType === 'normal'
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="font-medium text-gray-900">普通审批</div>
                  <div className="text-sm text-gray-500 mt-1">预计3-5个工作日完成</div>
                </button>
                <button
                  onClick={() => setApprovalType('urgent')}
                  className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                    approvalType === 'urgent'
                      ? 'border-orange-500 bg-orange-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="font-medium text-gray-900">紧急审批</div>
                  <div className="text-sm text-gray-500 mt-1">预计1-2个工作日完成</div>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                申请理由 <span className="text-red-500">*</span>
              </label>
              <textarea
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                rows={4}
                placeholder="请详细说明修改的原因和业务价值..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} className="text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-yellow-900 mb-1">注意事项</h4>
                  <ul className="text-sm text-yellow-700 space-y-1">
                    <li>• 提交后，所有受影响部门的负责人都会收到通知</li>
                    <li>• 所有部门审批通过后，变更才会生效</li>
                    <li>• 任何一个部门拒绝，变更申请将被终止</li>
                    <li>• 审批结果会通过消息中心通知您</li>
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}

        <div className="flex gap-3 pt-4 border-t border-gray-200">
          <Button
            variant="secondary"
            onClick={handleClose}
            disabled={loading}
            className="flex-1"
          >
            取消
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || analyzing || affectedDepartments.length === 0}
            className="flex-1"
          >
            {loading ? (
              <>
                <Loader size={16} className="animate-spin mr-1" />
                提交中...
              </>
            ) : (
              <>
                <Send size={16} className="mr-1" />
                提交审批
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

interface MultiDepartmentApprovalDetailModalProps {
  approvalId: string;
  open: boolean;
  onClose: () => void;
}

export const MultiDepartmentApprovalDetailModal: React.FC<MultiDepartmentApprovalDetailModalProps> = ({
  approvalId,
  open,
  onClose,
}) => {
  const [loading, setLoading] = useState(true);
  const [approvalData, setApprovalData] = useState<MultiDepartmentApprovalRequest | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [comment, setComment] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null);

  useEffect(() => {
    if (open && approvalId) {
      fetchApprovalDetail();
    }
  }, [open, approvalId]);

  const fetchApprovalDetail = async () => {
    setLoading(true);
    try {
      const data = await approvalService.getMultiDepartmentApprovalStatus(approvalId);
      setApprovalData(data);
    } catch (error: unknown) {
      toast.error('获取审批详情失败');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async () => {
    if (!approvalData || !actionType) return;

    if (actionType === 'reject' && !rejectReason.trim()) {
      toast.error('请填写拒绝原因');
      return;
    }

    setActionLoading(true);
    try {
      let result;
      if (actionType === 'approve') {
        result = await approvalService.approveByDepartment(approvalId, approvalData.affectedDepartments[0].departmentId, comment);
        if (result.success) {
          toast.success(result.message);
          if (result.allApproved) {
            toast.success('所有部门已审批完成，变更生效！');
          }
        }
      } else {
        result = await approvalService.rejectByDepartment(approvalId, approvalData.affectedDepartments[0].departmentId, rejectReason);
        if (result.success) {
          toast.success(result.message);
        }
      }

      if (result.success) {
        onClose();
      }
    } catch (error: unknown) {
      toast.error('操作失败');
      console.error(error);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <Modal open={open} onClose={onClose} title="多部门审批详情">
        <div className="flex items-center justify-center py-12">
          <Loader size={24} className="animate-spin text-primary mr-2" />
          <span className="text-gray-600">加载中...</span>
        </div>
      </Modal>
    );
  }

  if (!approvalData) {
    return (
      <Modal open={open} onClose={onClose} title="多部门审批详情">
        <div className="text-center py-12 text-gray-500">
          找不到审批记录
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={onClose} title="多部门审批详情" size="lg">
      <div className="space-y-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">{approvalData.metricName}</h3>
              <p className="text-sm text-gray-600 mt-1">编码：{approvalData.metricCode}</p>
            </div>
            <Badge status="warning">待多部门审批</Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">申请人：</span>
            <span className="text-gray-900">{approvalData.applicant.name}</span>
          </div>
          <div>
            <span className="text-gray-500">所属部门：</span>
            <span className="text-gray-900">{approvalData.applicant.department}</span>
          </div>
          <div>
            <span className="text-gray-500">申请类型：</span>
            <span className="text-gray-900">
              {approvalData.action === 'update' ? '修改' : approvalData.action === 'create' ? '创建' : '删除'}
            </span>
          </div>
          <div>
            <span className="text-gray-500">审批类型：</span>
            <span className={`${approvalData.approvalType === 'urgent' ? 'text-orange-600' : 'text-gray-900'}`}>
              {approvalData.approvalType === 'urgent' ? '紧急审批' : '普通审批'}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">申请理由</label>
          <div className="p-3 bg-gray-50 rounded-lg text-gray-700">
            {approvalData.reason}
          </div>
        </div>

        {approvalData.changes.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">变更内容</label>
            <div className="space-y-2">
              {approvalData.changes.map((change, index) => (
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
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Users size={16} className="inline mr-1" />
            部门审批进度
          </label>
          <div className="space-y-3">
            {approvalData.affectedDepartments.map((dept, index) => (
              <div key={dept.departmentId} className="flex items-start gap-4">
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    dept.status === 'approved' ? 'bg-green-500 text-white' :
                    dept.status === 'rejected' ? 'bg-red-500 text-white' :
                    'bg-gray-200 text-gray-500'
                  }`}>
                    {dept.status === 'approved' ? (
                      <CheckCircle size={20} />
                    ) : dept.status === 'rejected' ? (
                      <XCircle size={20} />
                    ) : (
                      <Clock size={20} />
                    )}
                  </div>
                  {index < approvalData.affectedDepartments.length - 1 && (
                    <div className={`w-0.5 h-8 ${
                      dept.status === 'approved' ? 'bg-green-300' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
                <div className="flex-1 pb-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Building2 size={16} className="text-gray-400" />
                    <span className="font-medium text-gray-900">{dept.departmentName}</span>
                    {getStatusBadge(dept.status)}
                  </div>
                  <div className="text-sm text-gray-600">
                    负责人：{dept.departmentHead.name}
                  </div>
                  {dept.comment && (
                    <div className="mt-2 p-2 bg-gray-50 rounded text-sm text-gray-700">
                      {dept.comment}
                    </div>
                  )}
                  {dept.actionTime && (
                    <div className="mt-1 text-xs text-gray-500">
                      审批时间：{new Date(dept.actionTime).toLocaleString('zh-CN')}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t border-gray-200">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={actionLoading}
            className="flex-1"
          >
            关闭
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setActionType('reject');
              setRejectReason('');
              setComment('');
            }}
            disabled={actionLoading}
            className="flex-1"
          >
            <XCircle size={16} className="mr-1" />
            拒绝
          </Button>
          <Button
            onClick={() => {
              setActionType('approve');
              setComment('');
            }}
            disabled={actionLoading}
            className="flex-1"
          >
            <CheckCircle size={16} className="mr-1" />
            通过
          </Button>
        </div>
      </div>
    </Modal>
  );
};

function getStatusBadge(status: string): React.ReactNode {
  switch (status) {
    case 'approved':
      return <Badge status="success">已通过</Badge>;
    case 'rejected':
      return <Badge status="error">已拒绝</Badge>;
    case 'pending':
      return <Badge status="warning">待审批</Badge>;
    default:
      return <Badge status="default">未知</Badge>;
  }
}
