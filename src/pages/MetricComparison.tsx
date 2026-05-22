import React, { useState, useMemo, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Sparkles,
  GitCompareArrows,
  Calendar,
  Building2,
  Loader2,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Select';
import { Badge } from '../components/common/Badge';
import { metricApi, MetricDTO } from '@/services/metricApi';
import { aiApi } from '@/services/aiApi';
import { queryApi } from '@/services/queryApi';
import toast from 'react-hot-toast';

type ComparisonDimension = 'organization' | 'time';
type ComparisonMode = 'horizontal' | 'vertical' | 'trend';

interface HorizontalData {
  name: string;
  value: number;
  momChange: number;
  yoyChange: number;
  diffFromAvg: number;
}

interface VerticalData {
  period: string;
  value: number;
  momChange: number;
  yoyChange: number;
  diffFromAvg: number;
}

interface TrendData {
  month: string;
  value: number;
  momChange: number;
  yoyChange: number;
}

interface InsightItem {
  id: number;
  type: 'positive' | 'negative' | 'neutral';
  content: string;
}

const defaultMetricOptions = [
  { value: 'sales_amount', label: '销售额' },
  { value: 'order_count', label: '订单数' },
  { value: 'customer_count', label: '客户数' },
  { value: 'avg_order_value', label: '客单价' },
  { value: 'conversion_rate', label: '转化率' },
  { value: 'gross_profit_rate', label: '毛利率' },
];

const dimensionOptions = [
  { value: 'organization', label: '组织维度' },
  { value: 'time', label: '时间维度' },
];

const modeOptions = [
  { value: 'horizontal', label: '横向对比' },
  { value: 'vertical', label: '纵向对比' },
  { value: 'trend', label: '趋势对比' },
];

const barColors = [
  'bg-blue-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-violet-500',
  'bg-rose-500',
  'bg-cyan-500',
];

const formatValue = (metric: string, value: number): string => {
  const safeValue = value ?? 0;
  if (metric === 'conversion_rate' || metric === 'gross_profit_rate') {
    return `${safeValue}%`;
  }
  if (safeValue >= 10000) {
    return `${(safeValue / 10000).toFixed(1)}万`;
  }
  return safeValue.toLocaleString();
};

const ChangeIndicator: React.FC<{ value: number }> = ({ value }) => {
  const safeValue = value ?? 0;
  if (safeValue > 0) {
    return (
      <span className="inline-flex items-center text-emerald-600 text-sm font-medium">
        <ArrowUpRight size={14} className="mr-0.5" />
        {safeValue.toFixed(1)}%
      </span>
    );
  }
  if (safeValue < 0) {
    return (
      <span className="inline-flex items-center text-red-600 text-sm font-medium">
        <ArrowDownRight size={14} className="mr-0.5" />
        {Math.abs(safeValue).toFixed(1)}%
      </span>
    );
  }
  return (
    <span className="inline-flex items-center text-gray-400 text-sm font-medium">
      <Minus size={14} className="mr-0.5" />
      0%
    </span>
  );
};

const DiffBadge: React.FC<{ value: number }> = ({ value }) => {
  const safeValue = value ?? 0;
  if (safeValue > 5) {
    return <Badge status="success" size="sm">高于均值{safeValue.toFixed(1)}%</Badge>;
  }
  if (safeValue < -5) {
    return <Badge status="error" size="sm">低于均值{Math.abs(safeValue).toFixed(1)}%</Badge>;
  }
  return <Badge status="default" size="sm">接近均值</Badge>;
};

export const MetricComparison: React.FC = () => {
  const [selectedMetric, setSelectedMetric] = useState('sales_amount');
  const [selectedDimension, setSelectedDimension] = useState<ComparisonDimension>('organization');
  const [selectedMode, setSelectedMode] = useState<ComparisonMode>('horizontal');
  const [metricOptions, setMetricOptions] = useState(defaultMetricOptions);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [queryLoading, setQueryLoading] = useState(false);
  const [realHorizontalData, setRealHorizontalData] = useState<HorizontalData[]>([]);
  const [realVerticalData, setRealVerticalData] = useState<VerticalData[]>([]);
  const [realTrendData, setRealTrendData] = useState<TrendData[]>([]);
  const [realInsights, setRealInsights] = useState<InsightItem[]>([]);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const result = await metricApi.list({ page: 1, size: 100 });
        const options = result.records.map((m: MetricDTO) => ({
          value: m.metricCode,
          label: m.metricName,
        }));
        if (options.length > 0) {
          setMetricOptions(options);
          setSelectedMetric(options[0].value);
        }
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '获取指标列表失败');
      } finally {
        setMetricsLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  const fetchRealData = async (metricCode: string, metricLabel: string) => {
    setQueryLoading(true);
    try {
      try {
        if (selectedMode === 'horizontal' || selectedDimension === 'organization') {
          const resp = await queryApi.getMetricComparison({
            metricCode,
            dimension: 'organization',
            mode: 'horizontal',
          });
          if (resp && resp.items && resp.items.length > 0) {
            const avg = resp.items.reduce((s: number, r: Record<string, unknown>) => s + (Number(r.value) || 0), 0) / resp.items.length;
            const data: HorizontalData[] = resp.items.map((r: Record<string, unknown>) => {
              const val = Number(r.value) || 0;
              const mom = Number(r.momChange) || 0;
              const yoy = Number(r.yoyChange) || 0;
              return {
                name: String(r.name || '未知'),
                value: val,
                momChange: mom,
                yoyChange: yoy,
                diffFromAvg: avg > 0 ? ((val - avg) / avg) * 100 : 0,
              };
            });
            setRealHorizontalData(data);
            if (resp.insights && resp.insights.length > 0) {
              setRealInsights(resp.insights.map((ins) => ({
                id: ins.id,
                type: (['positive', 'negative', 'neutral'].includes(ins.type) ? ins.type : 'neutral') as 'positive' | 'negative' | 'neutral',
                content: ins.content,
              })));
            } else {
              const insights: InsightItem[] = [];
              data.forEach((d, i) => {
                if (d.momChange > 10) insights.push({ id: i * 3 + 1, type: 'positive', content: `${d.name}${metricLabel}环比增长${d.momChange.toFixed(1)}%，表现突出` });
                if (d.momChange < -5) insights.push({ id: i * 3 + 2, type: 'negative', content: `${d.name}${metricLabel}环比下降${Math.abs(d.momChange).toFixed(1)}%，需重点关注` });
              });
              setRealInsights(insights.length > 0 ? insights : [{ id: 1, type: 'neutral', content: `共查询到${data.length}个业务域的${metricLabel}数据` }]);
            }
            setQueryLoading(false);
            return;
          }
        } else if (selectedMode === 'vertical') {
          const resp = await queryApi.getMetricData({
            metricCode,
            dimension: 'time',
          });
          if (resp && resp.items && resp.items.length > 0) {
            const avg = resp.items.reduce((s: number, r) => s + (Number(r.value) || 0), 0) / resp.items.length;
            const data: VerticalData[] = resp.items.map((r) => ({
              period: String(r.period || r.name || ''),
              value: Number(r.value) || 0,
              momChange: Number(r.momChange) || 0,
              yoyChange: Number(r.yoyChange) || 0,
              diffFromAvg: avg > 0 ? ((Number(r.value) - avg) / avg) * 100 : 0,
            }));
            setRealVerticalData(data);
            setQueryLoading(false);
            return;
          }
        } else {
          const resp = await queryApi.getMetricTrend({
            metricCode,
            months: 12,
          });
          if (resp && resp.items && resp.items.length > 0) {
            const data: TrendData[] = resp.items.map((r) => ({
              month: String(r.month || r.period || ''),
              value: Number(r.value) || 0,
              momChange: Number(r.momChange) || 0,
              yoyChange: Number(r.yoyChange) || 0,
            }));
            setRealTrendData(data);
            setQueryLoading(false);
            return;
          }
        }
      } catch {
        toast.error('查询接口异常，尝试备用方式');
      }

      if (selectedMode === 'horizontal' || selectedDimension === 'organization') {
        const resp = await aiApi.nl2Sql({
          question: `按业务域对比${metricLabel}的指标值和环比变化`,
        });
        if (resp.result && resp.result.length > 0) {
          const avg = resp.result.reduce((s: number, r: Record<string, unknown>) => s + (Number(r['指标值']) || 0), 0) / resp.result.length;
          const data: HorizontalData[] = resp.result.map((r: Record<string, unknown>) => {
            const val = Number(r['指标值']) || 0;
            const mom = Number(r['环比变化']) || 0;
            const yoy = Number(r['同比变化']) || 0;
            return {
              name: String(r['业务域'] || r['维度类型'] || '未知'),
              value: val,
              momChange: mom,
              yoyChange: yoy,
              diffFromAvg: avg > 0 ? ((val - avg) / avg) * 100 : 0,
            };
          });
          setRealHorizontalData(data);
          const insights: InsightItem[] = [];
          data.forEach((d, i) => {
            if (d.momChange > 10) insights.push({ id: i * 3 + 1, type: 'positive', content: `${d.name}${metricLabel}环比增长${d.momChange.toFixed(1)}%，表现突出` });
            if (d.momChange < -5) insights.push({ id: i * 3 + 2, type: 'negative', content: `${d.name}${metricLabel}环比下降${Math.abs(d.momChange).toFixed(1)}%，需重点关注` });
            if (d.diffFromAvg > 10) insights.push({ id: i * 3 + 3, type: 'neutral', content: `${d.name}${metricLabel}高于均值${d.diffFromAvg.toFixed(1)}%` });
          });
          setRealInsights(insights.length > 0 ? insights : [{ id: 1, type: 'neutral', content: `共查询到${data.length}个业务域的${metricLabel}数据` }]);
        }
      } else if (selectedMode === 'vertical') {
        const resp = await aiApi.nl2Sql({
          question: `按日期统计${metricLabel}的指标值和环比变化`,
        });
        if (resp.result && resp.result.length > 0) {
          const avg = resp.result.reduce((s: number, r: Record<string, unknown>) => s + (Number(r['指标值']) || 0), 0) / resp.result.length;
          const data: VerticalData[] = resp.result.map((r: Record<string, unknown>) => {
            const val = Number(r['指标值']) || 0;
            const mom = Number(r['环比变化']) || 0;
            const yoy = Number(r['同比变化']) || 0;
            return {
              period: String(r['统计日期'] || r['日期'] || ''),
              value: val,
              momChange: mom,
              yoyChange: yoy,
              diffFromAvg: avg > 0 ? ((val - avg) / avg) * 100 : 0,
            };
          });
          setRealVerticalData(data);
        }
      } else {
        const resp = await aiApi.nl2Sql({
          question: `最近12个月${metricLabel}的趋势变化`,
        });
        if (resp.result && resp.result.length > 0) {
          const data: TrendData[] = resp.result.map((r: Record<string, unknown>) => ({
            month: String(r['统计日期'] || r['日期'] || ''),
            value: Number(r['指标值']) || 0,
            momChange: Number(r['环比变化']) || 0,
            yoyChange: Number(r['同比变化']) || 0,
          }));
          setRealTrendData(data);
        }
      }
    } catch {
      toast.error('分析失败');
    } finally {
      setQueryLoading(false);
    }
  };

  const currentHorizontalData = realHorizontalData;
  const currentVerticalData = realVerticalData;
  const currentTrendData = realTrendData;
  const currentInsights = realInsights;

  const metricLabel = metricOptions.find((m) => m.value === selectedMetric)?.label || '';

  const handleDimensionChange = (val: string | number) => {
    const dim = val as ComparisonDimension;
    setSelectedDimension(dim);
    if (dim === 'organization') {
      setSelectedMode('horizontal');
    } else {
      setSelectedMode('vertical');
    }
  };

  const handleModeChange = (val: string | number) => {
    setSelectedMode(val as ComparisonMode);
  };

  const horizontalMaxValue = useMemo(() => {
    if (currentHorizontalData.length === 0) return 1;
    return Math.max(...currentHorizontalData.map((d) => d.value));
  }, [currentHorizontalData]);

  const verticalMaxValue = useMemo(() => {
    if (currentVerticalData.length === 0) return 1;
    return Math.max(...currentVerticalData.map((d) => d.value));
  }, [currentVerticalData]);

  const trendMinMax = useMemo(() => {
    if (currentTrendData.length === 0) return { min: 0, max: 1 };
    const values = currentTrendData.map((d) => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const padding = (max - min) * 0.15;
    return { min: min - padding, max: max + padding };
  }, [currentTrendData]);

  const renderHorizontalChart = () => {
    const avg = currentHorizontalData.reduce((s, d) => s + d.value, 0) / currentHorizontalData.length;

    return (
      <div className="space-y-4">
        {currentHorizontalData.map((item, idx) => {
          const widthPercent = (item.value / horizontalMaxValue) * 100;
          return (
            <div key={item.name} className="flex items-center gap-4">
              <div className="w-20 text-sm text-gray-700 text-right font-medium shrink-0">
                {item.name}
              </div>
              <div className="flex-1 relative">
                <div className="h-8 bg-gray-100 rounded-md overflow-hidden">
                  <div
                    className={`h-full rounded-md transition-all duration-500 ${barColors[idx % barColors.length]}`}
                    style={{ width: `${widthPercent}%` }}
                  />
                </div>
                {avg > 0 && (
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-red-400 border-l border-dashed border-red-400"
                    style={{ left: `${(avg / horizontalMaxValue) * 100}%` }}
                    title={`均值: ${formatValue(selectedMetric, avg)}`}
                  />
                )}
              </div>
              <div className="w-24 text-sm font-semibold text-gray-900 text-right shrink-0">
                {formatValue(selectedMetric, item.value)}
              </div>
            </div>
          );
        })}
        <div className="flex items-center gap-2 mt-2 pl-24">
          <div className="w-0.5 h-3 bg-red-400" />
          <span className="text-xs text-gray-500">均值线</span>
        </div>
      </div>
    );
  };

  const renderVerticalChart = () => {
    const avg = currentVerticalData.reduce((s, d) => s + d.value, 0) / currentVerticalData.length;

    return (
      <div className="flex items-end justify-around gap-4" style={{ height: 260 }}>
        {currentVerticalData.map((item, idx) => {
          const heightPercent = (item.value / verticalMaxValue) * 100;
          return (
            <div key={item.period} className="flex flex-col items-center flex-1">
              <span className="text-xs font-semibold text-gray-900 mb-1">
                {formatValue(selectedMetric, item.value)}
              </span>
              <div className="w-full flex items-end" style={{ height: 200 }}>
                <div
                  className={`w-full rounded-t-md transition-all duration-500 ${barColors[idx % barColors.length]}`}
                  style={{ height: `${heightPercent}%` }}
                />
              </div>
              <span className="text-xs text-gray-500 mt-2 text-center">{item.period}</span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderTrendChart = () => {
    const { min, max } = trendMinMax;
    const range = max - min || 1;

    const points = currentTrendData.map((item, idx) => {
      const x = (idx / (currentTrendData.length - 1 || 1)) * 760 + 20;
      const y = 220 - ((item.value - min) / range) * 200;
      return `${x},${y}`;
    }).join(' ');

    const areaPath = `M 20,220 L ${currentTrendData.map((item, idx) => {
      const x = (idx / (currentTrendData.length - 1 || 1)) * 760 + 20;
      const y = 220 - ((item.value - min) / range) * 200;
      return `${x},${y}`;
    }).join(' L ')} L ${((currentTrendData.length - 1) / (currentTrendData.length - 1 || 1)) * 760 + 20},220 Z`;

    return (
      <div className="relative" style={{ height: 300 }}>
        <svg className="w-full h-full" viewBox="0 0 800 260" preserveAspectRatio="none">
          <defs>
            <linearGradient id="trendGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(59, 130, 246, 0.25)" />
              <stop offset="100%" stopColor="rgba(59, 130, 246, 0.02)" />
            </linearGradient>
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = 220 - ratio * 200;
            const val = min + ratio * range;
            return (
              <g key={ratio}>
                <line x1="20" y1={y} x2="780" y2={y} stroke="#f3f4f6" strokeWidth="1" />
                <text x="12" y={y + 4} fontSize="10" fill="#9ca3af" textAnchor="end">
                  {formatValue(selectedMetric, Math.round(val))}
                </text>
              </g>
            );
          })}
          <path d={areaPath} fill="url(#trendGradient)" />
          <polyline
            points={points}
            fill="none"
            stroke="rgba(59, 130, 246, 0.9)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {currentTrendData.map((item, idx) => {
            const x = (idx / (currentTrendData.length - 1 || 1)) * 760 + 20;
            const y = 220 - ((item.value - min) / range) * 200;
            return (
              <g key={idx}>
                <circle cx={x} cy={y} r="5" fill="white" stroke="rgba(59, 130, 246, 0.9)" strokeWidth="2" />
                <title>{`${item.month}: ${formatValue(selectedMetric, item.value)}`}</title>
              </g>
            );
          })}
        </svg>
        <div className="absolute bottom-0 left-8 right-0 flex justify-between">
          {currentTrendData.map((item, idx) => (
            <span key={idx} className="text-xs text-gray-500">{item.month.slice(5)}</span>
          ))}
        </div>
      </div>
    );
  };

  const renderEmptyState = () => (
    <div className="flex flex-col items-center justify-center py-16 text-gray-400">
      <GitCompareArrows size={48} className="mb-4 opacity-30" />
      <p className="text-lg font-medium">暂无数据</p>
      <p className="text-sm mt-1">请先选择指标进行对比分析</p>
    </div>
  );

  const renderComparisonChart = () => {
    const hasData = selectedMode === 'horizontal'
      ? currentHorizontalData.length > 0
      : selectedMode === 'vertical'
        ? currentVerticalData.length > 0
        : currentTrendData.length > 0;
    if (!hasData) return renderEmptyState();
    if (selectedMode === 'horizontal') return renderHorizontalChart();
    if (selectedMode === 'vertical') return renderVerticalChart();
    return renderTrendChart();
  };

  const renderTable = () => {
    const hasData = selectedMode === 'horizontal'
      ? currentHorizontalData.length > 0
      : selectedMode === 'vertical'
        ? currentVerticalData.length > 0
        : currentTrendData.length > 0;
    if (!hasData) return renderEmptyState();

    if (selectedMode === 'horizontal') {
      const sorted = [...currentHorizontalData].sort((a, b) => b.value - a.value);
      return (
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">排名</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">组织</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">指标值</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">环比</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">同比</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">与均值差异</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {sorted.map((item, idx) => (
              <tr key={item.name} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                    idx === 0 ? 'bg-amber-100 text-amber-700' :
                    idx === 1 ? 'bg-gray-200 text-gray-700' :
                    idx === 2 ? 'bg-orange-100 text-orange-700' :
                    'bg-gray-100 text-gray-500'
                  }`}>
                    {idx + 1}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">{item.name}</td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">
                  {formatValue(selectedMetric, item.value)}
                </td>
                <td className="px-4 py-3 text-right"><ChangeIndicator value={item.momChange} /></td>
                <td className="px-4 py-3 text-right"><ChangeIndicator value={item.yoyChange} /></td>
                <td className="px-4 py-3 text-center"><DiffBadge value={item.diffFromAvg} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (selectedMode === 'vertical') {
      return (
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">排名</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">时间段</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">指标值</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">环比</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">同比</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">与均值差异</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {currentVerticalData.map((item, idx) => (
              <tr key={item.period} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold bg-gray-100 text-gray-500">
                    {idx + 1}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">{item.period}</td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">
                  {formatValue(selectedMetric, item.value)}
                </td>
                <td className="px-4 py-3 text-right"><ChangeIndicator value={item.momChange} /></td>
                <td className="px-4 py-3 text-right"><ChangeIndicator value={item.yoyChange} /></td>
                <td className="px-4 py-3 text-center"><DiffBadge value={item.diffFromAvg} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    return (
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">月份</th>
            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">指标值</th>
            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">环比</th>
            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">同比</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {currentTrendData.map((item) => (
            <tr key={item.month} className="hover:bg-gray-50">
              <td className="px-4 py-3 font-medium text-gray-900">{item.month}</td>
              <td className="px-4 py-3 text-right font-semibold text-gray-900">
                {formatValue(selectedMetric, item.value)}
              </td>
              <td className="px-4 py-3 text-right"><ChangeIndicator value={item.momChange} /></td>
              <td className="px-4 py-3 text-right"><ChangeIndicator value={item.yoyChange} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  const modeConfig = {
    horizontal: { label: '横向对比', icon: <Building2 size={18} />, desc: `各基地${metricLabel}对比` },
    vertical: { label: '纵向对比', icon: <Calendar size={18} />, desc: `${metricLabel}不同时间段对比` },
    trend: { label: '趋势对比', icon: <TrendingUp size={18} />, desc: `${metricLabel}近12个月趋势` },
  };

  const currentModeConfig = modeConfig[selectedMode];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">指标对标分析</h1>
        <p className="text-sm text-gray-500 mt-1">多维度对标分析指标表现，发现差距与机会</p>
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700 shrink-0">对标指标</label>
            {metricsLoading ? (
              <Loader2 size={16} className="animate-spin text-gray-400" />
            ) : (
            <Select
              value={selectedMetric}
              onChange={(val) => setSelectedMetric(val as string)}
              options={metricOptions}
              className="w-40"
            />
            )}
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700 shrink-0">对标维度</label>
            <Select
              value={selectedDimension}
              onChange={handleDimensionChange}
              options={dimensionOptions}
              className="w-36"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700 shrink-0">对比方式</label>
            <Select
              value={selectedMode}
              onChange={handleModeChange}
              options={modeOptions}
              className="w-36"
            />
          </div>
          <div className="ml-auto">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchRealData(selectedMetric, metricLabel)}
              disabled={queryLoading}
            >
              {queryLoading ? (
                <Loader2 size={14} className="mr-1 animate-spin" />
              ) : (
                <GitCompareArrows size={14} className="mr-1" />
              )}
              {queryLoading ? '查询中...' : '开始对标'}
            </Button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              {currentModeConfig.icon}
              {currentModeConfig.label} - {currentModeConfig.desc}
            </h2>
            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
              {Object.entries(modeConfig).map(([key, config]) => (
                <button
                  key={key}
                  onClick={() => setSelectedMode(key as ComparisonMode)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    selectedMode === key
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {config.icon}
                  <span className="hidden sm:inline">{config.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="p-6">
          {renderComparisonChart()}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <BarChart3 className="text-blue-600" size={20} />
            对标结果明细
          </h2>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {renderTable()}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Sparkles className="text-amber-500" size={20} />
              对标洞察
            </h2>
            <Badge status="info" size="sm">AI 生成</Badge>
          </div>
        </div>
        <div className="p-4 space-y-3">
          {currentInsights.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <Sparkles size={32} className="mb-2 opacity-30" />
              <p className="text-sm">暂无洞察数据，请先进行对标分析</p>
            </div>
          ) : (
            currentInsights.map((insight) => {
              const styleMap = {
                positive: 'bg-emerald-50 border-emerald-200 text-emerald-800',
                negative: 'bg-red-50 border-red-200 text-red-800',
                neutral: 'bg-blue-50 border-blue-200 text-blue-800',
              };
              const iconMap = {
                positive: <ArrowUpRight size={16} className="text-emerald-600" />,
                negative: <ArrowDownRight size={16} className="text-red-600" />,
                neutral: <Minus size={16} className="text-blue-600" />,
              };
              return (
                <div
                  key={insight.id}
                  className={`flex items-start gap-3 p-3 rounded-lg border ${styleMap[insight.type]}`}
                >
                  <div className="mt-0.5 shrink-0">{iconMap[insight.type]}</div>
                  <span className="text-sm leading-relaxed">{insight.content}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
