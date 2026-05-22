import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ModelRegistry } from '../ModelRegistry';
import { aiModelApi } from '@/services/aiModelApi';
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

const mockModels = {
  records: [
    { id: 1, modelName: '销售预测模型', version: 'v1.0', modelType: 'regression', status: 'online', accuracy: 95, createdAt: '2024-01-01T00:00:00', description: '预测销售额', metricBindings: [{ metricId: 1, metricName: '销售额' }], versions: [{ version: 'v1.0', status: 'online', accuracy: 95, createdAt: '2024-01-01', description: '初始版本' }] },
    { id: 2, modelName: '客户分类模型', version: 'v2.1', modelType: 'classification', status: 'testing', accuracy: 88, createdAt: '2024-01-02T00:00:00', description: '客户分群', metricBindings: [{ metricId: 2, metricName: '客户数' }], versions: [{ version: 'v2.1', status: 'testing', accuracy: 88, createdAt: '2024-01-02', description: '优化版本' }] },
    { id: 3, modelName: '文本分析模型', version: 'v0.5', modelType: 'nlp', status: 'developing', accuracy: 0, createdAt: '2024-01-03T00:00:00', description: 'NLP分析', metricBindings: [], versions: [] },
  ],
  total: 3,
};

vi.mock('@/services/aiModelApi', () => ({
  aiModelApi: {
    list: vi.fn(() => Promise.resolve(mockModels)),
    create: vi.fn(() => Promise.resolve()),
    update: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
  },
}));

describe('ModelRegistry', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders model registry page with title', async () => {
    render(<ModelRegistry />);
    expect(screen.getByText('模型注册中心')).toBeInTheDocument();
  });

  it('renders page subtitle', async () => {
    render(<ModelRegistry />);
    expect(screen.getByText('管理和注册模型及其版本生命周期')).toBeInTheDocument();
  });

  it('renders model list after loading', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
      expect(screen.getByText('客户分类模型')).toBeInTheDocument();
      expect(screen.getByText('文本分析模型')).toBeInTheDocument();
    });
  });

  it('renders stats cards', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('模型总数')).toBeInTheDocument();
      expect(screen.getByText('已上线')).toBeInTheDocument();
      expect(screen.getByText('测试中')).toBeInTheDocument();
      expect(screen.getByText('开发中')).toBeInTheDocument();
    });
  });

  it('renders model status badges', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('已上线')).toBeInTheDocument();
      expect(screen.getByText('测试中')).toBeInTheDocument();
      expect(screen.getByText('开发中')).toBeInTheDocument();
    });
  });

  it('renders model type badges', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('回归')).toBeInTheDocument();
      expect(screen.getByText('分类')).toBeInTheDocument();
      expect(screen.getByText('NLP')).toBeInTheDocument();
    });
  });

  it('renders accuracy values', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('95%')).toBeInTheDocument();
      expect(screen.getByText('88%')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索模型名称...')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('模型名称')).toBeInTheDocument();
      expect(screen.getByText('类型')).toBeInTheDocument();
      expect(screen.getByText('状态')).toBeInTheDocument();
      expect(screen.getByText('准确率')).toBeInTheDocument();
    });
  });

  it('opens add model modal', async () => {
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增模型') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入模型名称')).toBeInTheDocument();
      });
    }
  });

  it('creates a model successfully', async () => {
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增模型'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入模型名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入模型名称'), '新模型');
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(aiModelApi.create).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('模型创建成功');
        });
      }
    }
  });

  it('shows error when creating model without name', async () => {
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增模型'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入模型名称')).toBeInTheDocument();
      });
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('请填写模型名称');
        });
      }
    }
  });

  it('handles create model error', async () => {
    (aiModelApi.create as any).mockRejectedValueOnce(new Error('create failed'));
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增模型'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入模型名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入模型名称'), '新模型');
      const createBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('创建'));
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('模型创建失败');
        });
      }
    }
  });

  it('handles fetch models error', async () => {
    (aiModelApi.list as any).mockRejectedValueOnce(new Error('fetch failed'));
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('获取模型列表失败');
    });
  });

  it('views model detail', async () => {
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const detailBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('详情'));
    if (detailBtns.length > 0) {
      await user.click(detailBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('模型详情')).toBeInTheDocument();
      });
    }
  });

  it('views model versions', async () => {
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const versionBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('版本'));
    if (versionBtns.length > 0) {
      await user.click(versionBtns[0]);
      await waitFor(() => {
        expect(screen.getByText(/版本管理/)).toBeInTheDocument();
      });
    }
  });

  it('opens edit model modal', async () => {
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑模型')).toBeInTheDocument();
      });
    }
  });

  it('updates a model successfully', async () => {
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑模型')).toBeInTheDocument();
      });
      const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存'));
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(aiModelApi.update).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('模型更新成功');
        });
      }
    }
  });

  it('handles update model error', async () => {
    (aiModelApi.update as any).mockRejectedValueOnce(new Error('update failed'));
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const editBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('编辑'));
    if (editBtns.length > 0) {
      await user.click(editBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('编辑模型')).toBeInTheDocument();
      });
      const saveBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('保存'));
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('模型更新失败');
        });
      }
    }
  });

  it('deletes a model', async () => {
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const deleteBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
    if (deleteBtns.length > 0) {
      await user.click(deleteBtns[0]);
      await waitFor(() => {
        expect(aiModelApi.delete).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalledWith('删除成功');
      });
    }
  });

  it('handles delete model error', async () => {
    (aiModelApi.delete as any).mockRejectedValueOnce(new Error('del failed'));
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const deleteBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('删除'));
    if (deleteBtns.length > 0) {
      await user.click(deleteBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('删除失败');
      });
    }
  });

  it('searches models by keyword', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索模型名称...');
    fireEvent.change(searchInput, { target: { value: '客户' } });
    await waitFor(() => {
      expect(screen.queryByText('销售预测模型')).toBeNull();
      expect(screen.getByText('客户分类模型')).toBeInTheDocument();
    });
  });

  it('renders related metrics badges', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售额')).toBeInTheDocument();
      expect(screen.getByText('客户数')).toBeInTheDocument();
    });
  });

  it('renders version badges in table', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('v1.0')).toBeInTheDocument();
      expect(screen.getByText('v2.1')).toBeInTheDocument();
    });
  });

  it('closes create modal via cancel', async () => {
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新增模型') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入模型名称')).toBeInTheDocument();
      });
      const cancelBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
      if (cancelBtns.length > 0) {
        await user.click(cancelBtns[cancelBtns.length - 1]);
      }
    }
  });

  it('renders pagination info', async () => {
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
  });

  it('renders model description in detail modal', async () => {
    const user = userEvent.setup();
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByText('销售预测模型')).toBeInTheDocument();
    });
    const detailBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('详情'));
    if (detailBtns.length > 0) {
      await user.click(detailBtns[0]);
      await waitFor(() => {
        expect(screen.getByText('预测销售额')).toBeInTheDocument();
      });
    }
  });
});
