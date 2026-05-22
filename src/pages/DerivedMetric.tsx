import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { TextArea } from '@/components/common/TextArea';
import { Modal } from '@/components/common/Modal';
import { Select } from '@/components/common/Select';
import { Badge } from '@/components/common/Badge';
import { MetricVersionModal } from '@/components/metric/MetricVersionModal';
import { MetricLineageModal } from '@/components/metric/MetricLineageModal';
import { MultiDepartmentApprovalModal } from '@/components/approval/MultiDepartmentApprovalModal';
import { DerivedMetric, MetricLifecycle } from '@/types';
import { metricApi, MetricDTO, MetricCreateParams } from '@/services/metricApi';
import { dataReliabilityOptions, businessDomainOptions, timePeriodOptions, organizationOptions, deviceOptions, equipmentOptions } from '@/config/metricOptions';
import { Plus, Search, Edit2, Trash2, Link, Calendar, Building2, Tag, History, GitBranch, Clock, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { useMetricPage, lifecycleStatusMap, lifecycleTransitions } from '@/hooks/useMetricPage';

const mapDTOToDerivedMetric = (dto: MetricDTO): DerivedMetric => ({
  id: dto.id,
  metricCode: dto.metricCode,
  metricName: dto.metricName,
  aliasName: dto.aliasName || undefined,
  businessDomain: dto.businessDomain,
  timePeriod: dto.timePeriod || '',
  organization: dto.organization || '',
  device: dto.device || undefined,
  equipment: dto.equipment || undefined,
  sqlCalculate: dto.sqlCalculate || '',
  category: dto.category || '',
  description: dto.description || '',
  relatedAtomicMetricIds: dto.relatedAtomicMetricIds || [],
  tagIds: dto.tagIds || [],
  lifecycle: dto.lifecycle as MetricLifecycle,
  dataReliability: (dto.dataReliability || 'high') as 'high' | 'medium' | 'low',
  unit: dto.unit || undefined,
  businessOwner: dto.businessOwner || undefined,
  technicalOwner: dto.technicalOwner || undefined,
  dataSteward: dto.dataSteward || undefined,
  currentVersion: dto.currentVersion || undefined,
  viewCount: dto.viewCount,
  subscribeCount: dto.subscribeCount,
  createdAt: dto.createdAt,
  updatedAt: dto.updatedAt || '',
});

const DERIVED_DEFAULT_FORM_DATA = {
  metricCode: '',
  metricName: '',
  aliasName: '',
  businessDomain: '',
  timePeriod: '',
  organization: '',
  device: '',
  equipment: '',
  category: '',
  description: '',
  sqlCalculate: '',
  relatedAtomicMetricIds: [] as number[],
  tagIds: [] as number[],
  dataReliability: 'high',
};

const mapDerivedMetricToFormData = (metric: DerivedMetric) => ({
  metricCode: metric.metricCode,
  metricName: metric.metricName,
  aliasName: metric.aliasName || '',
  businessDomain: metric.businessDomain,
  timePeriod: metric.timePeriod,
  organization: metric.organization,
  device: metric.device || '',
  equipment: metric.equipment || '',
  category: metric.category,
  description: metric.description,
  sqlCalculate: metric.sqlCalculate,
  relatedAtomicMetricIds: metric.relatedAtomicMetricIds,
  tagIds: metric.tagIds,
  dataReliability: metric.dataReliability,
});

const buildDerivedCreateParams = (formData: Record<string, any>): MetricCreateParams => ({
  metricCode: formData.metricCode,
  metricName: formData.metricName,
  aliasName: formData.aliasName,
  metricType: 'derived',
  businessDomain: formData.businessDomain,
  timePeriod: formData.timePeriod,
  organization: formData.organization,
  device: formData.device,
  equipment: formData.equipment,
  sqlCalculate: formData.sqlCalculate,
  category: formData.category,
  description: formData.description,
  tagIds: formData.tagIds,
  dataReliability: formData.dataReliability,
  relatedAtomicMetricIds: formData.relatedAtomicMetricIds,
});

const validateDerivedForm = (formData: Record<string, any>) => {
  return !!(formData.metricCode && formData.metricName && formData.category && formData.businessDomain && formData.timePeriod && formData.organization);
};

export const DerivedMetricPage: React.FC = () => {
  const navigate = useNavigate();

  const {
    metrics,
    tags,
    loading,
    extraData,
    searchKeyword, setSearchKeyword,
    filterBusinessDomain, setFilterBusinessDomain,
    filterTimePeriod, setFilterTimePeriod,
    filterOrganization, setFilterOrganization,
    filterTag, setFilterTag,
    modalOpen, setModalOpen,
    editingMetric,
    deleteConfirmId, setDeleteConfirmId,
    versionModalOpen, setVersionModalOpen,
    selectedMetricForVersion, setSelectedMetricForVersion,
    lineageModalOpen, setLineageModalOpen,
    selectedMetricForLineage, setSelectedMetricForLineage,
    multiDeptApprovalModalOpen, setMultiDeptApprovalModalOpen,
    pendingApprovalModalOpen, setPendingApprovalModalOpen,
    selectedPendingApproval, setSelectedPendingApproval,
    lifecycleModalOpen, setLifecycleModalOpen,
    lifecycleMetric, setLifecycleMetric,
    formData, setFormData,
    tagOptions,
    filteredMetrics,
    getTagsByIds,
    getDomainLabel,
    getTimeLabel,
    getOrgLabel,
    getPendingApproval,
    handleLifecycleChange,
    handleEdit,
    handleAdd,
    handleSubmit,
    handleMultiDeptApprovalSuccess,
    handleDelete,
    handleViewPendingApproval,
  } = useMetricPage({
    metricType: 'derived',
    mapDTOToMetric: mapDTOToDerivedMetric,
    defaultFormData: DERIVED_DEFAULT_FORM_DATA,
    mapMetricToFormData: mapDerivedMetricToFormData,
    buildCreateParams: buildDerivedCreateParams,
    validateForm: validateDerivedForm,
    fetchExtraData: async () => {
      const atomicData = await metricApi.list({ metricType: 'atomic', page: 1, size: 200 });
      return {
        atomicMetrics: (atomicData.records || []).map((dto: MetricDTO) => ({
          id: dto.id,
          metricCode: dto.metricCode,
          metricName: dto.metricName,
        })),
      };
    },
  });

  const atomicMetrics = (extraData.atomicMetrics || []) as { id: number; metricCode: string; metricName: string }[];

  const categories = useMemo(() => {
    const cats = Array.from(new Set(metrics.map((m) => m.category)));
    return cats.map((c) => ({ value: c, label: c }));
  }, [metrics]);

  const atomicMetricOptions = useMemo(() => {
    return atomicMetrics.map((m) => ({
      value: m.id,
      label: m.metricName,
    }));
  }, [atomicMetrics]);

  const getRelatedAtomicMetricNames = (ids: number[]) => {
    return ids
      .map((id) => atomicMetrics.find((m) => m.id === id)?.metricName)
      .filter(Boolean)
      .join(', ');
  };

  const columns = [
    { key: 'metricCode', title: '指标编码', width: 120 },
    { key: 'metricName', title: '指标名称', width: 150 },
    {
      key: 'businessDomain',
      title: '业务域',
      width: 100,
      render: (value: string) => (
        <Badge status="info" size="sm">{getDomainLabel(value)}</Badge>
      )
    },
    {
      key: 'timePeriod',
      title: '时间周期',
      width: 80,
      render: (value: string) => (
        <Badge status="default" size="sm">{getTimeLabel(value)}</Badge>
      )
    },
    {
      key: 'organization',
      title: '组织维度',
      width: 100,
      render: (value: string) => (
        <span className="text-sm">{getOrgLabel(value)}</span>
      )
    },
    {
      key: 'dataReliability',
      title: '可信度',
      width: 80,
      render: (value: string) => {
        const statusMap: Record<string, 'success' | 'warning' | 'error'> = {
          high: 'success',
          medium: 'warning',
          low: 'error',
        };
        const labelMap: Record<string, string> = {
          high: '高',
          medium: '中',
          low: '低',
        };
        return (
          <Badge status={statusMap[value] || 'default'} size="sm">
            {labelMap[value] || value}
          </Badge>
        );
      }
    },
    {
      key: 'tagIds',
      title: '标签',
      width: 120,
      render: (value: number[]) => (
        <div className="flex items-center gap-1 flex-wrap">
          {value && value.length > 0 ? (
            getTagsByIds(value).map((tagName, idx) => (
              <Badge key={idx} status="default" size="sm">
                {tagName}
              </Badge>
            ))
          ) : (
            <span className="text-gray-400 text-sm">-</span>
          )}
        </div>
      ),
    },
    {
      key: 'relatedAtomicMetricIds',
      title: '关联原始指标',
      width: 150,
      render: (value: number[]) => (
        <div className="flex items-center gap-2">
          <Link size={14} className="text-gray-400" />
          <span className="text-sm text-gray-600">
            {value && value.length > 0 ? getRelatedAtomicMetricNames(value) : '-'}
          </span>
        </div>
      ),
    },
    { key: 'description', title: '描述', ellipsis: true },
    {
      key: 'lifecycle',
      title: '生命周期',
      width: 100,
      render: (value: string, row: DerivedMetric) => {
        const current = lifecycleStatusMap[value] || { label: value, status: 'default' as const };
        return (
          <div className="flex items-center gap-2">
            <Badge status={current.status} size="sm">{current.label}</Badge>
            <Button
              variant="text"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setLifecycleMetric(row);
                setLifecycleModalOpen(true);
              }}
            >
              <Clock size={14} className="text-blue-500" />
            </Button>
          </div>
        );
      },
    },
    {
      key: 'approvalStatus',
      title: '审批状态',
      width: 120,
      render: (_: unknown, row: DerivedMetric) => {
        const pendingApproval = getPendingApproval(row.metricCode);
        if (pendingApproval) {
          return (
            <div className="flex items-center gap-2">
              <Badge status="warning" size="sm">
                待审批
              </Badge>
              <Button
                variant="text"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleViewPendingApproval(pendingApproval);
                }}
              >
                <Eye size={14} className="text-blue-500" />
              </Button>
            </div>
          );
        }
        return <span className="text-gray-400 text-sm">-</span>;
      },
    },
    {
      key: 'actions',
      title: '操作',
      width: 240,
      render: (_: unknown, row: DerivedMetric) => (
        <div className="flex items-center gap-2">
          <Button
            variant="text"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/metric/profile/${row.id}`);
            }}
          >
            <Eye size={16} className="text-green-500" />
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedMetricForLineage({ code: row.metricCode, name: row.metricName });
              setLineageModalOpen(true);
            }}
          >
            <GitBranch size={16} className="text-purple-500" />
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(row);
            }}
          >
            <Edit2 size={16} />
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedMetricForVersion({ id: row.id, code: row.metricCode, name: row.metricName });
              setVersionModalOpen(true);
            }}
          >
            <History size={16} className="text-blue-500" />
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              const pendingApproval = getPendingApproval(row.metricCode);
              if (pendingApproval) {
                toast.error('该指标有待审批的修改申请，请等待审批完成后再删除');
                return;
              }
              setDeleteConfirmId(row.id);
            }}
          >
            <Trash2 size={16} className="text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <Card>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1 flex-wrap">
            <div className="w-64">
              <Input
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                prefix={<Search size={16} />}
              />
            </div>
            <div className="w-40">
              <Select
                options={[{ value: '', label: '全业务域' }, ...businessDomainOptions]}
                value={filterBusinessDomain}
                onChange={(val) => setFilterBusinessDomain(val as string)}
              />
            </div>
            <div className="w-32">
              <Select
                options={[{ value: '', label: '全周期' }, ...timePeriodOptions]}
                value={filterTimePeriod}
                onChange={(val) => setFilterTimePeriod(val as string)}
              />
            </div>
            <div className="w-36">
              <Select
                options={[{ value: '', label: '全组织' }, ...organizationOptions]}
                value={filterOrganization}
                onChange={(val) => setFilterOrganization(val as string)}
              />
            </div>
            <div className="w-36">
              <Select
                options={[{ value: '', label: '全标签' }, ...tagOptions]}
                value={filterTag}
                onChange={(val) => setFilterTag(val as string)}
              />
            </div>
          </div>
          <Button onClick={handleAdd}>
            <Plus size={16} className="mr-2" />
            新增指标
          </Button>
        </div>
      </Card>

      <Card>
        <Table columns={columns} data={filteredMetrics} loading={loading} />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMetric ? '编辑衍生指标' : '新增衍生指标'}
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>{editingMetric ? '保存' : '创建'}</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                指标编码 <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="请输入指标编码"
                value={formData.metricCode}
                onChange={(e) => setFormData({ ...formData, metricCode: e.target.value })}
                disabled={!!editingMetric}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                指标名称 <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="请输入指标名称"
                value={formData.metricName}
                onChange={(e) => setFormData({ ...formData, metricName: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                所属业务域 <span className="text-red-500">*</span>
              </label>
              <Select
                options={businessDomainOptions}
                value={formData.businessDomain}
                onChange={(val) => setFormData({ ...formData, businessDomain: val as string })}
                placeholder="请选择业务域"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                别名
              </label>
              <Input
                placeholder="请输入指标别名"
                value={formData.aliasName}
                onChange={(e) => setFormData({ ...formData, aliasName: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <span className="flex items-center gap-1"><Calendar size={14} /> 时间周期 <span className="text-red-500">*</span></span>
              </label>
              <Select
                options={timePeriodOptions}
                value={formData.timePeriod}
                onChange={(val) => setFormData({ ...formData, timePeriod: val as string })}
                placeholder="请选择时间周期"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <span className="flex items-center gap-1"><Building2 size={14} /> 组织维度 <span className="text-red-500">*</span></span>
              </label>
              <Select
                options={organizationOptions}
                value={formData.organization}
                onChange={(val) => setFormData({ ...formData, organization: val as string })}
                placeholder="请选择组织维度"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                数据可信度 <span className="text-red-500">*</span>
              </label>
              <Select
                options={dataReliabilityOptions}
                value={formData.dataReliability}
                onChange={(val) => setFormData({ ...formData, dataReliability: val as string })}
                placeholder="请选择数据可信度"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                所属装置
              </label>
              <Select
                options={deviceOptions}
                value={formData.device}
                onChange={(val) => setFormData({ ...formData, device: val as string })}
                placeholder="请选择装置（可选）"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                所属设备
              </label>
              <Select
                options={equipmentOptions}
                value={formData.equipment}
                onChange={(val) => setFormData({ ...formData, equipment: val as string })}
                placeholder="请选择设备（可选）"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">分类 <span className="text-red-500">*</span></label>
            <Select
              options={categories}
              value={formData.category}
              onChange={(val) => setFormData({ ...formData, category: val as string })}
              placeholder="请选择分类"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">关联原始指标</label>
            <Select
              options={[{ value: '', label: '请选择关联的原始指标' }, ...atomicMetricOptions.filter(opt => !formData.relatedAtomicMetricIds.includes(opt.value as number))]}
              value=""
              onChange={(val) => {
                if (val && !formData.relatedAtomicMetricIds.includes(val as number)) {
                  setFormData({
                    ...formData,
                    relatedAtomicMetricIds: [...formData.relatedAtomicMetricIds, val as number],
                  });
                }
              }}
              placeholder="请选择关联的原始指标"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {formData.relatedAtomicMetricIds.map((id: number) => {
                const metric = atomicMetrics.find((m) => m.id === id);
                return metric ? (
                  <Badge key={id} status="default">
                    {metric.metricName}
                    <button
                      className="ml-1 text-red-500 hover:text-red-700"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          relatedAtomicMetricIds: formData.relatedAtomicMetricIds.filter((i: number) => i !== id),
                        })
                      }
                    >
                      ×
                    </button>
                  </Badge>
                ) : null;
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <span className="flex items-center gap-1"><Tag size={14} /> 指标标签</span>
            </label>
            <Select
              options={[{ value: '', label: '请选择标签' }, ...tagOptions.filter(opt => !formData.tagIds.includes(opt.value as number))]}
              value=""
              onChange={(val) => {
                if (val && !formData.tagIds.includes(val as number)) {
                  setFormData({
                    ...formData,
                    tagIds: [...formData.tagIds, val as number],
                  });
                }
              }}
              placeholder="请选择标签（可选）"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {formData.tagIds.map((id: number) => {
                const tag = tags.find((t) => t.id === id);
                return tag ? (
                  <Badge key={id} status="default">
                    {tag.tagName}
                    <button
                      className="ml-1 text-red-500 hover:text-red-700"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          tagIds: formData.tagIds.filter((i: number) => i !== id),
                        })
                      }
                    >
                      ×
                    </button>
                  </Badge>
                ) : null;
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">计算公式</label>
            <TextArea
              placeholder="请输入计算公式，如: sales_amount / order_count"
              value={formData.sqlCalculate}
              onChange={(e) => setFormData({ ...formData, sqlCalculate: e.target.value })}
              rows={4}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <TextArea
              placeholder="请输入指标描述"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="删除确认"
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>
              取消
            </Button>
            <Button onClick={handleDelete}>确认删除</Button>
          </div>
        }
      >
        <p className="text-gray-600">确定要删除该衍生指标吗？此操作不可撤销。</p>
      </Modal>

      <Modal
        open={lifecycleModalOpen}
        onClose={() => {
          setLifecycleModalOpen(false);
          setLifecycleMetric(null);
        }}
        title="变更生命周期状态"
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => {
              setLifecycleModalOpen(false);
              setLifecycleMetric(null);
            }}>
              取消
            </Button>
          </div>
        }
      >
        {lifecycleMetric && (
          <div className="space-y-4">
            <div className="text-sm text-gray-600">
              指标：<span className="font-medium">{lifecycleMetric.metricName}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500">当前状态：</span>
              <Badge status={lifecycleStatusMap[lifecycleMetric.lifecycle]?.status || 'default'} size="sm">
                {lifecycleStatusMap[lifecycleMetric.lifecycle]?.label || lifecycleMetric.lifecycle}
              </Badge>
            </div>
            <div className="text-sm text-gray-500">可变更至：</div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => handleLifecycleChange(lifecycleTransitions[lifecycleMetric.lifecycle])}
              >
                <span className="flex items-center gap-2">
                  → <Badge status={lifecycleStatusMap[lifecycleTransitions[lifecycleMetric.lifecycle]]?.status || 'default'} size="sm">
                    {lifecycleStatusMap[lifecycleTransitions[lifecycleMetric.lifecycle]]?.label || lifecycleTransitions[lifecycleMetric.lifecycle]}
                  </Badge>
                </span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={pendingApprovalModalOpen}
        onClose={() => {
          setPendingApprovalModalOpen(false);
          setSelectedPendingApproval(null);
        }}
        title={
          <div className="flex items-center gap-2">
            <Clock className="text-orange-500" size={20} />
            <span>待审批申请详情</span>
          </div>
        }
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setPendingApprovalModalOpen(false)}>
              关闭
            </Button>
          </div>
        }
      >
        {selectedPendingApproval && (
          <div className="space-y-4">
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Badge status="warning" size="sm">
                  待审批
                </Badge>
                <span className="text-sm text-orange-700">
                  申请ID: {selectedPendingApproval.id}
                </span>
              </div>
              <p className="text-sm text-orange-600">
                该指标的修改申请正在审批中，请等待审批通过后查看更新内容。
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-700 mb-3">申请信息</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500">指标编码：</span>
                  <span className="font-medium">{selectedPendingApproval.metricCode}</span>
                </div>
                <div>
                  <span className="text-gray-500">指标名称：</span>
                  <span className="font-medium">{selectedPendingApproval.metricName}</span>
                </div>
                <div>
                  <span className="text-gray-500">操作类型：</span>
                  <Badge
                    status={
                      selectedPendingApproval.action === 'create'
                        ? 'success'
                        : selectedPendingApproval.action === 'update'
                        ? 'warning'
                        : 'error'
                    }
                    size="sm"
                  >
                    {selectedPendingApproval.action === 'create'
                      ? '创建'
                      : selectedPendingApproval.action === 'update'
                      ? '修改'
                      : '删除'}
                  </Badge>
                </div>
                <div>
                  <span className="text-gray-500">审批类型：</span>
                  <Badge status={selectedPendingApproval.approvalType === 'urgent' ? 'error' : 'info'} size="sm">
                    {selectedPendingApproval.approvalType === 'urgent' ? '紧急' : '普通'}
                  </Badge>
                </div>
                <div>
                  <span className="text-gray-500">提交人：</span>
                  <span className="font-medium">{selectedPendingApproval.submittedBy}</span>
                </div>
                <div>
                  <span className="text-gray-500">提交时间：</span>
                  <span className="font-medium">
                    {new Date(selectedPendingApproval.submittedAt).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {selectedPendingApproval.reason && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-700 mb-2">修改原因</h4>
                <p className="text-sm text-gray-600">{selectedPendingApproval.reason}</p>
              </div>
            )}

            {selectedPendingApproval.changes && selectedPendingApproval.changes.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-700 mb-3">修改内容</h4>
                <div className="space-y-3">
                  {selectedPendingApproval.changes.map((change: { field: string; oldValue?: unknown; newValue?: unknown }, index: number) => (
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
          </div>
        )}
      </Modal>

      <MultiDepartmentApprovalModal
        open={multiDeptApprovalModalOpen}
        onClose={() => setMultiDeptApprovalModalOpen(false)}
        metricCode={editingMetric?.metricCode || formData.metricCode}
        metricName={editingMetric?.metricName || formData.metricName}
        metricId={editingMetric?.id || 0}
        metricType="derived"
        action={editingMetric ? 'update' : 'create'}
        oldData={editingMetric ? (editingMetric as unknown as Record<string, unknown>) : undefined}
        newData={formData as unknown as Record<string, unknown>}
        onSuccess={handleMultiDeptApprovalSuccess}
      />

      <MetricVersionModal
        open={versionModalOpen}
        onClose={() => {
          setVersionModalOpen(false);
          setSelectedMetricForVersion(null);
        }}
        metricId={selectedMetricForVersion?.id || 0}
        metricCode={selectedMetricForVersion?.code || ''}
        metricName={selectedMetricForVersion?.name || ''}
      />

      <MetricLineageModal
        open={lineageModalOpen}
        onClose={() => {
          setLineageModalOpen(false);
          setSelectedMetricForLineage(null);
        }}
        metricCode={selectedMetricForLineage?.code || ''}
        metricName={selectedMetricForLineage?.name || ''}
      />
    </div>
  );
};
