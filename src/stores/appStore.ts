import { create } from 'zustand';
import { AtomicMetric, DerivedMetric, MetricTag, DataSourceDTO, ScheduleTask } from '@/types';

export interface MetricApprovalRecord {
  id: string;
  metricCode: string;
  metricName: string;
  metricId?: number;
  metricType: 'atomic' | 'derived';
  action: 'create' | 'update' | 'delete';
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  reason: string;
  approvalType: 'normal' | 'urgent';
  submittedBy: string;
  submittedAt: string;
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  changes: { field: string; oldValue?: unknown; newValue?: unknown }[];
  oldData?: Record<string, unknown>;
  newData?: Record<string, unknown>;
}

interface AppState {
  sidebarCollapsed: boolean;
  atomicMetrics: AtomicMetric[];
  derivedMetrics: DerivedMetric[];
  tags: MetricTag[];
  dataSources: DataSourceDTO[];
  tasks: ScheduleTask[];
  metricApprovals: MetricApprovalRecord[];

  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  
  setAtomicMetrics: (metrics: AtomicMetric[]) => void;
  addAtomicMetric: (metric: AtomicMetric) => void;
  updateAtomicMetric: (id: number, metric: Partial<AtomicMetric>) => void;
  deleteAtomicMetric: (id: number) => void;

  setDerivedMetrics: (metrics: DerivedMetric[]) => void;
  addDerivedMetric: (metric: DerivedMetric) => void;
  updateDerivedMetric: (id: number, metric: Partial<DerivedMetric>) => void;
  deleteDerivedMetric: (id: number) => void;

  setTags: (tags: MetricTag[]) => void;
  addTag: (tag: MetricTag) => void;
  updateTag: (id: number, tag: Partial<MetricTag>) => void;
  deleteTag: (id: number) => void;

  setDataSources: (sources: DataSourceDTO[]) => void;
  addDataSource: (source: DataSourceDTO) => void;
  updateDataSource: (id: number, source: Partial<DataSourceDTO>) => void;
  deleteDataSource: (id: number) => void;

  setTasks: (tasks: ScheduleTask[]) => void;
  addTask: (task: ScheduleTask) => void;
  updateTask: (id: number, task: Partial<ScheduleTask>) => void;
  deleteTask: (id: number) => void;

  setMetricApprovals: (approvals: MetricApprovalRecord[]) => void;
  addMetricApproval: (approval: MetricApprovalRecord) => void;
  updateMetricApproval: (id: string, approval: Partial<MetricApprovalRecord>) => void;
  getMyPendingApprovals: () => MetricApprovalRecord[];
  hasPendingApproval: (metricCode: string, metricType: 'atomic' | 'derived') => boolean;
  getPendingApprovalForMetric: (metricCode: string, metricType: 'atomic' | 'derived') => MetricApprovalRecord | undefined;
  applyApprovedChanges: (approvalId: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  sidebarCollapsed: false,

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

  atomicMetrics: [],

  setAtomicMetrics: (metrics) => set({ atomicMetrics: metrics }),
  addAtomicMetric: (metric) => set((state) => ({ atomicMetrics: [...state.atomicMetrics, metric] })),
  updateAtomicMetric: (id, metric) =>
    set((state) => ({
      atomicMetrics: state.atomicMetrics.map((m) => (m.id === id ? { ...m, ...metric } : m)),
    })),
  deleteAtomicMetric: (id) =>
    set((state) => ({ atomicMetrics: state.atomicMetrics.filter((m) => m.id !== id) })),

  derivedMetrics: [],

  setDerivedMetrics: (metrics) => set({ derivedMetrics: metrics }),
  addDerivedMetric: (metric) => set((state) => ({ derivedMetrics: [...state.derivedMetrics, metric] })),
  updateDerivedMetric: (id, metric) =>
    set((state) => ({
      derivedMetrics: state.derivedMetrics.map((m) => (m.id === id ? { ...m, ...metric } : m)),
    })),
  deleteDerivedMetric: (id) =>
    set((state) => ({ derivedMetrics: state.derivedMetrics.filter((m) => m.id !== id) })),

  tags: [],

  setTags: (tags) => set({ tags }),
  addTag: (tag) => set((state) => ({ tags: [...state.tags, tag] })),
  updateTag: (id, tag) =>
    set((state) => ({
      tags: state.tags.map((t) => (t.id === id ? { ...t, ...tag } : t)),
    })),
  deleteTag: (id) => set((state) => ({ tags: state.tags.filter((t) => t.id !== id) })),

  dataSources: [],

  setDataSources: (sources) => set({ dataSources: sources }),
  addDataSource: (source) => set((state) => ({ dataSources: [...state.dataSources, source] })),
  updateDataSource: (id, source) =>
    set((state) => ({
      dataSources: state.dataSources.map((s) => (s.id === id ? { ...s, ...source } : s)),
    })),
  deleteDataSource: (id) =>
    set((state) => ({ dataSources: state.dataSources.filter((s) => s.id !== id) })),

  tasks: [],

  setTasks: (tasks) => set({ tasks }),
  addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),
  updateTask: (id, task) =>
    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...task } : t)),
    })),
  deleteTask: (id) => set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),

  metricApprovals: [],

  setMetricApprovals: (approvals) => set({ metricApprovals: approvals }),
  addMetricApproval: (approval) =>
    set((state) => ({ metricApprovals: [...state.metricApprovals, approval] })),
  updateMetricApproval: (id, approvalUpdate) =>
    set((state) => ({
      metricApprovals: state.metricApprovals.map((a) =>
        a.id === id ? { ...a, ...approvalUpdate } : a
      ),
    })),
  getMyPendingApprovals: () => {
    return get().metricApprovals.filter((a) => a.status === 'pending');
  },
  hasPendingApproval: (metricCode, metricType) => {
    return get().metricApprovals.some(
      (a) => a.status === 'pending' && a.metricCode === metricCode && a.metricType === metricType
    );
  },
  getPendingApprovalForMetric: (metricCode, metricType) => {
    return get().metricApprovals.find(
      (a) => a.status === 'pending' && a.metricCode === metricCode && a.metricType === metricType
    );
  },
  applyApprovedChanges: (approvalId) => {
    set((state) => {
      const approval = state.metricApprovals.find((a) => a.id === approvalId);
      if (!approval || approval.status !== 'pending' || !approval.newData) {
        return state;
      }

      if (approval.metricType === 'atomic') {
        if (approval.action === 'create') {
          const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
          const newId = Math.max(...state.atomicMetrics.map((m) => m.id)) + 1;
          const newMetric = { ...approval.newData, id: newId, createdAt: now, updatedAt: now };
          return {
            atomicMetrics: [...state.atomicMetrics, newMetric as AtomicMetric],
            metricApprovals: state.metricApprovals.map((a) =>
              a.id === approvalId ? { ...a, status: 'approved' as const, approvedAt: new Date().toISOString() } : a
            ),
          };
        } else if (approval.action === 'update') {
          return {
            atomicMetrics: state.atomicMetrics.map((m) =>
              m.metricCode === approval.metricCode
                ? { ...m, ...approval.newData, updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 19) }
                : m
            ),
            metricApprovals: state.metricApprovals.map((a) =>
              a.id === approvalId ? { ...a, status: 'approved' as const, approvedAt: new Date().toISOString() } : a
            ),
          };
        } else if (approval.action === 'delete') {
          return {
            atomicMetrics: state.atomicMetrics.filter((m) => m.metricCode !== approval.metricCode),
            metricApprovals: state.metricApprovals.map((a) =>
              a.id === approvalId ? { ...a, status: 'approved' as const, approvedAt: new Date().toISOString() } : a
            ),
          };
        }
      } else if (approval.metricType === 'derived') {
        if (approval.action === 'create') {
          const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
          const newId = Math.max(...state.derivedMetrics.map((m) => m.id)) + 1;
          const newMetric = { ...approval.newData, id: newId, createdAt: now, updatedAt: now };
          return {
            derivedMetrics: [...state.derivedMetrics, newMetric as DerivedMetric],
            metricApprovals: state.metricApprovals.map((a) =>
              a.id === approvalId ? { ...a, status: 'approved' as const, approvedAt: new Date().toISOString() } : a
            ),
          };
        } else if (approval.action === 'update') {
          return {
            derivedMetrics: state.derivedMetrics.map((m) =>
              m.metricCode === approval.metricCode
                ? { ...m, ...approval.newData, updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 19) }
                : m
            ),
            metricApprovals: state.metricApprovals.map((a) =>
              a.id === approvalId ? { ...a, status: 'approved' as const, approvedAt: new Date().toISOString() } : a
            ),
          };
        } else if (approval.action === 'delete') {
          return {
            derivedMetrics: state.derivedMetrics.filter((m) => m.metricCode !== approval.metricCode),
            metricApprovals: state.metricApprovals.map((a) =>
              a.id === approvalId ? { ...a, status: 'approved' as const, approvedAt: new Date().toISOString() } : a
            ),
          };
        }
      }

      return {
        metricApprovals: state.metricApprovals.map((a) =>
          a.id === approvalId ? { ...a, status: 'approved' as const, approvedAt: new Date().toISOString() } : a
        ),
      };
    });
  },
}));
