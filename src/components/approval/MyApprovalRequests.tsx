import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { approvalService } from '@/services/approvalService';
import { MetricApprovalRecord } from '@/stores/appStore';
import { useAppStore } from '@/stores/appStore';
import { Clock, Eye, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

export const MyApprovalRequests: React.FC = () => {
  const { metricApprovals, applyApprovedChanges } = useAppStore();
  const [selectedApproval, setSelectedApproval] = useState<MetricApprovalRecord | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  useEffect(() => {
    loadApprovals();
  }, []);

  const loadApprovals = async () => {
    const approvals = await approvalService.getMyPendingApprovals();
    if (approvals.length > 0 && metricApprovals.length === 0) {
      approvals.forEach((approval) => {
        useAppStore.getState().addMetricApproval(approval as unknown as MetricApprovalRecord);
      });
    }
  };

  const handleViewDetail = (approval: MetricApprovalRecord) => {
    setSelectedApproval(approval);
    setDetailModalOpen(true);
  };

  const handleApprove = async (approvalId: string) => {
    const result = await approvalService.approveMetric(approvalId);
    if (result.success) {
      toast.success('审批已通过');
      applyApprovedChanges(approvalId);
      setDetailModalOpen(false);
    } else {
      toast.error(result.message);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { status: 'warning' | 'info' | 'success' | 'default' | 'error'; label: string }> = {
      pending: { status: 'warning', label: '待审批' },
      approved: { status: 'success', label: '已通过' },
      rejected: { status: 'error', label: '已拒绝' },
      cancelled: { status: 'default', label: '已取消' },
    };
    return statusMap[status] || { status: 'default', label: status };
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (hours < 1) return '刚刚';
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return date.toLocaleDateString();
  };

  const myApprovals = metricApprovals.filter((a) => a.submittedBy === '当前用户' || a.submittedBy === '张三' || a.submittedBy === '李四');

  const pendingApprovals = myApprovals.filter((a) => a.status === 'pending');
  const recentApprovals = myApprovals.filter((a) => a.status !== 'pending').slice(0, 3);

  return (
    <div className="space-y-4">
      {pendingApprovals.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="text-orange-500" size={20} />
              <h3 className="font-semibold text-gray-900">待审批申请</h3>
              <Badge status="warning" size="sm">
                {pendingApprovals.length}
              </Badge>
            </div>
          </div>

          <div className="space-y-3">
            {pendingApprovals.map((approval) => (
              <div
                key={approval.id}
                className="flex items-center justify-between p-3 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-gray-900">{approval.metricName}</span>
                    <Badge status="warning" size="sm">
                      待审批
                    </Badge>
                    {approval.approvalType === 'urgent' && (
                      <Badge status="error" size="sm">
                        紧急
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <span>{approval.metricCode}</span>
                    <span>•</span>
                    <span>{approval.action === 'create' ? '创建' : approval.action === 'update' ? '修改' : '删除'}</span>
                    <span>•</span>
                    <span>{formatDate(approval.submittedAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="text" size="sm" onClick={() => handleViewDetail(approval)}>
                    <Eye size={16} className="text-blue-500" />
                  </Button>
                  <ArrowRight size={16} className="text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {recentApprovals.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900">最近的申请记录</h3>
            </div>
          </div>

          <div className="space-y-3">
            {recentApprovals.map((approval) => {
              const badge = getStatusBadge(approval.status);
              return (
                <div
                  key={approval.id}
                  className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900">{approval.metricName}</span>
                      <Badge status={badge.status} size="sm">
                        {badge.label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <span>{approval.metricCode}</span>
                      <span>•</span>
                      <span>{approval.action === 'create' ? '创建' : approval.action === 'update' ? '修改' : '删除'}</span>
                      <span>•</span>
                      <span>{formatDate(approval.submittedAt)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="text" size="sm" onClick={() => handleViewDetail(approval)}>
                      <Eye size={16} className="text-blue-500" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {pendingApprovals.length === 0 && recentApprovals.length === 0 && (
        <Card>
          <div className="text-center py-8">
            <Clock className="mx-auto text-gray-300 mb-3" size={48} />
            <p className="text-gray-500">暂无审批申请</p>
            <p className="text-sm text-gray-400 mt-1">点击编辑或新增指标即可发起审批申请</p>
          </div>
        </Card>
      )}

      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={
          <div className="flex items-center gap-2">
            <Eye className="text-blue-500" size={20} />
            <span>审批申请详情</span>
          </div>
        }
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDetailModalOpen(false)}>
              关闭
            </Button>
            {selectedApproval?.status === 'pending' && (
              <Button onClick={() => handleApprove(selectedApproval.id)}>审批通过</Button>
            )}
          </div>
        }
      >
        {selectedApproval && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Badge {...getStatusBadge(selectedApproval.status)} size="sm">
                  {getStatusBadge(selectedApproval.status).label}
                </Badge>
                <span className="text-sm text-blue-700">申请ID: {selectedApproval.id}</span>
              </div>
              <p className="text-sm text-blue-600">
                {selectedApproval.status === 'pending' && '该申请正在等待审批，请耐心等待。'}
                {selectedApproval.status === 'approved' && '该申请已通过审批。'}
                {selectedApproval.status === 'rejected' && '该申请已被拒绝。'}
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-700 mb-3">申请信息</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500">指标编码：</span>
                  <span className="font-medium">{selectedApproval.metricCode}</span>
                </div>
                <div>
                  <span className="text-gray-500">指标名称：</span>
                  <span className="font-medium">{selectedApproval.metricName}</span>
                </div>
                <div>
                  <span className="text-gray-500">指标类型：</span>
                  <Badge status={selectedApproval.metricType === 'atomic' ? 'info' : 'warning'} size="sm">
                    {selectedApproval.metricType === 'atomic' ? '原始指标' : '衍生指标'}
                  </Badge>
                </div>
                <div>
                  <span className="text-gray-500">操作类型：</span>
                  <Badge
                    status={
                      selectedApproval.action === 'create' ? 'success' : selectedApproval.action === 'update' ? 'warning' : 'error'
                    }
                    size="sm"
                  >
                    {selectedApproval.action === 'create' ? '创建' : selectedApproval.action === 'update' ? '修改' : '删除'}
                  </Badge>
                </div>
                <div>
                  <span className="text-gray-500">审批类型：</span>
                  <Badge status={selectedApproval.approvalType === 'urgent' ? 'error' : 'info'} size="sm">
                    {selectedApproval.approvalType === 'urgent' ? '紧急' : '普通'}
                  </Badge>
                </div>
                <div>
                  <span className="text-gray-500">提交人：</span>
                  <span className="font-medium">{selectedApproval.submittedBy}</span>
                </div>
                <div>
                  <span className="text-gray-500">提交时间：</span>
                  <span className="font-medium">{new Date(selectedApproval.submittedAt).toLocaleString()}</span>
                </div>
                {selectedApproval.approvedAt && (
                  <div>
                    <span className="text-gray-500">审批时间：</span>
                    <span className="font-medium">{new Date(selectedApproval.approvedAt).toLocaleString()}</span>
                  </div>
                )}
                {selectedApproval.rejectedAt && (
                  <div>
                    <span className="text-gray-500">拒绝时间：</span>
                    <span className="font-medium">{new Date(selectedApproval.rejectedAt).toLocaleString()}</span>
                  </div>
                )}
              </div>
            </div>

            {selectedApproval.reason && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-700 mb-2">修改原因</h4>
                <p className="text-sm text-gray-600">{selectedApproval.reason}</p>
              </div>
            )}

            {selectedApproval.rejectionReason && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-medium text-red-700 mb-2">拒绝原因</h4>
                <p className="text-sm text-red-600">{selectedApproval.rejectionReason}</p>
              </div>
            )}

            {selectedApproval.changes && selectedApproval.changes.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-700 mb-3">修改内容</h4>
                <div className="space-y-3">
                  {selectedApproval.changes.map((change: { field: string; oldValue?: unknown; newValue?: unknown }, index: number) => (
                    <div key={index}>
                      <div className="text-sm font-medium text-gray-600 mb-1">{change.field}</div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-red-50 border border-red-200 rounded px-3 py-2 text-sm text-red-700">
                          {change.oldValue != null ? String(change.oldValue) : '-'}
                        </div>
                        <span className="text-gray-400">→</span>
                        <div className="flex-1 bg-green-50 border border-green-200 rounded px-3 py-2 text-sm text-green-700">
                          {change.newValue != null ? String(change.newValue) : '-'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedApproval.status === 'pending' && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-700">
                  💡 提示：点击"审批通过"按钮可以审批通过，数据将自动更新。
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
