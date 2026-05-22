import { useState, useMemo, useEffect, useCallback } from 'react';
import { useAppStore, MetricApprovalRecord } from '@/stores/appStore';
import { MetricLifecycle } from '@/types';
import { metricApi, tagApi, MetricDTO, TagDTO, MetricCreateParams } from '@/services/metricApi';
import { businessDomainOptions, timePeriodOptions, organizationOptions } from '@/config/metricOptions';
import toast from 'react-hot-toast';

export type MetricType = 'atomic' | 'derived';

export interface TagItem {
  id: number;
  tagCode: string;
  tagName: string;
  aliasName?: string;
  description?: string;
}

export const lifecycleStatusMap: Record<string, { label: string; status: 'info' | 'warning' | 'success' | 'error' }> = {
  planning: { label: '规划中', status: 'info' },
  developing: { label: '开发中', status: 'info' },
  testing: { label: '测试中', status: 'warning' },
  published: { label: '已发布', status: 'success' },
  running: { label: '运行中', status: 'success' },
  deprecated: { label: '已下线', status: 'error' },
};

export const lifecycleTransitions: Record<string, string> = {
  planning: 'developing',
  developing: 'testing',
  testing: 'published',
  published: 'running',
  running: 'deprecated',
  deprecated: 'planning',
};

const mapTagDTOToTag = (dto: TagDTO): TagItem => ({
  id: dto.id,
  tagCode: dto.tagCode,
  tagName: dto.tagName,
  aliasName: dto.aliasName || undefined,
  description: dto.description || undefined,
});

interface UseMetricPageProps<T> {
  metricType: MetricType;
  mapDTOToMetric: (dto: MetricDTO) => T;
  defaultFormData: Record<string, any>;
  mapMetricToFormData: (metric: T) => Record<string, any>;
  buildCreateParams: (formData: Record<string, any>) => MetricCreateParams;
  validateForm: (formData: Record<string, any>) => boolean;
  fetchExtraData?: () => Promise<Record<string, any>>;
}

export function useMetricPage<T extends { id: number; metricCode: string; metricName: string; lifecycle: MetricLifecycle }>({
  metricType,
  mapDTOToMetric,
  defaultFormData,
  mapMetricToFormData,
  buildCreateParams,
  validateForm,
  fetchExtraData,
}: UseMetricPageProps<T>) {
  const { metricApprovals, addMetricApproval } = useAppStore();

  const [metrics, setMetrics] = useState<T[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [extraData, setExtraData] = useState<Record<string, any>>({});

  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterBusinessDomain, setFilterBusinessDomain] = useState<string>('');
  const [filterTimePeriod, setFilterTimePeriod] = useState<string>('');
  const [filterOrganization, setFilterOrganization] = useState<string>('');
  const [filterTag, setFilterTag] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMetric, setEditingMetric] = useState<T | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [selectedMetricForVersion, setSelectedMetricForVersion] = useState<{ id: number; code: string; name: string } | null>(null);
  const [lineageModalOpen, setLineageModalOpen] = useState(false);
  const [selectedMetricForLineage, setSelectedMetricForLineage] = useState<{ code: string; name: string } | null>(null);
  const [multiDeptApprovalModalOpen, setMultiDeptApprovalModalOpen] = useState(false);
  const [pendingApprovalModalOpen, setPendingApprovalModalOpen] = useState(false);
  const [selectedPendingApproval, setSelectedPendingApproval] = useState<MetricApprovalRecord | null>(null);
  const [lifecycleModalOpen, setLifecycleModalOpen] = useState(false);
  const [lifecycleMetric, setLifecycleMetric] = useState<T | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>(defaultFormData);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [metricsData, tagsData, extraResult] = await Promise.all([
        metricApi.list({ metricType, page: 1, size: 200 }),
        tagApi.listAll(),
        fetchExtraData ? fetchExtraData() : Promise.resolve(undefined),
      ]);
      setMetrics((metricsData.records || []).map(mapDTOToMetric));
      setTags((tagsData || []).map(mapTagDTOToTag));
      if (extraResult !== undefined) {
        setExtraData(extraResult);
      }
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '获取指标数据失败');
    } finally {
      setLoading(false);
    }
  }, [metricType, mapDTOToMetric, fetchExtraData]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const tagOptions = useMemo(() => {
    return tags.map((t) => ({ value: t.id, label: t.tagName }));
  }, [tags]);

  const filteredMetrics = useMemo(() => {
    return metrics.filter((metric) => {
      const m = metric as unknown as Record<string, any>;
      const matchKeyword =
        !searchKeyword ||
        (m.metricName || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (m.metricCode || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (m.description || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (m.aliasName && m.aliasName.toLowerCase().includes(searchKeyword.toLowerCase()));
      const matchBusinessDomain = !filterBusinessDomain || m.businessDomain === filterBusinessDomain;
      const matchTimePeriod = !filterTimePeriod || m.timePeriod === filterTimePeriod;
      const matchOrganization = !filterOrganization || m.organization === filterOrganization;
      const matchTag = !filterTag || (m.tagIds && m.tagIds.includes(Number(filterTag)));
      return matchKeyword && matchBusinessDomain && matchTimePeriod && matchOrganization && matchTag;
    });
  }, [metrics, searchKeyword, filterBusinessDomain, filterTimePeriod, filterOrganization, filterTag]);

  const getTagsByIds = (ids: number[]) => {
    return ids
      .map((id) => tags.find((t) => t.id === id)?.tagName)
      .filter(Boolean);
  };

  const getDomainLabel = (code: string) => {
    const domain = businessDomainOptions.find(d => d.value === code);
    return domain?.label || code;
  };

  const getTimeLabel = (code: string) => {
    const time = timePeriodOptions.find(t => t.value === code);
    return time?.label || code;
  };

  const getOrgLabel = (code: string) => {
    const org = organizationOptions.find(o => o.value === code);
    return org?.label || code;
  };

  const getPendingApproval = (metricCode: string) => {
    return metricApprovals.find(
      (a) => a.metricCode === metricCode && a.metricType === metricType && a.status === 'pending'
    );
  };

  const handleLifecycleChange = async (nextStatus: string) => {
    if (lifecycleMetric) {
      try {
        await metricApi.updateLifecycle(lifecycleMetric.id, { lifecycle: nextStatus });
        await fetchData();
        setLifecycleModalOpen(false);
        setLifecycleMetric(null);
        toast.success(`指标状态已变更为「${lifecycleStatusMap[nextStatus]?.label || nextStatus}」`);
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '状态变更失败');
      }
    }
  };

  const handleEdit = (metric: T) => {
    const pendingApproval = getPendingApproval(metric.metricCode);
    if (pendingApproval) {
      toast.error('该指标有待审批的修改申请，请等待审批完成后再修改');
      setSelectedPendingApproval(pendingApproval);
      setPendingApprovalModalOpen(true);
      return;
    }
    setEditingMetric(metric);
    setFormData(mapMetricToFormData(metric));
    setModalOpen(true);
  };

  const handleAdd = () => {
    setEditingMetric(null);
    setFormData(defaultFormData);
    setModalOpen(true);
  };

  const handleSubmit = () => {
    if (!validateForm(formData)) {
      return;
    }
    setMultiDeptApprovalModalOpen(true);
  };

  const handleMultiDeptApprovalSuccess = async (approvalId: string) => {
    const action = editingMetric ? 'update' : 'create';

    const changes = editingMetric
      ? Object.keys(formData).filter(key => {
          const oldVal = (editingMetric as unknown as Record<string, unknown>)[key];
          const newVal = (formData as unknown as Record<string, unknown>)[key];
          return JSON.stringify(oldVal) !== JSON.stringify(newVal);
        }).map(field => ({
          field,
          oldValue: (editingMetric as unknown as Record<string, unknown>)[field],
          newValue: (formData as unknown as Record<string, unknown>)[field],
        }))
      : [];

    try {
      const params = buildCreateParams(formData);

      if (editingMetric) {
        await metricApi.update(editingMetric.id, params);
      } else {
        await metricApi.create(params);
      }

      addMetricApproval({
        id: approvalId,
        metricCode: formData.metricCode as string,
        metricName: formData.metricName as string,
        metricType,
        action,
        status: 'pending',
        reason: (formData.description as string) || '指标变更申请',
        approvalType: 'normal',
        submittedBy: '当前用户',
        submittedAt: new Date().toISOString(),
        changes,
        oldData: editingMetric ? (editingMetric as unknown as Record<string, unknown>) : undefined,
        newData: formData as unknown as Record<string, unknown>,
      });

      await fetchData();
      setModalOpen(false);
      setMultiDeptApprovalModalOpen(false);
      toast.success(`修改申请已提交（编号：${approvalId}），等待所有受影响部门负责人审批通过后生效`);

      setFormData(defaultFormData);
      setEditingMetric(null);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '操作失败');
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmId !== null) {
      try {
        await metricApi.delete(deleteConfirmId);
        await fetchData();
        setDeleteConfirmId(null);
        toast.success('指标删除成功');
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '删除失败');
      }
    }
  };

  const handleViewPendingApproval = (approval: MetricApprovalRecord) => {
    setSelectedPendingApproval(approval);
    setPendingApprovalModalOpen(true);
  };

  return {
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
    fetchData,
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
    lifecycleStatusMap,
    lifecycleTransitions,
  };
}
