import { create } from 'zustand';
import { ApprovalRecord, ApprovalHistory, ApprovalStatus, ApprovalType, ApprovalLevel } from '@/services/approvalService';

interface ApprovalFilters {
  status: ApprovalStatus[];
  type: ApprovalType[];
  currentLevel?: ApprovalLevel;
  keyword: string;
}

interface ApprovalState {
  approvalList: ApprovalRecord[];
  selectedApproval: ApprovalRecord | null;
  approvalHistory: ApprovalHistory[];
  filters: ApprovalFilters;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
  };
  loading: boolean;
  detailLoading: boolean;
  historyLoading: boolean;
  operationLoading: boolean;
  error: string | null;

  setApprovalList: (list: ApprovalRecord[], total?: number) => void;
  setSelectedApproval: (approval: ApprovalRecord | null) => void;
  setApprovalHistory: (history: ApprovalHistory[]) => void;
  setFilters: (filters: Partial<ApprovalFilters>) => void;
  setPagination: (pagination: Partial<{ page: number; pageSize: number; total: number }>) => void;
  setLoading: (loading: boolean) => void;
  setDetailLoading: (loading: boolean) => void;
  setHistoryLoading: (loading: boolean) => void;
  setOperationLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateApprovalStatus: (approvalId: string, status: ApprovalStatus) => void;
  clearAll: () => void;
}

const STORAGE_KEY = 'approval_data';

const defaultFilters: ApprovalFilters = {
  status: [],
  type: [],
  keyword: '',
};

const defaultPagination = {
  page: 1,
  pageSize: 10,
  total: 0,
};

export const useApprovalStore = create<ApprovalState>((set, get) => {
  const loadFromStorage = (): Partial<{ filters: ApprovalFilters; pagination: typeof defaultPagination }> => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          filters: parsed.filters || defaultFilters,
          pagination: parsed.pagination || defaultPagination,
        };
      }
    } catch (e: unknown) {
      console.error('Failed to load approval data from storage', e);
    }
    return {};
  };

  const initialState = loadFromStorage();

  return {
    approvalList: [],
    selectedApproval: null,
    approvalHistory: [],
    filters: initialState.filters || defaultFilters,
    pagination: initialState.pagination || defaultPagination,
    loading: false,
    detailLoading: false,
    historyLoading: false,
    operationLoading: false,
    error: null,

    setApprovalList: (list, total) => {
      set({ approvalList: list });
      if (total !== undefined) {
        set((state) => ({
          pagination: { ...state.pagination, total },
        }));
      }
      saveToStorage({ approvalList: list });
    },

    setSelectedApproval: (approval) => {
      set({ selectedApproval: approval });
      if (approval) {
        saveToStorage({ selectedApproval: approval });
      }
    },

    setApprovalHistory: (history) => {
      set({ approvalHistory: history });
    },

    setFilters: (filters) => {
      set((state) => {
        const newFilters = {
          ...state.filters,
          ...filters,
        };
        saveToStorage({ filters: newFilters });
        return { filters: newFilters };
      });
    },

    setPagination: (pagination) => {
      set((state) => {
        const newPagination = { ...state.pagination, ...pagination };
        saveToStorage({ pagination: newPagination });
        return { pagination: newPagination };
      });
    },

    setLoading: (loading) => set({ loading }),

    setDetailLoading: (loading) => set({ detailLoading: loading }),

    setHistoryLoading: (loading) => set({ historyLoading: loading }),

    setOperationLoading: (loading) => set({ operationLoading: loading }),

    setError: (error) => set({ error }),

    updateApprovalStatus: (approvalId, status) => {
      set((state) => {
        const updatedList = state.approvalList.map((approval) =>
          approval.id === approvalId ? { ...approval, status } : approval
        );
        
        const updatedSelected =
          state.selectedApproval?.id === approvalId
            ? { ...state.selectedApproval, status }
            : state.selectedApproval;

        saveToStorage({ 
          approvalList: updatedList,
          selectedApproval: updatedSelected 
        });

        return {
          approvalList: updatedList,
          selectedApproval: updatedSelected,
        };
      });
    },

    clearAll: () => {
      set({
        approvalList: [],
        selectedApproval: null,
        approvalHistory: [],
        filters: defaultFilters,
        pagination: defaultPagination,
        loading: false,
        detailLoading: false,
        historyLoading: false,
        operationLoading: false,
        error: null,
      });
      localStorage.removeItem(STORAGE_KEY);
    },
  };
});

function saveToStorage(data: Record<string, any>) {
  try {
    const current = localStorage.getItem(STORAGE_KEY);
    const currentData = current ? JSON.parse(current) : {};
    const { approvalList, selectedApproval, filters, pagination } = data;

    const newData: Record<string, any> = { ...currentData };

    if (approvalList !== undefined) {
      newData.approvalList = approvalList;
    }
    if (selectedApproval !== undefined) {
      newData.selectedApproval = selectedApproval;
    }
    if (filters !== undefined) {
      newData.filters = filters;
    }
    if (pagination !== undefined) {
      newData.pagination = pagination;
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
  } catch (e: unknown) {
    console.error('Failed to save approval data to storage', e);
  }
}
