import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useMetricPage } from '../useMetricPage';

vi.mock('@/services/metricApi', () => {
  const mockMetricApi = {
    list: vi.fn(() => Promise.resolve({ records: [], total: 0, page: 1, size: 200 })),
    create: vi.fn(() => Promise.resolve({ id: 99 })),
    update: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
    updateLifecycle: vi.fn(() => Promise.resolve()),
  };
  const mockTagApi = {
    listAll: vi.fn(() => Promise.resolve([])),
  };
  return { metricApi: mockMetricApi, tagApi: mockTagApi, __mockMetricApi: mockMetricApi, __mockTagApi: mockTagApi };
});

vi.mock('@/stores/appStore', () => {
  const mockAddMetricApproval = vi.fn();
  const mockUseAppStore = vi.fn(() => ({
    metricApprovals: [],
    addMetricApproval: mockAddMetricApproval,
  }));
  return { useAppStore: mockUseAppStore, __mockAddMetricApproval: mockAddMetricApproval, __mockUseAppStore: mockUseAppStore };
});

vi.mock('react-hot-toast', () => ({
  default: { error: vi.fn(), success: vi.fn() },
}));

const mod = await import('@/services/metricApi') as any;
const mockMetricApi = mod.__mockMetricApi;
const mockTagApi = mod.__mockTagApi;

const storeMod = await import('@/stores/appStore') as any;
const mockUseAppStore = storeMod.__mockUseAppStore;
const mockAddMetricApproval = storeMod.__mockAddMetricApproval;

import toast from 'react-hot-toast';

const mapDTOToMetric = (dto: any) => ({
  id: dto.id,
  metricCode: dto.metricCode,
  metricName: dto.metricName,
  lifecycle: dto.lifecycle || 'planning',
  businessDomain: dto.businessDomain || '',
  description: dto.description || '',
  aliasName: dto.aliasName || '',
  timePeriod: dto.timePeriod || '',
  organization: dto.organization || '',
  tagIds: dto.tagIds || [],
});

const defaultFormData = {
  metricCode: '',
  metricName: '',
  businessDomain: '',
  description: '',
};

const mapMetricToFormData = (metric: any) => ({
  metricCode: metric.metricCode,
  metricName: metric.metricName,
  businessDomain: metric.businessDomain || '',
  description: metric.description || '',
});

const buildCreateParams = (formData: any) => ({
  metricCode: formData.metricCode,
  metricName: formData.metricName,
  businessDomain: formData.businessDomain,
  description: formData.description,
  metricType: 'atomic',
});

const validateForm = (formData: any) =>
  formData.metricCode && formData.metricName && formData.businessDomain;

const renderUseMetricPage = (extraProps: Record<string, any> = {}) =>
  renderHook(() =>
    useMetricPage({
      metricType: 'atomic',
      mapDTOToMetric,
      defaultFormData,
      mapMetricToFormData,
      buildCreateParams,
      validateForm,
      ...extraProps,
    })
  );

describe('useMetricPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMetricApi.list.mockResolvedValue({ records: [], total: 0, page: 1, size: 200 });
    mockTagApi.listAll.mockResolvedValue([]);
    mockUseAppStore.mockReturnValue({ metricApprovals: [], addMetricApproval: mockAddMetricApproval });
  });

  it('initializes with empty metrics', () => {
    const { result } = renderUseMetricPage();
    expect(result.current.metrics).toEqual([]);
    expect(result.current.loading).toBe(true);
  });

  it('calls fetchData on mount and populates metrics', async () => {
    mockMetricApi.list.mockResolvedValueOnce({
      records: [{ id: 1, metricCode: 'M001', metricName: 'Test Metric', lifecycle: 'published' }],
      total: 1, page: 1, size: 200,
    });
    mockTagApi.listAll.mockResolvedValueOnce([
      { id: 1, tagCode: 'T001', tagName: 'Tag1', aliasName: null, description: null, createdAt: '2024-01-01', metricCount: 1 },
    ]);

    const { result } = renderUseMetricPage();
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.metrics).toHaveLength(1);
    expect(result.current.metrics[0].metricCode).toBe('M001');
    expect(result.current.tags).toHaveLength(1);
    expect(result.current.tags[0].tagName).toBe('Tag1');
  });

  it('handles fetchData error gracefully', async () => {
    mockMetricApi.list.mockRejectedValueOnce(new Error('Network error'));
    const { result } = renderUseMetricPage();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.metrics).toEqual([]);
    expect(toast.error).toHaveBeenCalled();
  });

  it('handles fetchData error with non-Error object', async () => {
    mockMetricApi.list.mockRejectedValueOnce('string error');
    const { result } = renderUseMetricPage();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(toast.error).toHaveBeenCalledWith('获取指标数据失败');
  });

  it('fetches extra data when fetchExtraData is provided', async () => {
    const fetchExtraData = vi.fn().mockResolvedValue({ departments: ['IT'] });
    const { result } = renderUseMetricPage({ fetchExtraData });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetchExtraData).toHaveBeenCalled();
    expect(result.current.extraData).toEqual({ departments: ['IT'] });
  });

  describe('search and filter', () => {
    it('filters metrics by keyword matching metricName', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [
          { id: 1, metricCode: 'M001', metricName: '销售额', lifecycle: 'published' },
          { id: 2, metricCode: 'M002', metricName: '订单数', lifecycle: 'published' },
        ],
        total: 2, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setSearchKeyword('销售'); });
      expect(result.current.filteredMetrics).toHaveLength(1);
      expect(result.current.filteredMetrics[0].metricName).toBe('销售额');
    });

    it('filters metrics by keyword matching metricCode', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [
          { id: 1, metricCode: 'M001', metricName: '销售额', lifecycle: 'published' },
          { id: 2, metricCode: 'M002', metricName: '订单数', lifecycle: 'published' },
        ],
        total: 2, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setSearchKeyword('M002'); });
      expect(result.current.filteredMetrics).toHaveLength(1);
    });

    it('filters metrics by keyword matching description', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [
          { id: 1, metricCode: 'M001', metricName: '销售额', description: '月度销售总额', lifecycle: 'published' },
          { id: 2, metricCode: 'M002', metricName: '订单数', description: '日订单总量', lifecycle: 'published' },
        ],
        total: 2, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setSearchKeyword('月度'); });
      expect(result.current.filteredMetrics).toHaveLength(1);
    });

    it('filters metrics by keyword matching aliasName', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [
          { id: 1, metricCode: 'M001', metricName: '销售额', aliasName: '营收', lifecycle: 'published' },
          { id: 2, metricCode: 'M002', metricName: '订单数', lifecycle: 'published' },
        ],
        total: 2, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setSearchKeyword('营收'); });
      expect(result.current.filteredMetrics).toHaveLength(1);
    });

    it('filters metrics by businessDomain', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [
          { id: 1, metricCode: 'M001', metricName: '销售额', businessDomain: 'sales', lifecycle: 'published' },
          { id: 2, metricCode: 'M002', metricName: '订单数', businessDomain: 'ops', lifecycle: 'published' },
        ],
        total: 2, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setFilterBusinessDomain('sales'); });
      expect(result.current.filteredMetrics).toHaveLength(1);
    });

    it('filters metrics by timePeriod', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [
          { id: 1, metricCode: 'M001', metricName: '销售额', timePeriod: 'daily', lifecycle: 'published' },
          { id: 2, metricCode: 'M002', metricName: '订单数', timePeriod: 'monthly', lifecycle: 'published' },
        ],
        total: 2, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setFilterTimePeriod('daily'); });
      expect(result.current.filteredMetrics).toHaveLength(1);
    });

    it('filters metrics by organization', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [
          { id: 1, metricCode: 'M001', metricName: '销售额', organization: 'IT', lifecycle: 'published' },
          { id: 2, metricCode: 'M002', metricName: '订单数', organization: 'Sales', lifecycle: 'published' },
        ],
        total: 2, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setFilterOrganization('IT'); });
      expect(result.current.filteredMetrics).toHaveLength(1);
    });

    it('filters metrics by tag', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [
          { id: 1, metricCode: 'M001', metricName: '销售额', tagIds: [1, 2], lifecycle: 'published' },
          { id: 2, metricCode: 'M002', metricName: '订单数', tagIds: [3], lifecycle: 'published' },
        ],
        total: 2, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setFilterTag('1'); });
      expect(result.current.filteredMetrics).toHaveLength(1);
    });

    it('returns all metrics when no filters applied', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [
          { id: 1, metricCode: 'M001', metricName: '销售额', lifecycle: 'published' },
          { id: 2, metricCode: 'M002', metricName: '订单数', lifecycle: 'published' },
        ],
        total: 2, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.filteredMetrics).toHaveLength(2);
    });
  });

  describe('CRUD operations', () => {
    it('handleAdd resets form and opens modal', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.handleAdd(); });
      expect(result.current.editingMetric).toBeNull();
      expect(result.current.modalOpen).toBe(true);
      expect(result.current.formData).toEqual(defaultFormData);
    });

    it('handleEdit sets editing metric and opens modal', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [{ id: 1, metricCode: 'M001', metricName: '销售额', lifecycle: 'published', businessDomain: 'sales' }],
        total: 1, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.handleEdit(result.current.metrics[0]); });
      expect(result.current.editingMetric).not.toBeNull();
      expect(result.current.modalOpen).toBe(true);
    });

    it('handleEdit with pending approval shows error and opens pending modal', async () => {
      mockUseAppStore.mockReturnValue({
        metricApprovals: [{
          id: '1', metricCode: 'M001', metricName: 'Test', metricType: 'atomic',
          action: 'update', status: 'pending', reason: 'test', approvalType: 'normal',
          submittedBy: 'user', submittedAt: '2024-01-01',
        }],
        addMetricApproval: mockAddMetricApproval,
      });
      mockMetricApi.list.mockResolvedValueOnce({
        records: [{ id: 1, metricCode: 'M001', metricName: '销售额', lifecycle: 'published' }],
        total: 1, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.handleEdit(result.current.metrics[0]); });
      expect(toast.error).toHaveBeenCalledWith('该指标有待审批的修改申请，请等待审批完成后再修改');
      expect(result.current.pendingApprovalModalOpen).toBe(true);
    });

    it('handleSubmit opens multi-dept approval modal when form is valid', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => {
        result.current.setFormData({ metricCode: 'M001', metricName: 'Test', businessDomain: 'sales', description: '' });
      });
      act(() => { result.current.handleSubmit(); });
      expect(result.current.multiDeptApprovalModalOpen).toBe(true);
    });

    it('handleSubmit does nothing when form is invalid', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.handleSubmit(); });
      expect(result.current.multiDeptApprovalModalOpen).toBe(false);
    });

    it('handleMultiDeptApprovalSuccess creates new metric', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => {
        result.current.setFormData({ metricCode: 'M001', metricName: 'Test', businessDomain: 'sales', description: 'test desc' });
      });
      await act(async () => { await result.current.handleMultiDeptApprovalSuccess('approval-1'); });
      expect(mockMetricApi.create).toHaveBeenCalled();
      expect(mockAddMetricApproval).toHaveBeenCalled();
      expect(result.current.modalOpen).toBe(false);
      expect(result.current.multiDeptApprovalModalOpen).toBe(false);
    });

    it('handleMultiDeptApprovalSuccess updates existing metric', async () => {
      mockMetricApi.list.mockResolvedValueOnce({
        records: [{ id: 1, metricCode: 'M001', metricName: '销售额', lifecycle: 'published', businessDomain: 'sales' }],
        total: 1, page: 1, size: 200,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.handleEdit(result.current.metrics[0]); });
      act(() => {
        result.current.setFormData({ metricCode: 'M001', metricName: '销售额-更新', businessDomain: 'sales', description: 'updated' });
      });
      await act(async () => { await result.current.handleMultiDeptApprovalSuccess('approval-2'); });
      expect(mockMetricApi.update).toHaveBeenCalledWith(1, expect.anything());
      expect(toast.success).toHaveBeenCalled();
    });

    it('handleMultiDeptApprovalSuccess handles API error', async () => {
      mockMetricApi.create.mockRejectedValueOnce(new Error('Create failed'));
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => {
        result.current.setFormData({ metricCode: 'M001', metricName: 'Test', businessDomain: 'sales', description: '' });
      });
      await act(async () => { await result.current.handleMultiDeptApprovalSuccess('approval-1'); });
      expect(toast.error).toHaveBeenCalled();
    });

    it('handleDelete deletes metric successfully', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setDeleteConfirmId(1); });
      await act(async () => { await result.current.handleDelete(); });
      expect(mockMetricApi.delete).toHaveBeenCalledWith(1);
      expect(result.current.deleteConfirmId).toBeNull();
      expect(toast.success).toHaveBeenCalledWith('指标删除成功');
    });

    it('handleDelete handles API error', async () => {
      mockMetricApi.delete.mockRejectedValueOnce(new Error('Delete failed'));
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setDeleteConfirmId(1); });
      await act(async () => { await result.current.handleDelete(); });
      expect(toast.error).toHaveBeenCalled();
    });

    it('handleDelete does nothing when deleteConfirmId is null', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      await act(async () => { await result.current.handleDelete(); });
      expect(mockMetricApi.delete).not.toHaveBeenCalled();
    });
  });

  describe('lifecycle operations', () => {
    it('handleLifecycleChange updates lifecycle', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => {
        result.current.setLifecycleMetric({ id: 1, metricCode: 'M001', metricName: 'Test', lifecycle: 'planning' } as any);
      });
      await act(async () => { await result.current.handleLifecycleChange('developing'); });
      expect(mockMetricApi.updateLifecycle).toHaveBeenCalledWith(1, { lifecycle: 'developing' });
      expect(result.current.lifecycleModalOpen).toBe(false);
      expect(result.current.lifecycleMetric).toBeNull();
    });

    it('handleLifecycleChange handles API error', async () => {
      mockMetricApi.updateLifecycle.mockRejectedValueOnce(new Error('Update failed'));
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => {
        result.current.setLifecycleMetric({ id: 1, metricCode: 'M001', metricName: 'Test', lifecycle: 'planning' } as any);
      });
      await act(async () => { await result.current.handleLifecycleChange('developing'); });
      expect(toast.error).toHaveBeenCalled();
    });

    it('handleLifecycleChange does nothing when no lifecycleMetric', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      await act(async () => { await result.current.handleLifecycleChange('developing'); });
      expect(mockMetricApi.updateLifecycle).not.toHaveBeenCalled();
    });
  });

  describe('modal operations', () => {
    it('opens and closes modal', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => { result.current.setModalOpen(true); });
      expect(result.current.modalOpen).toBe(true);
      act(() => { result.current.setModalOpen(false); });
      expect(result.current.modalOpen).toBe(false);
    });

    it('opens version modal', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => {
        result.current.setSelectedMetricForVersion({ id: 1, code: 'M001', name: 'Test' });
        result.current.setVersionModalOpen(true);
      });
      expect(result.current.versionModalOpen).toBe(true);
      expect(result.current.selectedMetricForVersion).toEqual({ id: 1, code: 'M001', name: 'Test' });
    });

    it('opens lineage modal', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => {
        result.current.setSelectedMetricForLineage({ code: 'M001', name: 'Test' });
        result.current.setLineageModalOpen(true);
      });
      expect(result.current.lineageModalOpen).toBe(true);
      expect(result.current.selectedMetricForLineage).toEqual({ code: 'M001', name: 'Test' });
    });

    it('opens lifecycle modal', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => {
        result.current.setLifecycleMetric({ id: 1, metricCode: 'M001', metricName: 'Test', lifecycle: 'planning' } as any);
        result.current.setLifecycleModalOpen(true);
      });
      expect(result.current.lifecycleModalOpen).toBe(true);
    });

    it('opens pending approval modal via handleViewPendingApproval', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      const approval = {
        id: '1', metricCode: 'M001', metricName: 'Test', metricType: 'atomic',
        action: 'update', status: 'pending', reason: 'test', approvalType: 'normal',
        submittedBy: 'user', submittedAt: '2024-01-01',
      };
      act(() => { result.current.handleViewPendingApproval(approval); });
      expect(result.current.pendingApprovalModalOpen).toBe(true);
      expect(result.current.selectedPendingApproval).toEqual(approval);
    });
  });

  describe('helper functions', () => {
    it('getTagsByIds returns tag names', async () => {
      mockTagApi.listAll.mockResolvedValueOnce([
        { id: 1, tagCode: 'T001', tagName: 'Tag1', aliasName: null, description: null, createdAt: '2024-01-01', metricCount: 1 },
        { id: 2, tagCode: 'T002', tagName: 'Tag2', aliasName: null, description: null, createdAt: '2024-01-01', metricCount: 1 },
      ]);
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.getTagsByIds([1, 2, 3])).toEqual(['Tag1', 'Tag2']);
    });

    it('getDomainLabel returns code for unknown domain', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.getDomainLabel('unknown_code')).toBe('unknown_code');
    });

    it('getTimeLabel returns code for unknown time period', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.getTimeLabel('unknown')).toBe('unknown');
    });

    it('getOrgLabel returns code for unknown org', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.getOrgLabel('UNKNOWN')).toBe('UNKNOWN');
    });

    it('getPendingApproval returns matching approval', async () => {
      mockUseAppStore.mockReturnValue({
        metricApprovals: [{
          id: '1', metricCode: 'M001', metricName: 'Test', metricType: 'atomic',
          action: 'update', status: 'pending', reason: 'test', approvalType: 'normal',
          submittedBy: 'user', submittedAt: '2024-01-01',
        }],
        addMetricApproval: mockAddMetricApproval,
      });
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      const approval = result.current.getPendingApproval('M001');
      expect(approval).toBeDefined();
      expect(approval?.id).toBe('1');
    });

    it('getPendingApproval returns undefined when no match', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.getPendingApproval('M999')).toBeUndefined();
    });
  });

  describe('tagOptions', () => {
    it('generates tag options from tags', async () => {
      mockTagApi.listAll.mockResolvedValueOnce([
        { id: 1, tagCode: 'T001', tagName: 'Tag1', aliasName: null, description: null, createdAt: '2024-01-01', metricCount: 1 },
      ]);
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.tagOptions).toEqual([{ value: 1, label: 'Tag1' }]);
    });
  });

  describe('lifecycleStatusMap and lifecycleTransitions', () => {
    it('exports lifecycleStatusMap', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.lifecycleStatusMap.planning.label).toBe('规划中');
      expect(result.current.lifecycleStatusMap.published.status).toBe('success');
    });

    it('exports lifecycleTransitions', async () => {
      const { result } = renderUseMetricPage();
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.lifecycleTransitions.planning).toBe('developing');
    });
  });
});
