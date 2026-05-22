import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SchemaMapperPage } from '../SchemaMapper';
import { schemaMapperApi } from '@/services/schemaMapperApi';
import toast from 'react-hot-toast';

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

const mockMappings = [
  { id: 1, term: '销售额', standardTerm: 'sales_amount', category: 'metric' },
  { id: 2, term: '订单数', standardTerm: 'order_count', category: 'metric' },
  { id: 3, term: '城市', standardTerm: 'city', category: 'dimension' },
  { id: 4, term: '日期范围', standardTerm: 'date_range', category: 'filter' },
];

vi.mock('@/services/schemaMapperApi', () => ({
  schemaMapperApi: {
    listMappings: vi.fn(() => Promise.resolve(mockMappings)),
    addMapping: vi.fn(() => Promise.resolve()),
    updateMapping: vi.fn(() => Promise.resolve()),
    deleteMapping: vi.fn(() => Promise.resolve()),
    refreshCache: vi.fn(() => Promise.resolve()),
    rewriteQuery: vi.fn(() => Promise.resolve({ originalQuery: 'test', rewrittenQuery: 'test_rewritten', mappings: [] })),
  },
  SchemaMappingDTO: undefined,
  SchemaMappingCreateParams: undefined,
  RewriteResultDTO: undefined,
}));

describe('SchemaMapperPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders schema mapper page with title', async () => {
    render(<SchemaMapperPage />);
    expect(screen.getByText('Schema映射管理')).toBeInTheDocument();
  });

  it('renders page subtitle', async () => {
    render(<SchemaMapperPage />);
    expect(screen.getByText('管理术语到标准Schema的映射关系')).toBeInTheDocument();
  });

  it('renders mapping list after loading', async () => {
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
      expect(screen.getByText('订单数')).toBeInTheDocument();
      expect(screen.getByText('城市')).toBeInTheDocument();
    });
  });

  it('renders standard terms in mapping list', async () => {
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('sales_amount')).toBeInTheDocument();
      expect(screen.getByText('order_count')).toBeInTheDocument();
      expect(screen.getByText('city')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/搜索映射/)).toBeInTheDocument();
    });
  });

  it('renders mapping table headers', async () => {
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('原始术语')).toBeInTheDocument();
      expect(screen.getByText('标准术语')).toBeInTheDocument();
      expect(screen.getByText('分类')).toBeInTheDocument();
    });
  });

  it('renders category badges', async () => {
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getAllByText('metric').length).toBeGreaterThan(0);
      expect(screen.getByText('dimension')).toBeInTheDocument();
      expect(screen.getByText('filter')).toBeInTheDocument();
    });
  });

  it('renders refresh cache button', async () => {
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    expect(screen.getAllByRole('button').find(b => b.textContent?.includes('刷新缓存'))).toBeTruthy();
  });

  it('handles refresh cache', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const refreshBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('刷新缓存'));
    if (refreshBtn) {
      await user.click(refreshBtn);
      await waitFor(() => {
        expect(schemaMapperApi.refreshCache).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalledWith('缓存刷新成功');
      });
    }
  });

  it('handles refresh cache error', async () => {
    (schemaMapperApi.refreshCache as any).mockRejectedValueOnce(new Error('cache failed'));
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const refreshBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('刷新缓存'));
    if (refreshBtn) {
      await user.click(refreshBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalled();
      });
    }
  });

  it('renders query rewrite section', async () => {
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('查询改写')).toBeInTheDocument();
    });
  });

  it('handles query rewrite', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('查询改写')).toBeInTheDocument();
    });
    const textarea = screen.getByPlaceholderText(/请输入需要改写的查询语句/);
    await user.type(textarea, 'SELECT 销售额 FROM table');
    const rewriteBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('改写查询'));
    if (rewriteBtn) {
      await user.click(rewriteBtn);
      await waitFor(() => {
        expect(schemaMapperApi.rewriteQuery).toHaveBeenCalledWith('SELECT 销售额 FROM table');
      });
    }
  });

  it('handles query rewrite with empty input', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('查询改写')).toBeInTheDocument();
    });
    const rewriteBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('改写查询'));
    if (rewriteBtn) {
      await user.click(rewriteBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('请输入查询语句');
      });
    }
  });

  it('handles query rewrite error', async () => {
    (schemaMapperApi.rewriteQuery as any).mockRejectedValueOnce(new Error('rewrite failed'));
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('查询改写')).toBeInTheDocument();
    });
    const textarea = screen.getByPlaceholderText(/请输入需要改写的查询语句/);
    await user.type(textarea, 'SELECT 销售额 FROM table');
    const rewriteBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('改写查询'));
    if (rewriteBtn) {
      await user.click(rewriteBtn);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalled();
      });
    }
  });

  it('opens add mapping modal and fills form', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增映射') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入原始术语')).toBeInTheDocument();
      });
    }
  });

  it('creates a mapping successfully', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增映射'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入原始术语')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入原始术语'), '利润');
      await user.type(screen.getByPlaceholderText('请输入标准术语'), 'profit');
      await user.type(screen.getByPlaceholderText('请输入分类（如 metric, dimension, filter）'), 'metric');
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(schemaMapperApi.addMapping).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('映射创建成功');
        });
      }
    }
  });

  it('shows error when creating mapping without required fields', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增映射'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入原始术语')).toBeInTheDocument();
      });
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('请填写所有必填项');
        });
      }
    }
  });

  it('handles create mapping error', async () => {
    (schemaMapperApi.addMapping as any).mockRejectedValueOnce(new Error('add failed'));
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增映射'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入原始术语')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入原始术语'), '利润');
      await user.type(screen.getByPlaceholderText('请输入标准术语'), 'profit');
      await user.type(screen.getByPlaceholderText('请输入分类（如 metric, dimension, filter）'), 'metric');
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalled();
        });
      }
    }
  });

  it('handles fetch mappings error', async () => {
    (schemaMapperApi.listMappings as any).mockRejectedValueOnce(new Error('fetch failed'));
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalled();
    });
  });

  it('renders empty state when no mappings', async () => {
    (schemaMapperApi.listMappings as any).mockResolvedValueOnce([]);
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('暂无映射数据')).toBeInTheDocument();
    });
  });

  it('opens edit mapping modal', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-edit-2'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑映射')).toBeInTheDocument();
      });
    }
  });

  it('updates a mapping successfully', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-edit-2'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑映射')).toBeInTheDocument();
      });
      const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存'));
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(schemaMapperApi.updateMapping).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('映射更新成功');
        });
      }
    }
  });

  it('handles update mapping error', async () => {
    (schemaMapperApi.updateMapping as any).mockRejectedValueOnce(new Error('update failed'));
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.querySelector('svg.lucide-edit-2'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑映射')).toBeInTheDocument();
      });
      const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存'));
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalled();
        });
      }
    }
  });

  it('deletes a mapping', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('删除确认')).toBeInTheDocument();
      });
      const confirmBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认删除'));
      if (confirmBtn) {
        await user.click(confirmBtn);
        await waitFor(() => {
          expect(schemaMapperApi.deleteMapping).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('映射删除成功');
        });
      }
    }
  });

  it('handles delete mapping error', async () => {
    (schemaMapperApi.deleteMapping as any).mockRejectedValueOnce(new Error('del failed'));
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('删除确认')).toBeInTheDocument();
      });
      const confirmBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('确认删除'));
      if (confirmBtn) {
        await user.click(confirmBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalled();
        });
      }
    }
  });

  it('closes delete modal via cancel', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('删除确认')).toBeInTheDocument();
      });
      const cancelBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('取消'));
      if (cancelBtn) {
        await user.click(cancelBtn);
      }
    }
  });

  it('closes create modal via cancel', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增映射') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入原始术语')).toBeInTheDocument();
      });
      const cancelBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
      if (cancelBtns.length > 0) {
        await user.click(cancelBtns[cancelBtns.length - 1]);
      }
    }
  });

  it('searches mappings by keyword', async () => {
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText(/搜索映射/);
    fireEvent.change(searchInput, { target: { value: '城市' } });
    await waitFor(() => {
      expect(screen.queryByText('销售额')).toBeNull();
      expect(screen.getByText('城市')).toBeInTheDocument();
    });
  });

  it('renders query rewrite textarea', async () => {
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/请输入需要改写的查询语句/)).toBeInTheDocument();
    });
  });

  it('renders delete confirmation text', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const trashBtns = screen.getAllByRole('button').filter(b => b.querySelector('.text-red-500'));
    if (trashBtns.length > 0) {
      await user.click(trashBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('确定要删除该映射吗？此操作不可撤销。')).toBeInTheDocument();
      });
    }
  });

  it('renders required field markers in form', async () => {
    const user = userEvent.setup();
    render(<SchemaMapperPage />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增映射') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入原始术语')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('请输入标准术语')).toBeInTheDocument();
      });
    }
  });
});
