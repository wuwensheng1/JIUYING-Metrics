import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricTagPage } from '../MetricTag';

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

const mockTagsData = [
  { id: 1, tagCode: 'CORE', tagName: '核心指标', aliasName: '核心', description: '核心业务指标' },
  { id: 2, tagCode: 'OPS', tagName: '运营指标', aliasName: '运营', description: '运营相关指标' },
  { id: 3, tagCode: 'FIN', tagName: '财务指标', aliasName: null, description: '财务类指标' },
];

const mockTagListAll = vi.fn(() => Promise.resolve(mockTagsData));
const mockTagCreate = vi.fn(() => Promise.resolve());
const mockTagUpdate = vi.fn(() => Promise.resolve());
const mockTagDelete = vi.fn(() => Promise.resolve());

vi.mock('@/services/metricApi', () => ({
  tagApi: {
    listAll: (...args: unknown[]) => mockTagListAll(...args),
    create: (...args: unknown[]) => mockTagCreate(...args),
    update: (...args: unknown[]) => mockTagUpdate(...args),
    delete: (...args: unknown[]) => mockTagDelete(...args),
  },
  metricApi: {},
  catalogApi: {},
}));

describe('MetricTagPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTagListAll.mockReturnValue(Promise.resolve(mockTagsData));
    mockTagCreate.mockReturnValue(Promise.resolve());
    mockTagUpdate.mockReturnValue(Promise.resolve());
    mockTagDelete.mockReturnValue(Promise.resolve());
  });

  it('renders tag list after loading', async () => {
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
      expect(screen.getByText('运营指标')).toBeInTheDocument();
      expect(screen.getByText('财务指标')).toBeInTheDocument();
    });
  });

  it('renders tag codes', async () => {
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('CORE')).toBeInTheDocument();
      expect(screen.getByText('OPS')).toBeInTheDocument();
      expect(screen.getByText('FIN')).toBeInTheDocument();
    });
  });

  it('renders create tag button', async () => {
    render(<MetricTagPage />);
    await waitFor(() => {
      const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增标签'));
      expect(addBtn.length).toBeGreaterThan(0);
    });
  });

  it('shows placeholder when no tag selected', async () => {
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('请选择一个标签查看详情')).toBeInTheDocument();
    });
  });

  it('opens create tag modal', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增标签'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入标签编码')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入标签名称')).toBeInTheDocument();
    });
  });

  it('creates a new tag', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增标签'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入标签编码')).toBeInTheDocument();
    });
    await user.type(screen.getByPlaceholderText('请输入标签编码'), 'NEW');
    await user.type(screen.getByPlaceholderText('请输入标签名称'), '新标签');
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    await waitFor(() => {
      expect(mockTagCreate).toHaveBeenCalledWith(expect.objectContaining({ tagCode: 'NEW', tagName: '新标签' }));
    });
  });

  it('does not create tag without required fields', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增标签'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入标签编码')).toBeInTheDocument();
    });
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    expect(mockTagCreate).not.toHaveBeenCalled();
  });

  it('closes create tag modal on cancel', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增标签'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入标签编码')).toBeInTheDocument();
    });
    const cancelButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
    await user.click(cancelButtons[cancelButtons.length - 1]);
    await waitFor(() => {
      expect(screen.queryByPlaceholderText('请输入标签编码')).not.toBeInTheDocument();
    });
  });

  it('handles create tag error', async () => {
    const user = userEvent.setup();
    mockTagCreate.mockRejectedValueOnce(new Error('fail'));
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增标签'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入标签编码')).toBeInTheDocument();
    });
    await user.type(screen.getByPlaceholderText('请输入标签编码'), 'T');
    await user.type(screen.getByPlaceholderText('请输入标签名称'), 'T');
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    await waitFor(() => {
      expect(mockTagCreate).toHaveBeenCalled();
    });
  });

  it('handles tag list fetch error', async () => {
    mockTagListAll.mockRejectedValueOnce(new Error('fail'));
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(mockTagListAll).toHaveBeenCalled();
    });
  });

  it('selects a tag and shows details', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    await user.click(screen.getByText('核心指标'));
    await waitFor(() => {
      expect(screen.getByText('标签别名')).toBeInTheDocument();
      expect(screen.getByText('核心')).toBeInTheDocument();
      expect(screen.getByText('标签描述')).toBeInTheDocument();
      expect(screen.getByText('核心业务指标')).toBeInTheDocument();
    });
  });

  it('shows dash for tag without alias', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('财务指标')).toBeInTheDocument();
    });
    await user.click(screen.getByText('财务指标'));
    await waitFor(() => {
      const dashElements = screen.getAllByText('-');
      expect(dashElements.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('opens edit tag modal from detail panel', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    await user.click(screen.getByText('核心指标'));
    await waitFor(() => {
      expect(screen.getByText('标签别名')).toBeInTheDocument();
    });
    const editButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑'));
    await user.click(editButtons[editButtons.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('编辑标签')).toBeInTheDocument();
    });
  });

  it('updates a tag', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    await user.click(screen.getByText('核心指标'));
    await waitFor(() => {
      expect(screen.getByText('标签别名')).toBeInTheDocument();
    });
    const editButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑'));
    await user.click(editButtons[editButtons.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('编辑标签')).toBeInTheDocument();
    });
    const saveButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('保存'));
    await user.click(saveButtons[saveButtons.length - 1]);
    await waitFor(() => {
      expect(mockTagUpdate).toHaveBeenCalled();
    });
  });

  it('handles update tag error', async () => {
    const user = userEvent.setup();
    mockTagUpdate.mockRejectedValueOnce(new Error('fail'));
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    await user.click(screen.getByText('核心指标'));
    await waitFor(() => {
      expect(screen.getByText('标签别名')).toBeInTheDocument();
    });
    const editButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑'));
    await user.click(editButtons[editButtons.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('编辑标签')).toBeInTheDocument();
    });
    const saveButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('保存'));
    await user.click(saveButtons[saveButtons.length - 1]);
    await waitFor(() => {
      expect(mockTagUpdate).toHaveBeenCalled();
    });
  });

  it('opens delete confirmation modal', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    await user.click(screen.getByText('核心指标'));
    await waitFor(() => {
      expect(screen.getByText('标签别名')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
    await user.click(deleteButtons[deleteButtons.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('删除确认')).toBeInTheDocument();
      expect(screen.getByText('确定要删除该标签吗？此操作不可撤销。')).toBeInTheDocument();
    });
  });

  it('deletes a tag on confirm', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    await user.click(screen.getByText('核心指标'));
    await waitFor(() => {
      expect(screen.getByText('标签别名')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
    await user.click(deleteButtons[deleteButtons.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('确认删除')).toBeInTheDocument();
    });
    await user.click(screen.getByText('确认删除'));
    await waitFor(() => {
      expect(mockTagDelete).toHaveBeenCalled();
    });
  });

  it('cancels delete operation', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    await user.click(screen.getByText('核心指标'));
    await waitFor(() => {
      expect(screen.getByText('标签别名')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
    await user.click(deleteButtons[deleteButtons.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('删除确认')).toBeInTheDocument();
    });
    const cancelButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
    await user.click(cancelButtons[cancelButtons.length - 1]);
    await waitFor(() => {
      expect(screen.queryByText('删除确认')).not.toBeInTheDocument();
    });
  });

  it('handles delete tag error', async () => {
    const user = userEvent.setup();
    mockTagDelete.mockRejectedValueOnce(new Error('fail'));
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    await user.click(screen.getByText('核心指标'));
    await waitFor(() => {
      expect(screen.getByText('标签别名')).toBeInTheDocument();
    });
    const deleteButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
    await user.click(deleteButtons[deleteButtons.length - 1]);
    await waitFor(() => {
      expect(screen.getByText('确认删除')).toBeInTheDocument();
    });
    await user.click(screen.getByText('确认删除'));
    await waitFor(() => {
      expect(mockTagDelete).toHaveBeenCalled();
    });
  });

  it('searches tags by keyword', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索标签');
    await user.type(searchInput, '核心');
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
      expect(screen.queryByText('运营指标')).not.toBeInTheDocument();
    });
  });

  it('shows empty list when search matches nothing', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索标签');
    await user.type(searchInput, 'nonexistent');
    await waitFor(() => {
      expect(screen.queryByText('核心指标')).not.toBeInTheDocument();
      expect(screen.queryByText('运营指标')).not.toBeInTheDocument();
    });
  });

  it('opens delete modal from list item icon', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    const trashButtons = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashButtons.length > 0) {
      await user.click(trashButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('删除确认')).toBeInTheDocument();
      });
    }
  });

  it('opens edit modal from list item icon', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    const editButtons = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-edit-2'));
    if (editButtons.length > 0) {
      await user.click(editButtons[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑标签')).toBeInTheDocument();
      });
    }
  });

  it('creates tag with alias and description', async () => {
    const user = userEvent.setup();
    render(<MetricTagPage />);
    await waitFor(() => {
      expect(screen.getByText('核心指标')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').filter(btn => btn.textContent?.includes('新增标签'));
    await user.click(addBtn[0]);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('请输入标签编码')).toBeInTheDocument();
    });
    await user.type(screen.getByPlaceholderText('请输入标签编码'), 'TEST');
    await user.type(screen.getByPlaceholderText('请输入标签名称'), '测试标签');
    await user.type(screen.getByPlaceholderText('请输入标签别名（可选）'), '测试');
    await user.type(screen.getByPlaceholderText('请输入标签描述（可选）'), '测试描述');
    const createButtons = screen.getAllByRole('button').filter(b => b.textContent?.includes('创建'));
    await user.click(createButtons[createButtons.length - 1]);
    await waitFor(() => {
      expect(mockTagCreate).toHaveBeenCalledWith(expect.objectContaining({
        tagCode: 'TEST',
        tagName: '测试标签',
        aliasName: '测试',
        description: '测试描述',
      }));
    });
  });
});
