import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dimension } from '../Dimension';
import { dimensionApi } from '@/services/metricApi';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => vi.fn(), useSearchParams: () => [new URLSearchParams()] };
});
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: 1, username: 'admin', role: 'admin', permissions: ['*'] },
    token: 'test-token', isAuthenticated: true, login: vi.fn(), logout: vi.fn(), updateToken: vi.fn(), updateUser: vi.fn(),
  })),
  usePermission: vi.fn(() => ({
    hasPermission: vi.fn(() => true), hasAnyPermission: vi.fn(() => true), hasAllPermissions: vi.fn(() => true), hasRole: vi.fn(() => true), isAdmin: true,
  })),
  PermissionGuard: ({ children }: any) => children,
}));
vi.mock('@/stores/appStore', () => ({
  useAppStore: vi.fn(() => ({ sidebarCollapsed: false, toggleSidebar: vi.fn() })),
}));

const mockDimensionTree = [
  { id: 1, dimensionName: '组织维度', dimensionCode: 'org', description: '组织架构维度', parentId: null, sortOrder: 1, children: [
    { id: 11, dimensionName: '总公司', dimensionCode: 'hq', description: '', parentId: 1, sortOrder: 1, children: [] },
    { id: 12, dimensionName: '分公司', dimensionCode: 'branch', description: '', parentId: 1, sortOrder: 2, children: [] },
  ]},
  { id: 2, dimensionName: '时间维度', dimensionCode: 'time', description: '时间周期维度', parentId: null, sortOrder: 2, children: [
    { id: 21, dimensionName: '月度', dimensionCode: 'month', description: '', parentId: 2, sortOrder: 1, children: [] },
  ]},
  { id: 3, dimensionName: '业务域维度', dimensionCode: 'biz', description: '业务域维度', parentId: null, sortOrder: 3, children: [] },
];

const mockTreeFn = vi.fn(() => Promise.resolve(mockDimensionTree));
const mockCreateFn = vi.fn(() => Promise.resolve());
const mockDeleteFn = vi.fn(() => Promise.resolve());

vi.mock('@/services/metricApi', () => ({
  dimensionApi: {
    tree: (...args: any[]) => mockTreeFn(...args),
    create: (...args: any[]) => mockCreateFn(...args),
    delete: (...args: any[]) => mockDeleteFn(...args),
  },
  DimensionDTO: undefined,
}));

describe('Dimension', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTreeFn.mockResolvedValue(mockDimensionTree);
    mockCreateFn.mockResolvedValue(undefined);
    mockDeleteFn.mockResolvedValue(undefined);
  });

  it('renders dimension management page with title', async () => {
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('指标维度管理')).toBeInTheDocument();
    });
  });

  it('renders dimension count badge', async () => {
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('3 个维度')).toBeInTheDocument();
    });
  });

  it('renders add dimension button', async () => {
    render(<Dimension />);
    await waitFor(() => {
      const addBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增维度'));
      expect(addBtns.length).toBeGreaterThan(0);
    });
  });

  it('renders import button', async () => {
    render(<Dimension />);
    await waitFor(() => {
      const importBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('导入'));
      expect(importBtns.length).toBeGreaterThan(0);
    });
  });

  it('renders system dimensions section', async () => {
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getAllByText('系统维度').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders business dimensions section', async () => {
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getAllByText('业务维度').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders custom dimensions section', async () => {
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getAllByText('自定义维度').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders custom dimension names from API', async () => {
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getAllByText('组织维度').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('时间维度').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('业务域维度').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders custom dimension codes', async () => {
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('org')).toBeInTheDocument();
      expect(screen.getByText('time')).toBeInTheDocument();
      expect(screen.getByText('biz')).toBeInTheDocument();
    });
  });

  it('renders custom dimension descriptions', async () => {
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('组织架构维度')).toBeInTheDocument();
      expect(screen.getByText('时间周期维度')).toBeInTheDocument();
    });
  });

  it('opens add dimension modal when clicking add button', async () => {
    const user = userEvent.setup();
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('指标维度管理')).toBeInTheDocument();
    });
    const addBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增维度'));
    expect(addBtns.length).toBeGreaterThan(0);
    await user.click(addBtns[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入名称')).toBeInTheDocument();
    });
  });

  it('renders form fields in add dimension modal', async () => {
    const user = userEvent.setup();
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('指标维度管理')).toBeInTheDocument();
    });
    const addBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增维度'));
    await user.click(addBtns[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入名称')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入编码')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入描述')).toBeInTheDocument();
    });
  });

  it('renders cancel and submit buttons in modal', async () => {
    const user = userEvent.setup();
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('指标维度管理')).toBeInTheDocument();
    });
    const addBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增维度'));
    await user.click(addBtns[0]);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
      expect(screen.getByText('添加')).toBeInTheDocument();
    });
  });

  it('clicks cancel in modal closes modal', async () => {
    const user = userEvent.setup();
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('指标维度管理')).toBeInTheDocument();
    });
    const addBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增维度'));
    await user.click(addBtns[0]);
    await waitFor(() => {
      expect(screen.getByText('取消')).toBeInTheDocument();
    });
    const cancelBtns = screen.getAllByRole('button').filter(b => b.textContent === '取消');
    await user.click(cancelBtns[0]);
  });

  it('handles dimensionApi.tree error gracefully', async () => {
    mockTreeFn.mockRejectedValueOnce(new Error('Network error'));
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('指标维度管理')).toBeInTheDocument();
    });
  });

  it('renders dimension detail panel', async () => {
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('维度详情')).toBeInTheDocument();
    });
  });

  it('renders empty detail panel when no dimension is selected', async () => {
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('请选择一个维度查看详情')).toBeInTheDocument();
    });
  });

  it('renders dimension values when a dimension is selected', async () => {
    const user = userEvent.setup();
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('组织维度')).toBeInTheDocument();
    });
    const orgDim = screen.getAllByText('组织维度');
    await user.click(orgDim[0]);
    await waitFor(() => {
      expect(screen.getByText('总公司')).toBeInTheDocument();
      expect(screen.getByText('分公司')).toBeInTheDocument();
    });
  });

  it('renders add value button when dimension is selected', async () => {
    const user = userEvent.setup();
    render(<Dimension />);
    await waitFor(() => {
      expect(screen.getByText('组织维度')).toBeInTheDocument();
    });
    const orgDim = screen.getAllByText('组织维度');
    await user.click(orgDim[0]);
    await waitFor(() => {
      const addValueBtns = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('添加值'));
      expect(addValueBtns.length).toBeGreaterThan(0);
    });
  });
});
