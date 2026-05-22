import { describe, it, expect, beforeEach } from 'vitest';
import { useApprovalStore } from '../approvalStore';

describe('approvalStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useApprovalStore.getState().clearAll();
  });

  it('initial state has empty list and default filters', () => {
    const state = useApprovalStore.getState();
    expect(state.approvalList).toEqual([]);
    expect(state.selectedApproval).toBeNull();
    expect(state.approvalHistory).toEqual([]);
    expect(state.filters.keyword).toBe('');
    expect(state.pagination.page).toBe(1);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('setApprovalList sets list and optionally total', () => {
    const approvals = [{ id: '1', title: 'Test', status: 'pending' }] as any[];
    useApprovalStore.getState().setApprovalList(approvals, 5);
    const state = useApprovalStore.getState();
    expect(state.approvalList).toHaveLength(1);
    expect(state.pagination.total).toBe(5);
  });

  it('setApprovalList without total does not change pagination', () => {
    useApprovalStore.getState().setPagination({ total: 10 });
    useApprovalStore.getState().setApprovalList([]);
    expect(useApprovalStore.getState().pagination.total).toBe(10);
  });

  it('setSelectedApproval sets the selected approval', () => {
    const approval = { id: '1', title: 'Test' } as any;
    useApprovalStore.getState().setSelectedApproval(approval);
    expect(useApprovalStore.getState().selectedApproval).toEqual(approval);
  });

  it('setApprovalHistory sets history', () => {
    const history = [{ id: 'h1', approvalId: '1', action: 'approved' as const, actor: { id: '1', name: 'Test', role: 'admin' }, timestamp: '2024-01-01' }];
    useApprovalStore.getState().setApprovalHistory(history);
    expect(useApprovalStore.getState().approvalHistory).toHaveLength(1);
  });

  it('setFilters merges partial filters', () => {
    useApprovalStore.getState().setFilters({ keyword: 'test' });
    expect(useApprovalStore.getState().filters.keyword).toBe('test');
    useApprovalStore.getState().setFilters({ status: ['pending'] });
    expect(useApprovalStore.getState().filters.keyword).toBe('test');
    expect(useApprovalStore.getState().filters.status).toEqual(['pending']);
  });

  it('setPagination merges partial pagination', () => {
    useApprovalStore.getState().setPagination({ page: 3 });
    expect(useApprovalStore.getState().pagination.page).toBe(3);
    useApprovalStore.getState().setPagination({ pageSize: 25 });
    expect(useApprovalStore.getState().pagination.page).toBe(3);
    expect(useApprovalStore.getState().pagination.pageSize).toBe(25);
  });

  it('setLoading sets loading state', () => {
    useApprovalStore.getState().setLoading(true);
    expect(useApprovalStore.getState().loading).toBe(true);
  });

  it('setDetailLoading sets detail loading state', () => {
    useApprovalStore.getState().setDetailLoading(true);
    expect(useApprovalStore.getState().detailLoading).toBe(true);
  });

  it('setHistoryLoading sets history loading state', () => {
    useApprovalStore.getState().setHistoryLoading(true);
    expect(useApprovalStore.getState().historyLoading).toBe(true);
  });

  it('setOperationLoading sets operation loading state', () => {
    useApprovalStore.getState().setOperationLoading(true);
    expect(useApprovalStore.getState().operationLoading).toBe(true);
  });

  it('setError sets error state', () => {
    useApprovalStore.getState().setError('Something went wrong');
    expect(useApprovalStore.getState().error).toBe('Something went wrong');
    useApprovalStore.getState().setError(null);
    expect(useApprovalStore.getState().error).toBeNull();
  });

  it('updateApprovalStatus updates list and selected', () => {
    const approval = { id: '1', title: 'Test', status: 'pending' } as any;
    useApprovalStore.getState().setApprovalList([approval]);
    useApprovalStore.getState().setSelectedApproval(approval);

    useApprovalStore.getState().updateApprovalStatus('1', 'approved');

    const state = useApprovalStore.getState();
    expect(state.approvalList[0].status).toBe('approved');
    expect(state.selectedApproval?.status).toBe('approved');
  });

  it('updateApprovalStatus does not affect unrelated approvals', () => {
    const approvals = [
      { id: '1', title: 'Test1', status: 'pending' },
      { id: '2', title: 'Test2', status: 'pending' },
    ] as any[];
    useApprovalStore.getState().setApprovalList(approvals);

    useApprovalStore.getState().updateApprovalStatus('1', 'approved');

    expect(useApprovalStore.getState().approvalList[1].status).toBe('pending');
  });

  it('clearAll resets to defaults', () => {
    useApprovalStore.getState().setApprovalList([{ id: '1' }] as any);
    useApprovalStore.getState().setLoading(true);
    useApprovalStore.getState().setError('Error');
    useApprovalStore.getState().setFilters({ keyword: 'test' });

    useApprovalStore.getState().clearAll();

    const state = useApprovalStore.getState();
    expect(state.approvalList).toEqual([]);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.filters.keyword).toBe('');
  });
});
