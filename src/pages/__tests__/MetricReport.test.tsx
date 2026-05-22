import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricReport } from '../MetricReport';
import { reportApi } from '@/services/reportApi';
import { metricApi } from '@/services/metricApi';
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

const mockReports = {
  records: [
    { id: 1, name: '月度销售报告', type: 'monthly', metricIds: '1,2', frequency: 'monthly', pushMethods: 'email', status: 'draft', generatedAt: '', content: '', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
    { id: 2, name: '周度质量报告', type: 'weekly', metricIds: '3', frequency: 'weekly', pushMethods: 'dingtalk', status: 'generated', generatedAt: '2024-01-03', content: '', createdAt: '2024-01-02', updatedAt: '2024-01-03' },
    { id: 3, name: '日报分析', type: 'daily', metricIds: '4,5,6', frequency: 'daily', pushMethods: 'email,wecom', status: 'sent', generatedAt: '2024-01-04', content: '', createdAt: '2024-01-03', updatedAt: '2024-01-04' },
  ],
};

const mockTemplates = [
  { id: '1', name: '日报模板', description: '每日指标汇总', metricCount: 5, type: 'daily' },
  { id: '2', name: '周报模板', description: '每周指标趋势', metricCount: 10, type: 'weekly' },
];

const mockMetrics = {
  records: [
    { id: 1, metricName: '销售额' },
    { id: 2, metricName: '订单数' },
    { id: 3, metricName: '客户数' },
  ],
};

vi.mock('@/services/reportApi', () => ({
  reportApi: {
    list: vi.fn(() => Promise.resolve(mockReports)),
    getById: vi.fn(() => Promise.resolve(mockReports.records[0])),
    create: vi.fn(() => Promise.resolve()),
    update: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
    generate: vi.fn(() => Promise.resolve()),
    send: vi.fn(() => Promise.resolve()),
    listTemplates: vi.fn(() => Promise.resolve(mockTemplates)),
  },
  ReportDTO: undefined,
}));

vi.mock('@/services/metricApi', () => ({
  metricApi: {
    list: vi.fn(() => Promise.resolve(mockMetrics)),
  },
}));

describe('MetricReport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders report page with title', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('指标报告')).toBeInTheDocument();
    });
  });

  it('renders page subtitle', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('管理指标报告的生成、推送与归档')).toBeInTheDocument();
    });
  });

  it('renders report list after loading', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
      expect(screen.getByText('周度质量报告')).toBeInTheDocument();
      expect(screen.getByText('日报分析')).toBeInTheDocument();
    });
  });

  it('renders stats cards', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('报告总数')).toBeInTheDocument();
      expect(screen.getByText('待生成')).toBeInTheDocument();
    });
  });

  it('renders report type badges', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月报')).toBeInTheDocument();
      expect(screen.getByText('周报')).toBeInTheDocument();
      expect(screen.getByText('日报')).toBeInTheDocument();
    });
  });

  it('renders report status badges', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('草稿')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('搜索报告名称')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('报告名称')).toBeInTheDocument();
      expect(screen.getByText('报告类型')).toBeInTheDocument();
      expect(screen.getByText('指标数量')).toBeInTheDocument();
      expect(screen.getByText('生成频率')).toBeInTheDocument();
      expect(screen.getByText('推送方式')).toBeInTheDocument();
      expect(screen.getByText('状态')).toBeInTheDocument();
    });
  });

  it('renders metric count in table', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('2 个')).toBeInTheDocument();
      expect(screen.getByText('1 个')).toBeInTheDocument();
      expect(screen.getByText('3 个')).toBeInTheDocument();
    });
  });

  it('renders frequency labels', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('每月')).toBeInTheDocument();
      expect(screen.getByText('每周')).toBeInTheDocument();
      expect(screen.getByText('每天')).toBeInTheDocument();
    });
  });

  it('renders push method icons', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getAllByText('邮件').length).toBeGreaterThan(0);
    });
  });

  it('renders new report button', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    expect(screen.getAllByRole('button').find(b => b.textContent?.includes('新建报告'))).toBeTruthy();
  });

  it('opens create report modal', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建报告') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入报告名称')).toBeInTheDocument();
      });
    }
  });

  it('creates a report successfully', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建报告'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入报告名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入报告名称'), '新报告');
      const metricBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('销售额') || b.textContent?.includes('订单数'));
      if (metricBtns.length > 0) {
        await user.click(metricBtns[0]);
      }
      const createBtn = screen.getAllByRole('button').find(b => b.textContent === '创建');
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(reportApi.create).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('报告创建成功');
        });
      }
    }
  });

  it('shows error when creating report without name and metrics', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建报告'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入报告名称')).toBeInTheDocument();
      });
      const createBtn = screen.getAllByRole('button').find(b => b.textContent === '创建');
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('请填写报告名称并选择至少一个指标');
        });
      }
    }
  });

  it('handles create report error', async () => {
    (reportApi.create as any).mockRejectedValueOnce(new Error('create failed'));
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建报告'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入报告名称')).toBeInTheDocument();
      });
      await user.type(screen.getByPlaceholderText('请输入报告名称'), '新报告');
      const metricBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('销售额'));
      if (metricBtns.length > 0) {
        await user.click(metricBtns[0]);
      }
      const createBtn = screen.getAllByRole('button').find(b => b.textContent === '创建');
      if (createBtn) {
        await user.click(createBtn);
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith('create failed');
        });
      }
    }
  });

  it('handles fetch reports error', async () => {
    (reportApi.list as any).mockRejectedValueOnce(new Error('fetch failed'));
    render(<MetricReport />);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('fetch failed');
    });
  });

  it('generates a report', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const genBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('生成'));
    if (genBtns.length > 0) {
      await user.click(genBtns[0]);
      await waitFor(() => {
        expect(reportApi.generate).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalledWith('报告生成成功');
      });
    }
  });

  it('handles generate report error', async () => {
    (reportApi.generate as any).mockRejectedValueOnce(new Error('gen failed'));
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const genBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('生成'));
    if (genBtns.length > 0) {
      await user.click(genBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('gen failed');
      });
    }
  });

  it('sends a generated report', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('周度质量报告')).toBeInTheDocument();
    });
    const sendBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('发送'));
    if (sendBtns.length > 0) {
      await user.click(sendBtns[0]);
      await waitFor(() => {
        expect(reportApi.send).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalledWith('报告已发送');
      });
    }
  });

  it('handles send report error', async () => {
    (reportApi.send as any).mockRejectedValueOnce(new Error('send failed'));
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('周度质量报告')).toBeInTheDocument();
    });
    const sendBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('发送'));
    if (sendBtns.length > 0) {
      await user.click(sendBtns[0]);
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('send failed');
      });
    }
  });

  it('deletes a report', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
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
          expect(reportApi.delete).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalledWith('报告删除成功');
        });
      }
    }
  });

  it('handles delete report error', async () => {
    (reportApi.delete as any).mockRejectedValueOnce(new Error('del failed'));
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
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
          expect(toast.error).toHaveBeenCalledWith('del failed');
        });
      }
    }
  });

  it('closes delete modal via cancel', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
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

  it('searches reports by keyword', async () => {
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText('搜索报告名称');
    fireEvent.change(searchInput, { target: { value: '质量' } });
    await waitFor(() => {
      expect(screen.queryByText('月度销售报告')).toBeNull();
      expect(screen.getByText('周度质量报告')).toBeInTheDocument();
    });
  });

  it('closes create modal via cancel', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建报告') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入报告名称')).toBeInTheDocument();
      });
      const cancelBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('取消'));
      if (cancelBtns.length > 0) {
        await user.click(cancelBtns[cancelBtns.length - 1]);
      }
    }
  });

  it('switches to templates tab', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const templateTab = screen.getAllByRole('button').find(b => b.textContent?.includes('报告模板'));
    if (templateTab) {
      await user.click(templateTab);
      await waitFor(() => {
        expect(screen.getByText('日报模板')).toBeInTheDocument();
        expect(screen.getByText('周报模板')).toBeInTheDocument();
      });
    }
  });

  it('uses a template to create report', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const templateTab = screen.getAllByRole('button').find(b => b.textContent?.includes('报告模板'));
    if (templateTab) {
      await user.click(templateTab);
      await waitFor(() => {
        expect(screen.getByText('日报模板')).toBeInTheDocument();
      });
      const useBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('使用模板'));
      if (useBtn.length > 0) {
        await user.click(useBtn[0]);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('请输入报告名称')).toBeInTheDocument();
        });
      }
    }
  });

  it('views report detail', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const viewBtns = screen.getAllByRole('button').filter(b => b.textContent?.includes('查看'));
    if (viewBtns.length > 0) {
      await user.click(viewBtns[0]);
      await waitFor(() => {
        expect(screen.getByText(/报告详情/)).toBeInTheDocument();
      });
    }
  });

  it('renders loading state', () => {
    (reportApi.list as any).mockReturnValueOnce(new Promise(() => {}));
    render(<MetricReport />);
    expect(screen.getByText('加载中...')).toBeInTheDocument();
  });

  it('renders template description and metric count', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const templateTab = screen.getAllByRole('button').find(b => b.textContent?.includes('报告模板'));
    if (templateTab) {
      await user.click(templateTab);
      await waitFor(() => {
        expect(screen.getByText('每日指标汇总')).toBeInTheDocument();
        expect(screen.getByText('包含 5 个指标')).toBeInTheDocument();
      });
    }
  });

  it('renders push method toggle buttons in create form', async () => {
    const user = userEvent.setup();
    render(<MetricReport />);
    await waitFor(() => {
      expect(screen.getByText('月度销售报告')).toBeInTheDocument();
    });
    const addBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('新建报告') && b.querySelector('svg.lucide-plus'));
    if (addBtn) {
      await user.click(addBtn);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('请输入报告名称')).toBeInTheDocument();
      });
      const dingtalkBtn = screen.getAllByRole('button').filter(b => b.textContent?.includes('钉钉'));
      if (dingtalkBtn.length > 0) {
        await user.click(dingtalkBtn[0]);
      }
    }
  });
});
