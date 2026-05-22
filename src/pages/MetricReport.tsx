import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  Plus,
  Search,
  Download,
  Eye,
  Trash2,
  BarChart3,
  TrendingUp,
  Clock,
  RefreshCw,
  Mail,
  MessageSquare,
  Smartphone,
  Send,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Badge } from '../components/common/Badge';
import { Table } from '../components/common/Table';
import toast from 'react-hot-toast';
import { reportApi, ReportDTO } from '../services/reportApi';
import { metricApi } from '../services/metricApi';

type ReportType = 'daily' | 'weekly' | 'monthly' | 'custom';
type ReportStatus = 'draft' | 'generated' | 'sent' | 'archived';
type Frequency = 'daily' | 'weekly' | 'monthly';
type PushMethod = 'email' | 'dingtalk' | 'wecom';

interface Report {
  id: number;
  name: string;
  type: ReportType;
  metricCount: number;
  generatedAt: string;
  status: ReportStatus;
  frequency: Frequency;
  pushMethods: PushMethod[];
  metrics: string[];
}

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  metricCount: number;
  type: ReportType;
}

const mapReportFromDTO = (dto: ReportDTO): Report => ({
  id: dto.id,
  name: dto.name,
  type: dto.type as ReportType,
  metricCount: dto.metricIds ? dto.metricIds.split(',').filter(Boolean).length : 0,
  generatedAt: dto.generatedAt || '-',
  status: dto.status as ReportStatus,
  frequency: dto.frequency as Frequency,
  pushMethods: dto.pushMethods ? (dto.pushMethods.split(',').filter(Boolean) as PushMethod[]) : [],
  metrics: dto.metricIds ? dto.metricIds.split(',').filter(Boolean) : [],
});

const typeOptions = [
  { value: 'daily', label: '日报' },
  { value: 'weekly', label: '周报' },
  { value: 'monthly', label: '月报' },
  { value: 'custom', label: '自定义' },
];

const frequencyOptions = [
  { value: 'daily', label: '每天' },
  { value: 'weekly', label: '每周' },
  { value: 'monthly', label: '每月' },
];

const statusOptions = [
  { value: 'draft', label: '草稿' },
  { value: 'generated', label: '已生成' },
  { value: 'sent', label: '已发送' },
  { value: 'archived', label: '已归档' },
];

const getTypeBadge = (type: ReportType) => {
  const map: Record<ReportType, { status: 'info' | 'success' | 'warning' | 'default'; label: string }> = {
    daily: { status: 'info', label: '日报' },
    weekly: { status: 'success', label: '周报' },
    monthly: { status: 'warning', label: '月报' },
    custom: { status: 'default', label: '自定义' },
  };
  const config = map[type];
  return <Badge status={config.status} size="sm">{config.label}</Badge>;
};

const getStatusBadge = (status: ReportStatus) => {
  const map: Record<ReportStatus, { badgeStatus: 'default' | 'info' | 'success' | 'warning'; label: string }> = {
    draft: { badgeStatus: 'default', label: '草稿' },
    generated: { badgeStatus: 'info', label: '已生成' },
    sent: { badgeStatus: 'success', label: '已发送' },
    archived: { badgeStatus: 'warning', label: '已归档' },
  };
  const config = map[status];
  return <Badge status={config.badgeStatus} size="sm">{config.label}</Badge>;
};

const getPushMethodIcons = (methods: PushMethod[]) => {
  const iconMap: Record<string, React.ReactNode> = {
    email: <Mail size={14} />,
    dingtalk: <MessageSquare size={14} />,
    wecom: <Smartphone size={14} />,
  };
  const labelMap: Record<string, string> = { email: '邮件', dingtalk: '钉钉', wecom: '企微' };
  return (
    <div className="flex items-center gap-2">
      {methods.map((m) => (
        <span key={m} className="flex items-center gap-1 text-gray-600">
          {iconMap[m]}
          <span className="text-xs">{labelMap[m]}</span>
        </span>
      ))}
    </div>
  );
};

export const MetricReport: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [metricOptions, setMetricOptions] = useState<{ value: string; label: string }[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'list' | 'templates'>('list');
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [chartDataMap, setChartDataMap] = useState<Record<string, { name: string; data: { date: string; value: number }[] }>>({});

  const [formData, setFormData] = useState({
    name: '',
    type: 'daily' as ReportType,
    frequency: 'daily' as Frequency,
    metrics: [] as string[],
    pushMethods: [] as PushMethod[],
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [res, templatesRes] = await Promise.all([
          reportApi.list(1, 100),
          reportApi.listTemplates(),
        ]);
        setReports(res.records.map(mapReportFromDTO));
        setTemplates(templatesRes as ReportTemplate[]);
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '获取数据失败');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    metricApi.list({ page: 1, size: 200 }).then(res => {
      setMetricOptions(res.records.map(m => ({ value: String(m.id), label: m.metricName })));
    }).catch(() => {});
  }, []);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchKeyword = !searchKeyword || (r.name || '').toLowerCase().includes(searchKeyword.toLowerCase());
      const matchType = !filterType || r.type === filterType;
      const matchStatus = !filterStatus || r.status === filterStatus;
      return matchKeyword && matchType && matchStatus;
    });
  }, [reports, searchKeyword, filterType, filterStatus]);

  const handleCreate = async () => {
    if (!formData.name || formData.metrics.length === 0) {
      toast.error('请填写报告名称并选择至少一个指标');
      return;
    }
    try {
      await reportApi.create({
        name: formData.name,
        type: formData.type,
        metricIds: formData.metrics.join(','),
        frequency: formData.frequency,
        pushMethods: formData.pushMethods.join(','),
        status: 'draft',
      });
      toast.success('报告创建成功');
      setCreateModalOpen(false);
      const res = await reportApi.list(1, 100);
      setReports(res.records.map(mapReportFromDTO));
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '创建报告失败');
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmId !== null) {
      try {
        await reportApi.delete(deleteConfirmId);
        setReports((prev) => prev.filter((r) => r.id !== deleteConfirmId));
        toast.success('报告删除成功');
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '删除报告失败');
      }
      setDeleteConfirmId(null);
    }
  };

  const handleGenerate = async (report: Report) => {
    try {
      await reportApi.generate(report.id);
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status: 'generated' as ReportStatus, generatedAt: new Date().toLocaleString() } : r))
      );
      toast.success('报告生成成功');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '生成报告失败');
    }
  };

  const handleViewDetail = (report: Report) => {
    setSelectedReport(report);
    setDetailModalOpen(true);
  };

  const toggleMetric = (metric: string) => {
    setFormData((prev) => ({
      ...prev,
      metrics: prev.metrics.includes(metric)
        ? prev.metrics.filter((m) => m !== metric)
        : [...prev.metrics, metric],
    }));
  };

  const togglePushMethod = (method: PushMethod) => {
    setFormData((prev) => ({
      ...prev,
      pushMethods: prev.pushMethods.includes(method)
        ? prev.pushMethods.filter((m) => m !== method)
        : [...prev.pushMethods, method],
    }));
  };

  const columns = [
    {
      key: 'name',
      title: '报告名称',
      width: 200,
      render: (value: string) => <span className="font-medium text-gray-900">{value}</span>,
    },
    {
      key: 'type',
      title: '报告类型',
      width: 100,
      render: (value: ReportType) => getTypeBadge(value),
    },
    {
      key: 'metricCount',
      title: '指标数量',
      width: 90,
      render: (value: number) => <span className="text-sm text-gray-600">{value} 个</span>,
    },
    {
      key: 'frequency',
      title: '生成频率',
      width: 100,
      render: (value: Frequency) => {
        const map: Record<Frequency, string> = { daily: '每天', weekly: '每周', monthly: '每月' };
        return <span className="text-sm text-gray-600">{map[value]}</span>;
      },
    },
    {
      key: 'pushMethods',
      title: '推送方式',
      width: 160,
      render: (value: PushMethod[]) => getPushMethodIcons(value),
    },
    {
      key: 'generatedAt',
      title: '最近生成',
      width: 170,
      render: (value: string) => <span className="text-sm text-gray-500">{value}</span>,
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (value: ReportStatus) => getStatusBadge(value),
    },
    {
      key: 'actions',
      title: '操作',
      width: 200,
      render: (_: unknown, row: Report) => (
        <div className="flex items-center gap-1">
          <Button variant="text" size="sm" onClick={() => handleViewDetail(row)}>
            <Eye size={15} />
            <span className="text-xs">查看</span>
          </Button>
          {row.status === 'draft' && (
            <Button variant="text" size="sm" onClick={() => handleGenerate(row)}>
              <RefreshCw size={15} className="text-blue-500" />
              <span className="text-xs">生成</span>
            </Button>
          )}
          {row.status === 'generated' && (
            <Button variant="text" size="sm" onClick={async () => {
              try {
                await reportApi.send(row.id);
                setReports((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: 'sent' as ReportStatus } : r)));
                toast.success('报告已发送');
              } catch (error: unknown) {
                toast.error((error instanceof Error ? error.message : undefined) || '发送报告失败');
              }
            }}>
              <Send size={15} className="text-green-500" />
              <span className="text-xs">发送</span>
            </Button>
          )}
          <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(row.id)}>
            <Trash2 size={15} className="text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">指标报告</h1>
          <p className="text-sm text-gray-500 mt-1">管理指标报告的生成、推送与归档</p>
        </div>
        <Button onClick={() => {
          setFormData({ name: '', type: 'daily', frequency: 'daily', metrics: [], pushMethods: [] });
          setCreateModalOpen(true);
        }}>
          <Plus size={18} className="mr-1" />
          新建报告
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-blue-200 flex items-center justify-center">
            <FileText size={24} className="text-blue-700" />
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-900">{reports.length}</div>
            <div className="text-sm text-blue-700">报告总数</div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-green-200 flex items-center justify-center">
            <BarChart3 size={24} className="text-green-700" />
          </div>
          <div>
            <div className="text-2xl font-bold text-green-900">{reports.filter(r => r.status === 'generated').length}</div>
            <div className="text-sm text-green-700">已生成</div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-purple-200 flex items-center justify-center">
            <Send size={24} className="text-purple-700" />
          </div>
          <div>
            <div className="text-2xl font-bold text-purple-900">{reports.filter(r => r.status === 'sent').length}</div>
            <div className="text-sm text-purple-700">已发送</div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg p-4 flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-amber-200 flex items-center justify-center">
            <Clock size={24} className="text-amber-700" />
          </div>
          <div>
            <div className="text-2xl font-bold text-amber-900">{reports.filter(r => r.status === 'draft').length}</div>
            <div className="text-sm text-amber-700">待生成</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-6">
            <button
              onClick={() => setActiveTab('list')}
              className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'list' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              报告列表
            </button>
            <button
              onClick={() => setActiveTab('templates')}
              className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'templates' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              报告模板
            </button>
          </div>
          {activeTab === 'list' && (
            <div className="flex items-center gap-4">
              <div className="w-64">
                <Input
                  placeholder="搜索报告名称"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  prefix={<Search size={16} />}
                />
              </div>
              <div className="w-28">
                <Select
                  options={[{ value: '', label: '全部类型' }, ...typeOptions]}
                  value={filterType}
                  onChange={(val) => setFilterType(val as string)}
                />
              </div>
              <div className="w-28">
                <Select
                  options={[{ value: '', label: '全部状态' }, ...statusOptions]}
                  value={filterStatus}
                  onChange={(val) => setFilterStatus(val as string)}
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-4">
          {activeTab === 'list' ? (
            <Table columns={columns} data={filteredReports} />
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {templates.map((template) => (
                <div key={template.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-gray-900">{template.name}</h3>
                    {getTypeBadge(template.type)}
                  </div>
                  <p className="text-sm text-gray-500 mb-3">{template.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-400">包含 {template.metricCount} 个指标</span>
                    <Button size="sm" onClick={() => {
                      setFormData({
                        name: template.name.replace('模板', ''),
                        type: template.type,
                        frequency: template.type === 'daily' ? 'daily' : template.type === 'weekly' ? 'weekly' : 'monthly',
                        metrics: [],
                        pushMethods: [],
                      });
                      setCreateModalOpen(true);
                    }}>
                      使用模板
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="新建报告"
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCreateModalOpen(false)}>取消</Button>
            <Button onClick={handleCreate}>创建</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="报告名称"
              placeholder="请输入报告名称"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">报告类型</label>
              <Select
                options={typeOptions}
                value={formData.type}
                onChange={(val) => setFormData({ ...formData, type: val as ReportType })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              选择指标 <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {metricOptions.map((opt) => {
                const isSelected = formData.metrics.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleMetric(opt.value)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary-light text-primary'
                        : 'border-gray-300 text-gray-600 hover:border-gray-400'
                    }`}
                  >
                    <BarChart3 size={14} />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">生成频率</label>
              <Select
                options={frequencyOptions}
                value={formData.frequency}
                onChange={(val) => setFormData({ ...formData, frequency: val as Frequency })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">推送方式</label>
              <div className="flex items-center gap-3 mt-1">
                {(['email', 'dingtalk', 'wecom'] as PushMethod[]).map((method) => {
                  const isActive = formData.pushMethods.includes(method);
                  const labelMap = { email: '邮件', dingtalk: '钉钉', wecom: '企微' };
                  const iconMap = { email: <Mail size={16} />, dingtalk: <MessageSquare size={16} />, wecom: <Smartphone size={16} /> };
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => togglePushMethod(method)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                        isActive
                          ? 'border-primary bg-primary-light text-primary'
                          : 'border-gray-300 text-gray-600 hover:border-gray-400'
                      }`}
                    >
                      {iconMap[method]}
                      <span className="text-sm">{labelMap[method]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={selectedReport ? `报告详情 - ${selectedReport.name}` : '报告详情'}
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDetailModalOpen(false)}>关闭</Button>
            {selectedReport && selectedReport.status === 'draft' && (
              <Button onClick={() => {
                if (selectedReport) handleGenerate(selectedReport);
                setDetailModalOpen(false);
              }}>
                <RefreshCw size={16} className="mr-1" />
                生成报告
              </Button>
            )}
          </div>
        }
      >
        {selectedReport && (
          <div className="space-y-6">
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500">报告类型</div>
                <div className="mt-1">{getTypeBadge(selectedReport.type)}</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500">指标数量</div>
                <div className="mt-1 text-sm font-medium">{selectedReport.metricCount} 个</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500">生成频率</div>
                <div className="mt-1 text-sm font-medium">
                  {selectedReport.frequency === 'daily' ? '每天' : selectedReport.frequency === 'weekly' ? '每周' : '每月'}
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500">状态</div>
                <div className="mt-1">{getStatusBadge(selectedReport.status)}</div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">指标趋势</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedReport.metrics.map((metric) => {
                  const chartData = chartDataMap[metric as keyof typeof chartDataMap];
                  if (!chartData) return null;
                  const maxValue = Math.max(...chartData.data.map((d) => d.value));
                  return (
                    <div key={metric} className="border border-gray-200 rounded-lg p-4">
                      <h5 className="text-sm font-medium text-gray-700 mb-3">{chartData.name}</h5>
                      <div className="flex items-end justify-between gap-1" style={{ height: 120 }}>
                        {chartData.data.map((item, idx) => {
                          const heightPercent = (item.value / maxValue) * 100;
                          return (
                            <div key={idx} className="flex flex-col items-center flex-1">
                              <div className="w-full flex items-end" style={{ height: 100 }}>
                                <div
                                  className="w-full bg-blue-400 rounded-t transition-all duration-300"
                                  style={{ height: `${heightPercent}%` }}
                                />
                              </div>
                              <span className="text-xs text-gray-400 mt-1">{item.date}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {selectedReport.status === 'draft' && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center gap-3">
                <Clock size={20} className="text-amber-600" />
                <div>
                  <p className="text-sm font-medium text-amber-800">报告尚未生成</p>
                  <p className="text-xs text-amber-600">点击"生成报告"按钮生成最新数据报告</p>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="删除确认"
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>取消</Button>
            <Button onClick={handleDelete}>确认删除</Button>
          </div>
        }
      >
        <p className="text-gray-600">确定要删除该报告吗？此操作不可撤销。</p>
      </Modal>
    </div>
  );
};
