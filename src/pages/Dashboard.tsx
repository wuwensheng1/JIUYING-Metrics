import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Input } from '@/components/common/Input';
import { dashboardApi, DashboardDTO } from '@/services/dashboardApi';
import { 
  MessageCircle,
  Search,
  Gauge,
  Database,
  Clock,
  Activity,
  LayoutDashboard,
  BarChart3,
  LineChart,
  PieChart,
  TrendingUp as TrendUp,
  Table2,
  Trash2,
  ExternalLink,
  Newspaper,
  Globe,
  RefreshCw,
  Settings,
  Plus,
  Eye,
  Edit2,
  LayoutGrid,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { ChartRenderer, ChartType } from '@/components/common/Charts';
import { catalogApi } from '@/services/metricApi';
import { scheduleApi, ScheduleTaskDTO } from '@/services/scheduleApi';
import { aiApi } from '@/services/aiApi';
import toast from 'react-hot-toast';

interface SavedChart {
  id: number;
  question: string;
  sql: string;
  chartType: ChartType;
  data: {
    columns: string[];
    rows: (string | number)[][];
    total: number;
  };
  create_time: string;
}

interface Dashboard {
  id: number;
  name: string;
  description: string;
  charts: SavedChart[];
  create_time: string;
  update_time: string;
}

interface NewsItem {
  id: number;
  title: string;
  source: string;
  category: 'industry' | 'policy' | 'market';
  publishTime: string;
  summary: string;
  url: string;
  isRead: boolean;
}

interface NewsSource {
  id: string;
  name: string;
  type: 'industry' | 'policy' | 'market';
  url: string;
  enabled: boolean;
}

export const Dashboard: React.FC = () => {
  const quickActions = [
    { icon: MessageCircle, label: '智能问数', path: '/ask', color: 'bg-blue-500' },
    { icon: Search, label: '根因分析', path: '/analysis', color: 'bg-yellow-500' },
    { icon: Gauge, label: '原始指标', path: '/metric/atomic', color: 'bg-green-500' },
    { icon: Database, label: '数据源', path: '/datasource', color: 'bg-purple-500' },
  ];

  const navigate = useNavigate();

  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [dashboardsLoading, setDashboardsLoading] = useState(true);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsSources] = useState<NewsSource[]>([]);
  const [newsFilter, setNewsFilter] = useState<'all' | 'industry' | 'policy' | 'market'>('all');
  const [newsSourceModalOpen, setNewsSourceModalOpen] = useState(false);
  const [newsSourcesEnabled, setNewsSourcesEnabled] = useState<Record<string, boolean>>({});
  const [createDashboardModalOpen, setCreateDashboardModalOpen] = useState(false);
  const [newDashboardName, setNewDashboardName] = useState('');
  const [newDashboardDesc, setNewDashboardDesc] = useState('');
  const [selectedDashboard, setSelectedDashboard] = useState<Dashboard | null>(null);
  const [dashboardDetailOpen, setDashboardDetailOpen] = useState(false);
  const [deleteDashboardId, setDeleteDashboardId] = useState<number | null>(null);

  const [statistics, setStatistics] = useState<Record<string, number>>({});
  const [statsLoading, setStatsLoading] = useState(true);
  const [runningTasks, setRunningTasks] = useState<ScheduleTaskDTO[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [refreshingChartId, setRefreshingChartId] = useState<number | null>(null);

  const refreshChart = async (chart: SavedChart) => {
    setRefreshingChartId(chart.id);
    try {
      const response = await aiApi.nl2Sql({ question: chart.question });
      if (response.result && response.result.length > 0) {
        const updatedChart: SavedChart = {
          ...chart,
          data: {
            columns: response.columns,
            rows: response.result.map((r) => response.columns.map((c: string) => (r[c] ?? 0) as string | number)),
            total: response.result.length,
          },
          sql: response.sql,
        };
        const savedCharts = JSON.parse(localStorage.getItem('myDashboardCharts') || '[]');
        const idx = savedCharts.findIndex((c: SavedChart) => c.id === chart.id);
        if (idx >= 0) {
          savedCharts[idx] = updatedChart;
          localStorage.setItem('myDashboardCharts', JSON.stringify(savedCharts));
        }
        setDashboards(prev => prev.map(d => ({
          ...d,
          charts: d.charts.map(c => c.id === chart.id ? updatedChart : c),
        })));
        toast.success(`「${chart.question}」数据已刷新`);
      } else {
        toast('查询无结果，保留原有数据', { icon: 'ℹ️' });
      }
    } catch {
      toast.error('刷新失败，请稍后重试');
    } finally {
      setRefreshingChartId(null);
    }
  };

  useEffect(() => {
    const fetchDashboards = async () => {
      try {
        const dtos = await dashboardApi.list();
        const mapped: Dashboard[] = dtos.map((dto: DashboardDTO) => ({
          id: dto.id,
          name: dto.name,
          description: dto.description || '',
          charts: dto.cards ? JSON.parse(dto.cards) : [],
          create_time: dto.createdAt,
          update_time: dto.updatedAt || dto.createdAt,
        }));
        setDashboards(mapped);
      } catch {
        setDashboards([]);
      } finally {
        setDashboardsLoading(false);
      }
    };
    fetchDashboards();
  }, []);


  useEffect(() => {
    const fetchStatistics = async () => {
      try {
        const stats = await catalogApi.getStatistics();
        setStatistics(stats);
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '获取统计数据失败');
      } finally {
        setStatsLoading(false);
      }
    };
    fetchStatistics();
  }, []);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const result = await scheduleApi.listTasks(1, 10);
        setRunningTasks(result.records.filter(t => t.status === 'running' || t.status === 'started'));
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '获取任务数据失败');
      } finally {
        setTasksLoading(false);
      }
    };
    fetchTasks();
  }, []);

  const filteredNews = newsFilter === 'all' 
    ? news 
    : news.filter(item => item.category === newsFilter);

  const getChartIcon = (type: ChartType) => {
    switch (type) {
      case 'bar': return <BarChart3 size={14} className="text-blue-500" />;
      case 'line': return <LineChart size={14} className="text-green-500" />;
      case 'pie': return <PieChart size={14} className="text-yellow-500" />;
      case 'area': return <TrendUp size={14} className="text-purple-500" />;
      case 'table': return <Table2 size={14} className="text-gray-500" />;
      default: return <BarChart3 size={14} />;
    }
  };

  const getChartData = (chart: SavedChart) => {
    const labels = chart.data.rows.map((row) => String(row[0])) as string[];
    const datasets = chart.data.columns.slice(1).map((col, idx) => ({
      label: col,
      data: chart.data.rows.map((row) => Number(row[idx + 1]) || 0),
      backgroundColor: [
        'rgba(16, 185, 129, 0.8)',
        'rgba(59, 130, 246, 0.8)',
        'rgba(245, 158, 11, 0.8)',
        'rgba(239, 68, 68, 0.8)',
        'rgba(139, 92, 246, 0.8)',
      ],
      borderColor: 'rgba(16, 185, 129, 1)',
    }));
    return { labels, datasets };
  };

  const handleCreateDashboard = async () => {
    if (!newDashboardName.trim()) return;
    
    const newDashboard: Dashboard = {
      id: Date.now(),
      name: newDashboardName,
      description: newDashboardDesc,
      charts: [],
      create_time: new Date().toLocaleString('zh-CN'),
      update_time: new Date().toLocaleString('zh-CN'),
    };

    try {
      const created = await dashboardApi.create({ name: newDashboard.name, description: newDashboard.description || '' });
      const createdDashboard = { ...newDashboard, id: ((created as unknown as Record<string, unknown>)?.id as number) ?? newDashboard.id };
      setDashboards([createdDashboard, ...dashboards]);
      setNewDashboardName('');
      setNewDashboardDesc('');
      setCreateDashboardModalOpen(false);
    } catch {
      toast.error('创建看板失败');
    }
  };

  const handleDeleteDashboard = async (id: number) => {
    try {
      await dashboardApi.delete(id);
      setDashboards(dashboards.filter(d => d.id !== id));
      setDeleteDashboardId(null);
    } catch {
      toast.error('删除看板失败');
    }
  };

  const handleViewDashboard = (dashboard: Dashboard) => {
    setSelectedDashboard(dashboard);
    setDashboardDetailOpen(true);
  };

  const handleMarkAsRead = (id: number) => {
    setNews(news.map(item => 
      item.id === id ? { ...item, isRead: true } : item
    ));
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'industry': return '行业';
      case 'policy': return '政策';
      case 'market': return '市场';
      default: return category;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'industry': return 'bg-blue-100 text-blue-700';
      case 'policy': return 'bg-green-100 text-green-700';
      case 'market': return 'bg-orange-100 text-orange-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          欢迎回来，用户
        </h2>
        <p className="text-gray-500">
          {new Date().toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long',
          })}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsLoading ? (
          <div className="col-span-4 flex items-center justify-center py-8">
            <Loader2 size={24} className="animate-spin text-gray-400" />
          </div>
        ) : (
          <>
            <Card>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <BarChart3 size={24} className="text-blue-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900">{statistics.total ?? '-'}</div>
                  <div className="text-sm text-gray-500">指标总数</div>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Gauge size={24} className="text-green-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900">{statistics.atomicCount ?? '-'}</div>
                  <div className="text-sm text-gray-500">原始指标</div>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <TrendUp size={24} className="text-purple-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900">{statistics.derivedCount ?? '-'}</div>
                  <div className="text-sm text-gray-500">衍生指标</div>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <Activity size={24} className="text-emerald-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900">{statistics.runningCount ?? '-'}</div>
                  <div className="text-sm text-gray-500">运行中指标</div>
                </div>
              </div>
            </Card>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickActions.map((action) => (
          <Card
            key={action.label}
            className="cursor-pointer hover:shadow-md transition-shadow duration-200"
            onClick={() => navigate(action.path)}
            noPadding
          >
            <div className="p-6">
              <div className={`w-12 h-12 ${action.color} rounded-lg flex items-center justify-center mb-4`}>
                <action.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{action.label}</h3>
              <p className="text-sm text-gray-500">快速访问</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card title="我的看板" className="lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <LayoutGrid size={14} />
              <span>共 {dashboards.length} 个看板</span>
            </div>
            <Button size="sm" onClick={() => setCreateDashboardModalOpen(true)}>
              <Plus size={14} className="mr-1" />
              新建看板
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {dashboardsLoading ? (
              <div className="col-span-3 flex items-center justify-center py-8">
                <Loader2 size={24} className="animate-spin text-gray-400" />
              </div>
            ) : (
            <>
            {dashboards.map((dashboard) => (
              <div
                key={dashboard.id}
                className="p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border border-gray-200 hover:border-primary hover:shadow-md transition-all cursor-pointer group"
                onClick={() => handleViewDashboard(dashboard)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <LayoutDashboard size={18} className="text-primary" />
                    <h4 className="font-semibold text-gray-900">{dashboard.name}</h4>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      className="p-1 hover:bg-white rounded"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteDashboardId(dashboard.id);
                      }}
                    >
                      <Trash2 size={14} className="text-gray-400 hover:text-red-500" />
                    </button>
                  </div>
                </div>
                
                <p className="text-xs text-gray-500 mb-3 line-clamp-2">{dashboard.description}</p>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge status="default" size="sm">
                      {dashboard.charts.length} 个图表
                    </Badge>
                  </div>
                  <span className="text-xs text-gray-400">
                    更新于 {dashboard.update_time}
                  </span>
                </div>

                {dashboard.charts.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="flex items-center gap-2">
                      {dashboard.charts.slice(0, 3).map((chart) => (
                        <div key={chart.id} className="flex items-center gap-1 text-xs text-gray-500">
                          {getChartIcon(chart.chartType)}
                        </div>
                      ))}
                      {dashboard.charts.length > 3 && (
                        <span className="text-xs text-gray-400">+{dashboard.charts.length - 3}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}

            <div
              className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer flex flex-col items-center justify-center min-h-[140px]"
              onClick={() => setCreateDashboardModalOpen(true)}
            >
              <Plus size={24} className="text-gray-400 mb-2" />
              <span className="text-sm text-gray-500">创建新看板</span>
            </div>
            </>
            )}
          </div>
        </Card>

        <Card title="行业资讯" className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">筛选：</span>
              {[
                { value: 'all', label: '全部' },
                { value: 'industry', label: '行业' },
                { value: 'policy', label: '政策' },
                { value: 'market', label: '市场' },
              ].map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => setNewsFilter(filter.value as 'all' | 'industry' | 'policy' | 'market')}
                  className={`px-2 py-0.5 text-xs rounded-full transition-colors ${
                    newsFilter === filter.value
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <Button variant="text" size="sm" onClick={() => setNewsSourceModalOpen(true)}>
              <Settings size={14} />
            </Button>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto">
            {filteredNews.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Newspaper size={24} className="mx-auto mb-2" />
                <p className="text-sm">暂无相关新闻</p>
              </div>
            ) : (
              filteredNews.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-lg border transition-colors cursor-pointer hover:bg-gray-50 ${
                    item.isRead ? 'bg-gray-50 border-gray-200' : 'bg-white border-gray-200'
                  }`}
                  onClick={() => handleMarkAsRead(item.id)}
                >
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 text-xs rounded ${getCategoryColor(item.category)}`}>
                        {getCategoryLabel(item.category)}
                      </span>
                      {!item.isRead && (
                        <span className="w-2 h-2 bg-primary rounded-full"></span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">{item.publishTime}</span>
                  </div>
                  <h4 className={`text-sm font-medium mb-1 line-clamp-1 ${item.isRead ? 'text-gray-500' : 'text-gray-900'}`}>
                    {item.title}
                  </h4>
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <Globe size={10} />
                    {item.source}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="最近查询">
          <div className="text-center py-8 text-gray-400">
            <MessageCircle size={24} className="mx-auto mb-2" />
            <p className="text-sm">暂无查询记录</p>
            <Button
              variant="text"
              size="sm"
              className="mt-2"
              onClick={() => navigate('/ask')}
            >
              去提问
            </Button>
          </div>
        </Card>

        <Card title="运行中的任务">
          {tasksLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 size={20} className="animate-spin text-gray-400" />
            </div>
          ) : runningTasks.length > 0 ? (
            <div className="space-y-3">
              {runningTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Clock size={16} className="text-primary" />
                    <span className="text-sm text-gray-700">{task.taskName}</span>
                  </div>
                  <Badge status="success">运行中</Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <Clock size={24} className="mx-auto mb-2" />
              <p className="text-sm">暂无运行中的任务</p>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={createDashboardModalOpen}
        onClose={() => setCreateDashboardModalOpen(false)}
        title="创建新看板"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCreateDashboardModalOpen(false)}>
              取消
            </Button>
            <Button onClick={handleCreateDashboard}>
              创建
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">看板名称 <span className="text-red-500">*</span></label>
            <Input
              placeholder="请输入看板名称"
              value={newDashboardName}
              onChange={(e) => setNewDashboardName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder="请输入看板描述（可选）"
              value={newDashboardDesc}
              onChange={(e) => setNewDashboardDesc(e.target.value)}
              rows={3}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={dashboardDetailOpen}
        onClose={() => setDashboardDetailOpen(false)}
        title={selectedDashboard?.name || '看板详情'}
        size="lg"
      >
        {selectedDashboard && (
          <div className="space-y-4">
            {selectedDashboard.description && (
              <p className="text-sm text-gray-500">{selectedDashboard.description}</p>
            )}
            
            {selectedDashboard.charts.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <LayoutDashboard size={48} className="mx-auto mb-4" />
                <p className="mb-2">该看板暂无图表</p>
                <p className="text-sm">去智能问数页面创建并添加到该看板</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {selectedDashboard.charts.map((chart) => (
                  <div key={chart.id} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {getChartIcon(chart.chartType)}
                        <span className="font-medium text-gray-700">{chart.question}</span>
                      </div>
                      <button
                        onClick={() => refreshChart(chart)}
                        disabled={refreshingChartId === chart.id}
                        className="p-1.5 hover:bg-white rounded-lg transition-colors"
                        title="通过 SuperSonic 刷新数据"
                      >
                        {refreshingChartId === chart.id ? (
                          <Loader2 size={14} className="animate-spin text-emerald-500" />
                        ) : (
                          <Sparkles size={14} className="text-purple-500" />
                        )}
                      </button>
                    </div>
                    <div className="h-64">
                      <ChartRenderer
                        type={chart.chartType}
                        data={getChartData(chart)}
                        title=""
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-2 font-mono truncate">{chart.sql}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-4 border-t">
              <Button variant="secondary" onClick={() => setDashboardDetailOpen(false)}>
                关闭
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={deleteDashboardId !== null}
        onClose={() => setDeleteDashboardId(null)}
        title="删除确认"
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteDashboardId(null)}>
              取消
            </Button>
            <Button onClick={() => deleteDashboardId && handleDeleteDashboard(deleteDashboardId)}>
              确认删除
            </Button>
          </div>
        }
      >
        <p className="text-gray-600">确定要删除该看板吗？此操作不可撤销。</p>
      </Modal>

      <Modal
        open={newsSourceModalOpen}
        onClose={() => setNewsSourceModalOpen(false)}
        title="资讯来源配置"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setNewsSourceModalOpen(false)}>
              关闭
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            选择您希望获取资讯的平台来源，支持行业动态、政策法规、市场行情等类别。
          </p>
          <div className="space-y-3">
            {newsSources.map((source) => (
              <div
                key={source.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <Globe size={16} className="text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">{source.name}</p>
                    <p className="text-xs text-gray-400">{source.url}</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={newsSourcesEnabled[source.id]}
                    onChange={(e) => setNewsSourcesEnabled({
                      ...newsSourcesEnabled,
                      [source.id]: e.target.checked
                    })}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>
            ))}
          </div>
          <div className="pt-4 border-t">
            <p className="text-xs text-gray-400">
              * 可通过AI对话添加更多资讯来源或自定义获取规则
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
};
