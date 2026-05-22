import { describe, it, expect, beforeEach } from 'vitest';
import { useAppStore } from '../appStore';

describe('appStore', () => {
  beforeEach(() => {
    useAppStore.setState({
      sidebarCollapsed: false,
      atomicMetrics: [],
      derivedMetrics: [],
      tags: [],
      dataSources: [],
      tasks: [],
      metricApprovals: [],
    });
  });

  it('initial state has sidebarCollapsed false and empty arrays', () => {
    const state = useAppStore.getState();
    expect(state.sidebarCollapsed).toBe(false);
    expect(state.atomicMetrics).toEqual([]);
    expect(state.derivedMetrics).toEqual([]);
    expect(state.tags).toEqual([]);
    expect(state.dataSources).toEqual([]);
    expect(state.tasks).toEqual([]);
    expect(state.metricApprovals).toEqual([]);
  });

  it('toggleSidebar toggles collapsed state', () => {
    expect(useAppStore.getState().sidebarCollapsed).toBe(false);
    useAppStore.getState().toggleSidebar();
    expect(useAppStore.getState().sidebarCollapsed).toBe(true);
    useAppStore.getState().toggleSidebar();
    expect(useAppStore.getState().sidebarCollapsed).toBe(false);
  });

  it('setSidebarCollapsed sets the state directly', () => {
    useAppStore.getState().setSidebarCollapsed(true);
    expect(useAppStore.getState().sidebarCollapsed).toBe(true);
    useAppStore.getState().setSidebarCollapsed(false);
    expect(useAppStore.getState().sidebarCollapsed).toBe(false);
  });

  it('addAtomicMetric and setAtomicMetrics work correctly', () => {
    const metric = { id: 1, metricCode: 'M001', metricName: 'Test' } as any;
    useAppStore.getState().addAtomicMetric(metric);
    expect(useAppStore.getState().atomicMetrics).toHaveLength(1);
    expect(useAppStore.getState().atomicMetrics[0].metricCode).toBe('M001');

    const newMetrics = [{ id: 2, metricCode: 'M002', metricName: 'New' } as any];
    useAppStore.getState().setAtomicMetrics(newMetrics);
    expect(useAppStore.getState().atomicMetrics).toHaveLength(1);
    expect(useAppStore.getState().atomicMetrics[0].id).toBe(2);
  });

  it('updateAtomicMetric merges partial data', () => {
    const metric = { id: 1, metricCode: 'M001', metricName: 'Old' } as any;
    useAppStore.getState().setAtomicMetrics([metric]);
    useAppStore.getState().updateAtomicMetric(1, { metricName: 'Updated' });
    expect(useAppStore.getState().atomicMetrics[0].metricName).toBe('Updated');
    expect(useAppStore.getState().atomicMetrics[0].metricCode).toBe('M001');
  });

  it('deleteAtomicMetric removes metric by id', () => {
    useAppStore.getState().setAtomicMetrics([
      { id: 1, metricCode: 'M001' } as any,
      { id: 2, metricCode: 'M002' } as any,
    ]);
    useAppStore.getState().deleteAtomicMetric(1);
    expect(useAppStore.getState().atomicMetrics).toHaveLength(1);
    expect(useAppStore.getState().atomicMetrics[0].id).toBe(2);
  });

  it('addDerivedMetric and deleteDerivedMetric work correctly', () => {
    const metric = { id: 1, metricCode: 'D001', metricName: 'Derived' } as any;
    useAppStore.getState().addDerivedMetric(metric);
    expect(useAppStore.getState().derivedMetrics).toHaveLength(1);
    useAppStore.getState().deleteDerivedMetric(1);
    expect(useAppStore.getState().derivedMetrics).toHaveLength(0);
  });

  it('tag CRUD operations work correctly', () => {
    const tag = { id: 1, tagCode: 'T001', tagName: 'Tag1' } as any;
    useAppStore.getState().addTag(tag);
    expect(useAppStore.getState().tags).toHaveLength(1);
    useAppStore.getState().updateTag(1, { tagName: 'UpdatedTag' });
    expect(useAppStore.getState().tags[0].tagName).toBe('UpdatedTag');
    useAppStore.getState().deleteTag(1);
    expect(useAppStore.getState().tags).toHaveLength(0);
  });

  it('dataSource CRUD operations work correctly', () => {
    const ds = { id: 1, sourceName: 'DS1' } as any;
    useAppStore.getState().addDataSource(ds);
    expect(useAppStore.getState().dataSources).toHaveLength(1);
    useAppStore.getState().updateDataSource(1, { sourceName: 'UpdatedDS' });
    expect(useAppStore.getState().dataSources[0].sourceName).toBe('UpdatedDS');
    useAppStore.getState().deleteDataSource(1);
    expect(useAppStore.getState().dataSources).toHaveLength(0);
  });

  it('task CRUD operations work correctly', () => {
    const task = { id: 1, taskName: 'Task1' } as any;
    useAppStore.getState().addTask(task);
    expect(useAppStore.getState().tasks).toHaveLength(1);
    useAppStore.getState().updateTask(1, { taskName: 'UpdatedTask' });
    expect(useAppStore.getState().tasks[0].taskName).toBe('UpdatedTask');
    useAppStore.getState().deleteTask(1);
    expect(useAppStore.getState().tasks).toHaveLength(0);
  });

  it('metricApproval operations work correctly', () => {
    const approval = {
      id: 'a1',
      metricCode: 'M001',
      metricName: 'Metric1',
      metricType: 'atomic' as const,
      action: 'create' as const,
      status: 'pending' as const,
      reason: 'test',
      approvalType: 'normal' as const,
      submittedBy: 'user1',
      submittedAt: '2024-01-01',
      changes: [],
    };
    useAppStore.getState().addMetricApproval(approval);
    expect(useAppStore.getState().metricApprovals).toHaveLength(1);

    const pending = useAppStore.getState().getMyPendingApprovals();
    expect(pending).toHaveLength(1);

    expect(useAppStore.getState().hasPendingApproval('M001', 'atomic')).toBe(true);
    expect(useAppStore.getState().hasPendingApproval('M002', 'atomic')).toBe(false);

    const found = useAppStore.getState().getPendingApprovalForMetric('M001', 'atomic');
    expect(found?.id).toBe('a1');

    useAppStore.getState().updateMetricApproval('a1', { status: 'approved' });
    expect(useAppStore.getState().metricApprovals[0].status).toBe('approved');
    expect(useAppStore.getState().getMyPendingApprovals()).toHaveLength(0);
  });

  it('setDerivedMetrics replaces all derived metrics', () => {
    const metric = { id: 1, metricCode: 'D001', metricName: 'Derived' } as any;
    useAppStore.getState().addDerivedMetric({ id: 99, metricCode: 'D099' } as any);
    useAppStore.getState().setDerivedMetrics([metric]);
    expect(useAppStore.getState().derivedMetrics).toHaveLength(1);
    expect(useAppStore.getState().derivedMetrics[0].metricCode).toBe('D001');
  });

  it('updateDerivedMetric merges partial data', () => {
    useAppStore.getState().setDerivedMetrics([{ id: 1, metricCode: 'D001', metricName: 'Old' } as any]);
    useAppStore.getState().updateDerivedMetric(1, { metricName: 'Updated' });
    expect(useAppStore.getState().derivedMetrics[0].metricName).toBe('Updated');
    expect(useAppStore.getState().derivedMetrics[0].metricCode).toBe('D001');
  });

  it('setTags replaces all tags', () => {
    useAppStore.getState().addTag({ id: 99, tagCode: 'T099' } as any);
    useAppStore.getState().setTags([{ id: 1, tagCode: 'T001' } as any]);
    expect(useAppStore.getState().tags).toHaveLength(1);
    expect(useAppStore.getState().tags[0].tagCode).toBe('T001');
  });

  it('setDataSources replaces all data sources', () => {
    useAppStore.getState().addDataSource({ id: 99, sourceName: 'Old' } as any);
    useAppStore.getState().setDataSources([{ id: 1, sourceName: 'New' } as any]);
    expect(useAppStore.getState().dataSources).toHaveLength(1);
    expect(useAppStore.getState().dataSources[0].sourceName).toBe('New');
  });

  it('setTasks replaces all tasks', () => {
    useAppStore.getState().addTask({ id: 99, taskName: 'Old' } as any);
    useAppStore.getState().setTasks([{ id: 1, taskName: 'New' } as any]);
    expect(useAppStore.getState().tasks).toHaveLength(1);
    expect(useAppStore.getState().tasks[0].taskName).toBe('New');
  });

  it('setMetricApprovals replaces all approvals', () => {
    useAppStore.getState().addMetricApproval({ id: 'old', metricCode: 'M000', metricName: 'Old', metricType: 'atomic', action: 'create', status: 'pending', reason: 'test', approvalType: 'normal', submittedBy: 'user1', submittedAt: '2024-01-01', changes: [] });
    useAppStore.getState().setMetricApprovals([{ id: 'new', metricCode: 'M001', metricName: 'New', metricType: 'atomic', action: 'update', status: 'approved', reason: 'test', approvalType: 'normal', submittedBy: 'user1', submittedAt: '2024-01-01', changes: [] }]);
    expect(useAppStore.getState().metricApprovals).toHaveLength(1);
    expect(useAppStore.getState().metricApprovals[0].id).toBe('new');
  });

  describe('applyApprovedChanges', () => {
    it('creates atomic metric when approval action is create', () => {
      useAppStore.getState().setAtomicMetrics([{ id: 1, metricCode: 'M000', metricName: 'Existing' } as any]);
      useAppStore.getState().addMetricApproval({
        id: 'a1', metricCode: 'M001', metricName: 'New Metric', metricType: 'atomic',
        action: 'create', status: 'pending', reason: 'test', approvalType: 'normal',
        submittedBy: 'user1', submittedAt: '2024-01-01', changes: [],
        newData: { metricCode: 'M001', metricName: 'New Metric' },
      });
      useAppStore.getState().applyApprovedChanges('a1');
      expect(useAppStore.getState().atomicMetrics).toHaveLength(2);
      expect(useAppStore.getState().metricApprovals[0].status).toBe('approved');
    });

    it('updates atomic metric when approval action is update', () => {
      useAppStore.getState().setAtomicMetrics([{ id: 1, metricCode: 'M001', metricName: 'Old' } as any]);
      useAppStore.getState().addMetricApproval({
        id: 'a2', metricCode: 'M001', metricName: 'Updated', metricType: 'atomic',
        action: 'update', status: 'pending', reason: 'test', approvalType: 'normal',
        submittedBy: 'user1', submittedAt: '2024-01-01', changes: [],
        newData: { metricName: 'Updated' },
      });
      useAppStore.getState().applyApprovedChanges('a2');
      expect(useAppStore.getState().atomicMetrics[0].metricName).toBe('Updated');
      expect(useAppStore.getState().metricApprovals[0].status).toBe('approved');
    });

    it('deletes atomic metric when approval action is delete', () => {
      useAppStore.getState().setAtomicMetrics([{ id: 1, metricCode: 'M001', metricName: 'To Delete' } as any]);
      useAppStore.getState().addMetricApproval({
        id: 'a3', metricCode: 'M001', metricName: 'Delete', metricType: 'atomic',
        action: 'delete', status: 'pending', reason: 'test', approvalType: 'normal',
        submittedBy: 'user1', submittedAt: '2024-01-01', changes: [],
        newData: {},
      });
      useAppStore.getState().applyApprovedChanges('a3');
      expect(useAppStore.getState().atomicMetrics).toHaveLength(0);
      expect(useAppStore.getState().metricApprovals[0].status).toBe('approved');
    });

    it('creates derived metric when approval action is create', () => {
      useAppStore.getState().setDerivedMetrics([{ id: 1, metricCode: 'D000', metricName: 'Existing' } as any]);
      useAppStore.getState().addMetricApproval({
        id: 'a4', metricCode: 'D001', metricName: 'New Derived', metricType: 'derived',
        action: 'create', status: 'pending', reason: 'test', approvalType: 'normal',
        submittedBy: 'user1', submittedAt: '2024-01-01', changes: [],
        newData: { metricCode: 'D001', metricName: 'New Derived' },
      });
      useAppStore.getState().applyApprovedChanges('a4');
      expect(useAppStore.getState().derivedMetrics).toHaveLength(2);
      expect(useAppStore.getState().metricApprovals[0].status).toBe('approved');
    });

    it('updates derived metric when approval action is update', () => {
      useAppStore.getState().setDerivedMetrics([{ id: 1, metricCode: 'D001', metricName: 'Old' } as any]);
      useAppStore.getState().addMetricApproval({
        id: 'a5', metricCode: 'D001', metricName: 'Updated', metricType: 'derived',
        action: 'update', status: 'pending', reason: 'test', approvalType: 'normal',
        submittedBy: 'user1', submittedAt: '2024-01-01', changes: [],
        newData: { metricName: 'Updated' },
      });
      useAppStore.getState().applyApprovedChanges('a5');
      expect(useAppStore.getState().derivedMetrics[0].metricName).toBe('Updated');
    });

    it('deletes derived metric when approval action is delete', () => {
      useAppStore.getState().setDerivedMetrics([{ id: 1, metricCode: 'D001', metricName: 'To Delete' } as any]);
      useAppStore.getState().addMetricApproval({
        id: 'a6', metricCode: 'D001', metricName: 'Delete', metricType: 'derived',
        action: 'delete', status: 'pending', reason: 'test', approvalType: 'normal',
        submittedBy: 'user1', submittedAt: '2024-01-01', changes: [],
        newData: {},
      });
      useAppStore.getState().applyApprovedChanges('a6');
      expect(useAppStore.getState().derivedMetrics).toHaveLength(0);
    });

    it('does nothing when approval is not pending', () => {
      useAppStore.getState().setAtomicMetrics([{ id: 1, metricCode: 'M001' } as any]);
      useAppStore.getState().addMetricApproval({
        id: 'a7', metricCode: 'M001', metricName: 'Already Approved', metricType: 'atomic',
        action: 'create', status: 'approved', reason: 'test', approvalType: 'normal',
        submittedBy: 'user1', submittedAt: '2024-01-01', changes: [],
        newData: { metricName: 'New' },
      });
      useAppStore.getState().applyApprovedChanges('a7');
      expect(useAppStore.getState().atomicMetrics).toHaveLength(1);
    });

    it('does nothing when approval has no newData', () => {
      useAppStore.getState().addMetricApproval({
        id: 'a8', metricCode: 'M001', metricName: 'No Data', metricType: 'atomic',
        action: 'create', status: 'pending', reason: 'test', approvalType: 'normal',
        submittedBy: 'user1', submittedAt: '2024-01-01', changes: [],
      });
      useAppStore.getState().applyApprovedChanges('a8');
      expect(useAppStore.getState().metricApprovals[0].status).toBe('pending');
    });

    it('handles non-existent approval id', () => {
      useAppStore.getState().applyApprovedChanges('nonexistent');
      expect(useAppStore.getState().metricApprovals).toEqual([]);
    });
  });
});
