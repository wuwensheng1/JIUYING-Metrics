import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { TextArea } from '@/components/common/TextArea';
import { Select } from '@/components/common/Select';
import { Badge } from '@/components/common/Badge';
import { tagApi, TagDTO } from '@/services/metricApi';
import { approvalService } from '@/services/approvalService';
import { ArrowRight, FileText, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export interface MetricApprovalRequest {
  metricCode: string;
  metricName: string;
  metricId: number;
  metricType: 'atomic' | 'derived';
  action: 'create' | 'update' | 'delete';
  oldData?: Record<string, unknown>;
  newData: Record<string, unknown>;
  reason: string;
  approvalType: 'normal' | 'urgent';
}

interface ApprovalRequestModalProps {
  metricCode: string;
  metricName: string;
  metricId: number;
  metricType: 'atomic' | 'derived';
  action: 'create' | 'update' | 'delete';
  oldData?: Record<string, unknown>;
  newData: Record<string, unknown>;
  open: boolean;
  onClose: () => void;
  onSubmit: (request: MetricApprovalRequest) => void;
}

export const ApprovalRequestModal: React.FC<ApprovalRequestModalProps> = ({
  metricCode,
  metricName,
  metricId,
  metricType,
  action,
  oldData,
  newData,
  open,
  onClose,
  onSubmit,
}) => {
  const [tags, setTags] = useState<TagDTO[]>([]);
  const [reason, setReason] = useState('');
  const [approvalType, setApprovalType] = useState<'normal' | 'urgent'>('normal');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    tagApi.listAll().then(setTags).catch(() => {});
  }, []);

  const getFieldLabel = (field: string): string => {
    const labels: Record<string, string> = {
      metricCode: '指标编码',
      metricName: '指标名称',
      aliasName: '别名',
      businessDomain: '业务域',
      timePeriod: '时间周期',
      organization: '组织维度',
      description: '描述',
      sqlQuery: 'SQL查询',
      sqlCalculate: '计算公式',
      category: '分类',
      dataReliability: '数据可信度',
      device: '所属装置',
      equipment: '所属设备',
      tagIds: '标签',
      relatedAtomicMetricIds: '关联原始指标',
    };
    return labels[field] || field;
  };

  const formatValue = (field: string, value: unknown): string => {
    if (field === 'tagIds' && Array.isArray(value)) {
      return value
        .map((id) => tags.find((t) => t.id === id)?.tagName)
        .filter(Boolean)
        .join(', ') || '-';
    }
    if (field === 'relatedAtomicMetricIds' && Array.isArray(value)) {
      return value.map((id) => `ID: ${id}`).join(', ') || '-';
    }
    return value !== undefined && value !== null && value !== '' ? String(value) : '-';
  };

  const getChangedFields = () => {
    if (action === 'create') {
      return Object.keys(newData).filter((key) => {
        if (['id', 'createdAt', 'updatedAt'].includes(key)) return false;
        return newData[key] !== undefined && newData[key] !== '';
      });
    }

    if (!oldData) return [];

    return Object.keys(newData).filter((key) => {
      if (['id', 'createdAt', 'updatedAt'].includes(key)) return false;
      return JSON.stringify(oldData[key]) !== JSON.stringify(newData[key]);
    });
  };

  const changedFields = getChangedFields();

  const handleSubmit = async () => {
    if (!reason.trim()) {
      toast.error('请填写修改原因');
      return;
    }

    setIsSubmitting(true);

    try {
      const changes = changedFields.map((field) => ({
        field,
        oldValue: action === 'create' ? undefined : oldData?.[field],
        newValue: newData[field],
      }));

      const request: MetricApprovalRequest = {
        metricCode,
        metricName,
        metricId,
        metricType,
        action,
        oldData,
        newData,
        reason,
        approvalType,
      };

      await approvalService.submitMetricApproval({
        metricCode,
        metricName,
        metricId,
        metricType,
        action,
        oldData,
        newData,
        reason,
        approvalType,
      });

      onSubmit(request);
      toast.success('修改申请已提交，等待审批通过后生效');
      
      setReason('');
      setApprovalType('normal');
      onClose();
    } catch (error: unknown) {
      toast.error('提交失败，请重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  const actionLabels = {
    create: '创建',
    update: '修改',
    delete: '删除',
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <FileText className="text-blue-500" size={20} />
          <span>提交{actionLabels[action]}审批申请</span>
        </div>
      }
      size="lg"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? '提交中...' : '提交审批'}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="text-blue-500" size={16} />
            <span className="font-medium text-blue-700">审批说明</span>
          </div>
          <p className="text-sm text-blue-600">
            {action === 'create' && '创建新指标需要审批通过后才能生效。'}
            {action === 'update' && '指标修改需要审批通过后才能生效，原数据保持不变直到审批通过。'}
            {action === 'delete' && '删除指标需要审批通过后才能生效。'}
          </p>
        </div>

        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="font-medium text-gray-700 mb-3">指标信息</h4>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-gray-500">指标编码：</span>
              <span className="font-medium">{metricCode}</span>
            </div>
            <div>
              <span className="text-gray-500">指标名称：</span>
              <span className="font-medium">{metricName}</span>
            </div>
            <div>
              <span className="text-gray-500">指标类型：</span>
              <Badge status={metricType === 'atomic' ? 'info' : 'warning'} size="sm">
                {metricType === 'atomic' ? '原始指标' : '衍生指标'}
              </Badge>
            </div>
            <div>
              <span className="text-gray-500">操作类型：</span>
              <Badge
                status={
                  action === 'create' ? 'success' : action === 'update' ? 'warning' : 'error'
                }
                size="sm"
              >
                {actionLabels[action]}
              </Badge>
            </div>
          </div>
        </div>

        {changedFields.length > 0 && (
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-700 mb-3">
              {action === 'create' ? '新指标内容' : '修改内容对比'}
            </h4>
            <div className="space-y-3">
              {changedFields.map((field) => (
                <div key={field}>
                  <div className="text-sm font-medium text-gray-600 mb-1">
                    {getFieldLabel(field)}
                  </div>
                  <div className="flex items-center gap-2">
                    {action !== 'create' && oldData && (
                      <>
                        <div className="flex-1 bg-red-50 border border-red-200 rounded px-3 py-2 text-sm text-red-700">
                          {formatValue(field, oldData[field])}
                        </div>
                        <ArrowRight className="text-gray-400 flex-shrink-0" size={16} />
                      </>
                    )}
                    <div
                      className={`flex-1 border rounded px-3 py-2 text-sm ${
                        action === 'create'
                          ? 'bg-green-50 border-green-200 text-green-700'
                          : 'bg-green-50 border-green-200 text-green-700'
                      }`}
                    >
                      {formatValue(field, newData[field])}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            修改原因 <span className="text-red-500">*</span>
          </label>
          <TextArea
            placeholder="请详细说明修改的原因和背景，这将帮助审批人员快速理解您的申请..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">审批类型</label>
          <div className="grid grid-cols-2 gap-4">
            <div
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                approvalType === 'normal'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setApprovalType('normal')}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">普通审批</span>
                {approvalType === 'normal' && (
                  <Badge status="info" size="sm">
                    已选择
                  </Badge>
                )}
              </div>
              <p className="text-sm text-gray-600">
                标准审批流程，通常需要1-3个工作日完成审批。
              </p>
            </div>
            <div
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                approvalType === 'urgent'
                  ? 'border-orange-500 bg-orange-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setApprovalType('urgent')}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">紧急审批</span>
                {approvalType === 'urgent' && (
                  <Badge status="warning" size="sm">
                    已选择
                  </Badge>
                )}
              </div>
              <p className="text-sm text-gray-600">
                加快审批流程，通常需要4-24小时完成，但需要额外说明紧急原因。
              </p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
