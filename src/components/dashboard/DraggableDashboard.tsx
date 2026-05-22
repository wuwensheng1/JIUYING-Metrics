import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { Table } from '@/components/common/Table';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  LayoutDashboard,
  Plus,
  Trash2,
  Edit2,
  BarChart3,
  LineChart,
  PieChart,
  Table2,
  TrendingUp,
  Clock,
  MoreVertical,
  GripVertical,
  X,
  Save,
  RotateCcw,
  Link as LinkIcon,
  Unlink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ChartRenderer, ChartType, chartTypes } from '@/components/common/Charts';
import { aiApi } from '@/services/aiApi';

export interface SavedChart {
  id: string;
  question: string;
  sql: string;
  chartType: ChartType;
  data: {
    columns: string[];
    rows: unknown[][];
    total: number;
  };
  create_time: string;
  linkedFilters?: string[];
}

export interface DashboardFilter {
  id: string;
  name: string;
  field: string;
  type: 'select' | 'multi-select' | 'date-range';
  options: { value: string; label: string }[];
  linkedCharts: string[];
}

export interface Dashboard {
  id: string;
  name: string;
  description?: string;
  charts: SavedChart[];
  filters: DashboardFilter[];
  layout: '2' | '3';
  create_time: string;
  update_time: string;
}

interface SortableChartCardProps {
  chart: SavedChart;
  onEdit: (chart: SavedChart) => void;
  onDelete: (id: string) => void;
  filters: DashboardFilter[];
  onFilterChange: (filterId: string, value: string) => void;
  activeFilters: Record<string, string>;
  isEditMode: boolean;
  linkedCharts: string[];
  onToggleLink: (chartId: string) => void;
  onRefresh: (chartId: string) => void;
  isRefreshing: boolean;
}

const SortableChartCard: React.FC<SortableChartCardProps> = ({
  chart,
  onEdit,
  onDelete,
  filters,
  onFilterChange,
  activeFilters,
  isEditMode,
  linkedCharts,
  onToggleLink,
  onRefresh,
  isRefreshing,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: chart.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isLinked = linkedCharts.includes(chart.id);
  const linkedFilters = filters.filter(f => chart.linkedFilters?.includes(f.id) || []);

  const getFilteredData = () => {
    if (linkedFilters.length === 0 || Object.keys(activeFilters).length === 0) {
      return chart.data;
    }

    const filteredRows = chart.data.rows.filter(row => {
      return linkedFilters.every(filter => {
        const filterValue = activeFilters[filter.id];
        if (!filterValue || filterValue === 'all') return true;
        const fieldIndex = chart.data.columns.indexOf(filter.field);
        if (fieldIndex === -1) return true;
        return String(row[fieldIndex]).includes(filterValue);
      });
      return true;
    });

    return {
      ...chart.data,
      rows: filteredRows,
      total: filteredRows.length,
    };
  };

  const filteredData = getFilteredData();

  const getChartData = () => {
    const labels = filteredData.rows.map((row) => String(row[0] ?? ''));
    const datasets = filteredData.columns.slice(1).map((col, idx) => ({
      label: col,
      data: filteredData.rows.map((row) => Number(row[idx + 1]) || 0),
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

  const getChartIcon = (type: ChartType) => {
    switch (type) {
      case 'bar':
        return <BarChart3 size={16} className="text-blue-500" />;
      case 'line':
        return <LineChart size={16} className="text-green-500" />;
      case 'pie':
        return <PieChart size={16} className="text-yellow-500" />;
      case 'area':
        return <TrendingUp size={16} className="text-purple-500" />;
      case 'table':
        return <Table2 size={16} className="text-gray-500" />;
      default:
        return <BarChart3 size={16} />;
    }
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card className={`h-full ${isDragging ? 'shadow-2xl' : ''}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {isEditMode && (
              <button
                {...attributes}
                {...listeners}
                className="p-1 hover:bg-gray-100 rounded cursor-grab active:cursor-grabbing"
              >
                <GripVertical size={16} className="text-gray-400" />
              </button>
            )}
            {getChartIcon(chart.chartType)}
            <span className="font-medium text-gray-900 text-sm">{chart.question}</span>
            {linkedFilters.length > 0 && (
              <Badge status="info" size="sm">
                <LinkIcon size={10} className="mr-1" />
                已联动
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            {isEditMode && (
              <>
                <button
                  onClick={() => onToggleLink(chart.id)}
                  className={`p-1 hover:bg-gray-100 rounded ${isLinked ? 'text-primary' : 'text-gray-400'}`}
                  title={isLinked ? '取消联动' : '联动图表'}
                >
                  {isLinked ? <LinkIcon size={14} /> : <Unlink size={14} />}
                </button>
                <button
                  onClick={() => onEdit(chart)}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <Edit2 size={14} className="text-gray-400" />
                </button>
                <button
                  onClick={() => onDelete(chart.id)}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <Trash2 size={14} className="text-red-500" />
                </button>
              </>
            )}
            {!isEditMode && (
              <div className="flex items-center gap-1">
                {chart.question && (
                  <button
                    onClick={() => onRefresh(chart.id)}
                    className="p-1 hover:bg-gray-100 rounded"
                    disabled={isRefreshing}
                  >
                    <RotateCcw size={14} className={`text-gray-400 ${isRefreshing ? 'animate-spin' : ''}`} />
                  </button>
                )}
                <button className="p-1 hover:bg-gray-100 rounded" onClick={() => onEdit(chart)}>
                  <MoreVertical size={14} className="text-gray-400" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="h-48">
          <ChartRenderer
            type={chart.chartType}
            data={getChartData()}
            title=""
          />
        </div>

        <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
          <span className="text-xs text-gray-400">
            <Clock size={10} className="inline mr-1" />
            {chart.create_time}
          </span>
          <span className="text-xs text-gray-500">
            {filteredData.total} 条数据
          </span>
        </div>
      </Card>
    </div>
  );
};

export const DraggableDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [charts, setCharts] = useState<SavedChart[]>([]);
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [currentDashboardId, setCurrentDashboardId] = useState<string | null>(null);
  const [filters, setFilters] = useState<DashboardFilter[]>([]);
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
  const [layout, setLayout] = useState<'2' | '3'>('2');
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedChart, setSelectedChart] = useState<SavedChart | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkingChartId, setLinkingChartId] = useState<string | null>(null);
  const [dashboardName, setDashboardName] = useState('我的看板');
  const [showCreateDashboard, setShowCreateDashboard] = useState(false);
  const [newDashboardName, setNewDashboardName] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    const savedCharts = localStorage.getItem('myDashboardCharts');
    const savedChartsOld = localStorage.getItem('saved-charts');
    const chartsToLoad = savedCharts || savedChartsOld;
    
    if (chartsToLoad) {
      try {
        const parsed = JSON.parse(chartsToLoad);
        const chartsWithId = parsed.map((c: Record<string, unknown>, idx: number) => ({
          ...c,
          id: c.id || `chart_${Date.now()}_${idx}`,
          linkedFilters: c.linkedFilters || [],
        }));
        setCharts(chartsWithId);
      } catch (e: unknown) {
        console.error('Failed to parse saved charts', e);
      }
    }

    const savedDashboards = localStorage.getItem('myDashboards');
    if (savedDashboards) {
      try {
        setDashboards(JSON.parse(savedDashboards));
      } catch (e: unknown) {
        console.error('Failed to parse saved dashboards', e);
      }
    }

    const savedFilters = localStorage.getItem('dashboardFilters');
    if (savedFilters) {
      try {
        setFilters(JSON.parse(savedFilters));
      } catch (e: unknown) {
        console.error('Failed to parse saved filters', e);
      }
    }
  }, []);

  useEffect(() => {
    if (charts.length > 0) {
      localStorage.setItem('myDashboardCharts', JSON.stringify(charts));
    }
  }, [charts]);

  useEffect(() => {
    if (dashboards.length > 0) {
      localStorage.setItem('myDashboards', JSON.stringify(dashboards));
    }
  }, [dashboards]);

  useEffect(() => {
    if (filters.length > 0) {
      localStorage.setItem('dashboardFilters', JSON.stringify(filters));
    }
  }, [filters]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setCharts((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
      toast.success('布局已保存');
    }
  };

  const handleDelete = (id: string) => {
    setCharts(charts.filter((c) => c.id !== id));
    setDeleteConfirmId(null);
    toast.success('已删除');
  };

  const [refreshingIds, setRefreshingIds] = useState<Set<string>>(new Set());

  const handleRefreshChart = async (chartId: string) => {
    const chart = charts.find(c => c.id === chartId);
    if (!chart || !chart.question) return;

    setRefreshingIds(prev => new Set(prev).add(chartId));
    try {
      const resp = await aiApi.nl2Sql({ question: chart.question });
      if (resp.result && resp.result.length > 0) {
        const updated = charts.map(c => {
          if (c.id !== chartId) return c;
          return {
            ...c,
            data: {
              columns: resp.columns,
              rows: resp.result.map((r: Record<string, unknown>) => resp.columns.map((col: string) => r[col])) as unknown[][],
              total: resp.result.length,
            },
            sql: resp.sql,
          };
        });
        setCharts(updated);
        localStorage.setItem('myDashboardCharts', JSON.stringify(updated));
        toast.success('数据已刷新');
      } else {
        toast('暂无新数据', { icon: 'ℹ️' });
      }
    } catch {
      toast('刷新失败', { icon: '⚠️' });
    } finally {
      setRefreshingIds(prev => {
        const next = new Set(prev);
        next.delete(chartId);
        return next;
      });
    }
  };

  const handleRefreshAll = async () => {
    const chartsWithQuestion = charts.filter(c => c.question);
    if (chartsWithQuestion.length === 0) return;

    for (const chart of chartsWithQuestion) {
      await handleRefreshChart(chart.id);
    }
  };

  const handleChartClick = (chart: SavedChart) => {
    setSelectedChart(chart);
    setDetailModalOpen(true);
  };

  const handleToggleLink = (chartId: string) => {
    setLinkingChartId(chartId);
    setLinkModalOpen(true);
  };

  const handleSaveLink = (filterIds: string[]) => {
    if (linkingChartId) {
      setCharts(charts.map(chart =>
        chart.id === linkingChartId
          ? { ...chart, linkedFilters: filterIds }
          : chart
      ));
      toast.success('联动关系已保存');
    }
    setLinkModalOpen(false);
    setLinkingChartId(null);
  };

  const handleFilterChange = (filterId: string, value: string) => {
    setActiveFilters(prev => ({
      ...prev,
      [filterId]: value,
    }));
  };

  const handleClearFilters = () => {
    setActiveFilters({});
    toast.success('已清除所有筛选');
  };

  const handleSaveLayout = () => {
    localStorage.setItem('myDashboardCharts', JSON.stringify(charts));
    localStorage.setItem('dashboardFilters', JSON.stringify(filters));
    toast.success('布局已保存');
  };

  const handleResetLayout = () => {
    const saved = localStorage.getItem('myDashboardCharts');
    if (saved) {
      try {
        setCharts(JSON.parse(saved));
        toast.success('布局已重置');
      } catch (e: unknown) {
        console.error('Failed to reset layout', e);
      }
    }
  };

  const linkedCharts = useMemo(() => {
    return charts
      .filter(c => c.linkedFilters && c.linkedFilters.length > 0)
      .map(c => c.id);
  }, [charts]);

  const linkingChart = charts.find(c => c.id === linkingChartId);
  const selectedFilters = linkingChart?.linkedFilters || [];

  return (
    <div className="space-y-4 animate-fade-in">
      <Card>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <LayoutDashboard size={22} className="text-primary" />
            <h2 className="text-lg font-semibold text-gray-900">{dashboardName}</h2>
            <Badge status="info">{charts.length} 个图表</Badge>
            {linkedCharts.length > 0 && (
              <Badge status="success">
                <LinkIcon size={10} className="mr-1" />
                {linkedCharts.length} 个已联动
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => setLayout('2')}
                className={`px-3 py-1.5 text-sm ${
                  layout === '2' ? 'bg-primary text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                2列
              </button>
              <button
                onClick={() => setLayout('3')}
                className={`px-3 py-1.5 text-sm ${
                  layout === '3' ? 'bg-primary text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                3列
              </button>
            </div>
            <Button variant="secondary" size="sm" onClick={handleRefreshAll}>
              <RotateCcw size={14} className="mr-1" />
              刷新数据
            </Button>
            <Button
              variant={isEditMode ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setIsEditMode(!isEditMode)}
            >
              <Edit2 size={14} className="mr-1" />
              {isEditMode ? '完成编辑' : '编辑布局'}
            </Button>
            {isEditMode && (
              <>
                <Button variant="secondary" size="sm" onClick={handleResetLayout}>
                  <RotateCcw size={14} className="mr-1" />
                  重置
                </Button>
                <Button size="sm" onClick={handleSaveLayout}>
                  <Save size={14} className="mr-1" />
                  保存
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {filters.length > 0 && (
        <Card>
          <div className="flex items-center gap-4 flex-wrap">
            <span className="text-sm font-medium text-gray-700">筛选器：</span>
            {filters.map(filter => (
              <div key={filter.id} className="flex items-center gap-2">
                <span className="text-sm text-gray-600">{filter.name}：</span>
                <select
                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  value={activeFilters[filter.id] || 'all'}
                  onChange={(e) => handleFilterChange(filter.id, e.target.value)}
                >
                  <option value="all">全部</option>
                  {filter.options.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            ))}
            {Object.keys(activeFilters).length > 0 && (
              <Button variant="text" size="sm" onClick={handleClearFilters}>
                <X size={14} className="mr-1" />
                清除筛选
              </Button>
            )}
          </div>
        </Card>
      )}

      {charts.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-12">
            <LayoutDashboard size={48} className="text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-600 mb-2">暂无图表</h3>
            <p className="text-sm text-gray-400 mb-4">去智能问数页面创建并保存图表</p>
            <Button onClick={() => navigate('/ask')}>
              <Plus size={16} className="mr-2" />
              前往创建
            </Button>
          </div>
        </Card>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={charts.map(c => c.id)} strategy={rectSortingStrategy}>
            <div className={`grid gap-6 ${
              layout === '2' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}>
              {charts.map((chart) => (
                <SortableChartCard
                  key={chart.id}
                  chart={chart}
                  onEdit={handleChartClick}
                  onDelete={(id) => setDeleteConfirmId(id)}
                  filters={filters}
                  onFilterChange={handleFilterChange}
                  activeFilters={activeFilters}
                  isEditMode={isEditMode}
                  linkedCharts={linkedCharts}
                  onToggleLink={handleToggleLink}
                  onRefresh={handleRefreshChart}
                  isRefreshing={refreshingIds.has(chart.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={selectedChart?.question || '图表详情'}
        size="lg"
      >
        {selectedChart && (
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Clock size={14} className="text-gray-400" />
                <span className="text-sm text-gray-500">创建时间：{selectedChart.create_time}</span>
              </div>
              <code className="text-xs text-gray-600 block mb-2">{selectedChart.sql}</code>
            </div>

            <div className="h-80">
              <ChartRenderer
                type={selectedChart.chartType}
                data={{
                  labels: selectedChart.data.rows.map((row) => String(row[0] ?? '')),
                  datasets: selectedChart.data.columns.slice(1).map((col, idx) => ({
                    label: col,
                    data: selectedChart.data.rows.map((row) => Number(row[idx + 1]) || 0),
                    backgroundColor: [
                      'rgba(16, 185, 129, 0.8)',
                      'rgba(59, 130, 246, 0.8)',
                      'rgba(245, 158, 11, 0.8)',
                      'rgba(239, 68, 68, 0.8)',
                      'rgba(139, 92, 246, 0.8)',
                    ],
                    borderColor: 'rgba(16, 185, 129, 1)',
                  })),
                }}
                title=""
              />
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button variant="secondary" onClick={() => setDetailModalOpen(false)}>
                关闭
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
        title="图表联动设置"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            选择要联动到「{linkingChart?.question}」的筛选器。当筛选器值改变时，该图表将自动更新显示过滤后的数据。
          </p>
          
          <div className="space-y-2">
            {filters.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <p>暂无可用的筛选器</p>
                <p className="text-sm mt-1">请先在筛选器配置中添加筛选器</p>
              </div>
            ) : (
              filters.map(filter => (
                <label
                  key={filter.id}
                  className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedFilters.includes(filter.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        handleSaveLink([...selectedFilters, filter.id]);
                      } else {
                        handleSaveLink(selectedFilters.filter(id => id !== filter.id));
                      }
                    }}
                    className="w-4 h-4 text-primary rounded"
                  />
                  <div>
                    <div className="font-medium text-gray-900">{filter.name}</div>
                    <div className="text-xs text-gray-500">
                      字段: {filter.field} | 类型: {filter.type}
                    </div>
                  </div>
                </label>
              ))
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="secondary" onClick={() => setLinkModalOpen(false)}>
              取消
            </Button>
            <Button onClick={() => handleSaveLink(selectedFilters)}>
              保存联动
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="删除确认"
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>
              取消
            </Button>
            <Button onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}>
              确认删除
            </Button>
          </div>
        }
      >
        <p className="text-gray-600">确定要删除该图表吗？此操作不可撤销。</p>
      </Modal>
    </div>
  );
};
