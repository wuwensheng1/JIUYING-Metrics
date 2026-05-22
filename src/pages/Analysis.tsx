import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Select } from '@/components/common/Select';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { Table } from '@/components/common/Table';
import { useMessageStore } from '@/stores/messageStore';
import { pushService } from '@/services/pushService';
import { aiApi } from '@/services/aiApi';
import { metricApi, MetricDTO } from '@/services/metricApi';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Activity,
  Target,
  Bell,
  FileText,
  Loader2,
  CheckCircle,
  PieChart,
  BarChart3,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface MetricData {
  date: string;
  value: number;
  change?: number;
  anomaly?: boolean;
}

interface DrillDownData {
  dimension: string;
  value: number;
  change: number;
  contribution: number;
  anomaly: boolean;
}

interface Factor {
  name: string;
  impact: number;
  correlation: number;
  description: string;
  trend: 'up' | 'down' | 'stable';
}

interface RelatedMetric {
  name: string;
  correlation: number;
  trend: 'up' | 'down';
  change: number;
}

interface AnalysisReport {
  summary: string;
  conclusions: string[];
  suggestions: string[];
  keyFindings: string[];
}

export const Analysis: React.FC = () => {
  const [metrics, setMetrics] = useState<MetricDTO[]>([]);
  const { addPushRule } = useMessageStore();

  const [selectedMetric, setSelectedMetric] = useState<string>('');
  const [timeRange, setTimeRange] = useState<string>('7d');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisSteps, setAnalysisSteps] = useState<string[]>([]);

  const [metricData, setMetricData] = useState<MetricData[]>([]);
  const [drillDownData, setDrillDownData] = useState<DrillDownData[]>([]);
  const [factors, setFactors] = useState<Factor[]>([]);
  const [relatedMetrics, setRelatedMetrics] = useState<RelatedMetric[]>([]);
  const [report, setReport] = useState<AnalysisReport | null>(null);

  const [drillDownLevel, setDrillDownLevel] = useState<'day' | 'hour' | 'minute'>('day');
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [pushConfigOpen, setPushConfigOpen] = useState(false);
  const [pushForm, setPushForm] = useState({
    field: '指标波动',
    operator: 'gt' as 'gt' | 'lt' | 'eq' | 'gte' | 'lte' | 'neq',
    value: '20',
  });

  useEffect(() => {
    metricApi.list({ page: 1, size: 1000 }).then(res => {
      setMetrics(res.records || []);
    }).catch(() => {
      toast.error('获取指标列表失败');
    });
  }, []);

  const allMetrics = useMemo(() => {
    return metrics.map(m => ({ value: m.metricName, label: m.metricName, type: m.metricType === 'derived' ? '衍生' : '原始' }));
  }, [metrics]);

  const timeRangeOptions = [
    { value: '1d', label: '最近1天' },
    { value: '7d', label: '最近7天' },
    { value: '30d', label: '最近30天' },
    { value: '90d', label: '最近90天' },
  ];

  const handleAnalyze = useCallback(async () => {
    if (!selectedMetric) {
      toast.error('请先选择要分析的指标');
      return;
    }

    setAnalyzing(true);
    setAnalysisSteps(['正在检测异常...', '分析影响因素...', '计算关联指标...', '生成分析报告...']);

    try {
      const response = await aiApi.rootCauseAnalysis({
        metricName: selectedMetric,
        timeRange,
        dimension: drillDownLevel,
      });

      const mappedMetricData: MetricData[] = response.metricData.map((point, idx) => {
        const prevValue = idx > 0 ? response.metricData[idx - 1].value : point.value;
        const change = prevValue !== 0 ? ((point.value - prevValue) / prevValue) * 100 : 0;
        return {
          date: point.time,
          value: point.value,
          change: Math.round(change * 10) / 10,
          anomaly: false,
        };
      });

      const values = mappedMetricData.map(d => d.value);
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      const stdDev = Math.sqrt(values.reduce((sq, n) => sq + Math.pow(n - mean, 2), 0) / values.length);
      mappedMetricData.forEach(d => {
        d.anomaly = d.value < mean - 2 * stdDev || d.value > mean + 2 * stdDev;
      });

      setMetricData(mappedMetricData);

      const mappedDrillDown: DrillDownData[] = response.drillDownData.map(item => ({
        dimension: item.dimension,
        value: parseFloat(String(item.value)) || 0,
        change: item.changeRate,
        contribution: item.contribution,
        anomaly: false,
      }));
      setDrillDownData(mappedDrillDown);

      const mappedFactors: Factor[] = response.factors.map(f => ({
        name: f.name,
        impact: f.impact,
        correlation: Math.min(0.5 + f.impact / 200, 0.99),
        description: f.description,
        trend: f.direction === 'up' || f.direction === 'positive' ? 'up' : f.direction === 'down' || f.direction === 'negative' ? 'down' : 'stable',
      }));
      setFactors(mappedFactors);

      const mappedRelatedMetrics: RelatedMetric[] = response.relatedMetrics.map(m => ({
        name: m.metricName,
        correlation: m.correlation,
        trend: m.trend === 'down' ? 'down' : 'up',
        change: 0,
      }));
      setRelatedMetrics(mappedRelatedMetrics);

      const report: AnalysisReport = {
        summary: response.summary,
        conclusions: [
          `${mappedFactors[0]?.name || '主要因素'}是指标变化的主要驱动因素，影响贡献度达${mappedFactors[0]?.impact || 0}%`,
          mappedFactors.length > 1 ? `${mappedFactors[1].name}也有显著影响` : '',
          `共发现${mappedRelatedMetrics.length}个关联指标`,
        ].filter(Boolean),
        suggestions: response.recommendation ? [response.recommendation] : [],
        keyFindings: mappedFactors.slice(0, 3).map((f, idx) =>
          `发现${idx + 1}：${f.name}对指标影响显著（贡献度${f.impact}%）`
        ),
      };
      setReport(report);

      setAnalysisSteps(['✓ 异常检测完成', '✓ 因素分析完成', '✓ 关联分析完成', '✓ 报告生成完成']);
      toast.success('分析完成！');

      setTimeout(() => {
        setAnalysisSteps([]);
      }, 2000);

    } catch (error: unknown) {
      toast.error('分析过程出现错误');
      setAnalysisSteps([]);
    } finally {
      setAnalyzing(false);
    }
  }, [selectedMetric, timeRange, drillDownLevel]);

  const handleDrillDownChange = useCallback(async (level: 'day' | 'hour' | 'minute') => {
    if (!selectedMetric) return;

    setDrillDownLevel(level);
    try {
      const response = await aiApi.rootCauseAnalysis({
        metricName: selectedMetric,
        timeRange,
        dimension: level,
      });

      const mappedDrillDown: DrillDownData[] = response.drillDownData.map(item => ({
        dimension: item.dimension,
        value: parseFloat(String(item.value)) || 0,
        change: item.changeRate,
        contribution: item.contribution,
        anomaly: false,
      }));

      setDrillDownData(mappedDrillDown);
    } catch (error: unknown) {
      toast.error('下钻分析失败');
    }
  }, [selectedMetric, timeRange]);

  const handleSavePushRule = async () => {
    const ruleData = {
      ruleName: `${selectedMetric} - 异常告警`,
      ruleType: 'analysis',
      field: pushForm.field,
      operator: pushForm.operator,
      thresholdValue: pushForm.value,
      status: 'enabled',
    };

    addPushRule({
      name: ruleData.ruleName,
      type: 'analysis',
      condition: {
        field: pushForm.field,
        operator: pushForm.operator,
        value: pushForm.value,
      },
      status: 'enabled',
    });

    try {
      await pushService.createPushRule(ruleData);
    } catch {
      toast.error('告警规则同步到服务端失败');
    }

    setPushConfigOpen(false);
    toast.success('告警规则已创建');
  };

  const getStatusBadge = (status: 'up' | 'down' | 'stable') => {
    switch (status) {
      case 'up':
        return <Badge status="success">上升</Badge>;
      case 'down':
        return <Badge status="error">下降</Badge>;
      default:
        return <Badge status="warning">平稳</Badge>;
    }
  };

  const metricColumns = [
    { key: 'date', title: '日期', width: 120 },
    {
      key: 'value',
      title: '指标值',
      width: 150,
      render: (value: number) => (
        <span className="font-semibold">{(value ?? 0).toLocaleString()}</span>
      ),
    },
    {
      key: 'change',
      title: '变化率',
      width: 100,
      render: (value: number) => (
        <span className={value > 0 ? 'text-red-600' : value < 0 ? 'text-green-600' : 'text-gray-600'}>
          {value > 0 ? '+' : ''}{value}%
        </span>
      ),
    },
    {
      key: 'anomaly',
      title: '状态',
      width: 100,
      render: (value: boolean) =>
        value ? (
          <Badge status="error">异常</Badge>
        ) : (
          <Badge status="success">正常</Badge>
        ),
    },
  ];

  const drillDownColumns = [
    { key: 'dimension', title: '维度', width: 120 },
    {
      key: 'value',
      title: '数值',
      width: 150,
      render: (value: number) => (
        <span className="font-semibold">{(value ?? 0).toLocaleString()}</span>
      ),
    },
    {
      key: 'change',
      title: '变化',
      width: 100,
      render: (value: number) => (
        <span className={value > 0 ? 'text-red-600' : 'text-green-600'}>
          {value > 0 ? '+' : ''}{value}%
        </span>
      ),
    },
    {
      key: 'contribution',
      title: '贡献度',
      width: 100,
      render: (value: number) => <span>{value}%</span>,
    },
    {
      key: 'anomaly',
      title: '异常',
      width: 80,
      render: (value: boolean) =>
        value ? <Badge status="warning">峰值</Badge> : null,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <Card>
        <div className="flex items-end gap-4 flex-wrap">
          <div className="w-64">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Target size={16} className="inline mr-1" />
              选择指标
            </label>
            <Select
              value={selectedMetric}
              onChange={(val) => setSelectedMetric(val as string)}
              options={[
                { value: '', label: '请选择指标' },
                ...allMetrics,
              ]}
            />
          </div>

          <div className="w-48">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Activity size={16} className="inline mr-1" />
              时间范围
            </label>
            <Select
              value={timeRange}
              onChange={(val) => setTimeRange(val as string)}
              options={timeRangeOptions}
            />
          </div>

          <Button
            onClick={handleAnalyze}
            loading={analyzing}
            disabled={!selectedMetric}
          >
            {analyzing ? '分析中...' : '开始分析'}
          </Button>

          {metricData.length > 0 && (
            <Button variant="secondary" onClick={() => handleAnalyze()}>
              <RefreshCw size={16} className="mr-1" />
              重新分析
            </Button>
          )}
        </div>
      </Card>

      {analysisSteps.length > 0 && (
        <Card title="分析进度">
          <div className="flex items-center gap-4">
            {analysisSteps.map((step, idx) => (
              <React.Fragment key={idx}>
                <div className="flex items-center gap-2">
                  {step.startsWith('✓') ? (
                    <CheckCircle size={16} className="text-emerald-600" />
                  ) : analyzing ? (
                    <Loader2 size={16} className="text-blue-600 animate-spin" />
                  ) : (
                    <Activity size={16} className="text-gray-400" />
                  )}
                  <span className={`text-sm ${step.startsWith('✓') ? 'text-emerald-700' : 'text-gray-600'}`}>
                    {step}
                  </span>
                </div>
                {idx < analysisSteps.length - 1 && <span className="text-gray-300">→</span>}
              </React.Fragment>
            ))}
          </div>
        </Card>
      )}

      {metricData.length > 0 && (
        <>
          <div className="grid grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-900">
                  {(metricData[metricData.length - 1]?.value ?? 0).toLocaleString()}
                </div>
                <div className="text-sm text-blue-700 mt-1">最新指标值</div>
                <div className={`flex items-center justify-center gap-1 mt-2 ${(metricData[metricData.length - 1]?.change || 0) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {(metricData[metricData.length - 1]?.change || 0) > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                  <span>{Math.abs(metricData[metricData.length - 1]?.change || 0)}%</span>
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-green-50 to-green-100">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-900">
                  {metricData.filter(d => d.anomaly).length}
                </div>
                <div className="text-sm text-green-700 mt-1">检测到异常</div>
                <div className="text-xs text-green-600 mt-2">
                  占比 {((metricData.filter(d => d.anomaly).length / metricData.length) * 100).toFixed(1)}%
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-orange-50 to-orange-100">
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-900">
                  {factors[0]?.name || '-'}
                </div>
                <div className="text-sm text-orange-700 mt-1">主要影响因素</div>
                <div className="text-xs text-orange-600 mt-2">
                  贡献度 {factors[0]?.impact || 0}%
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-purple-100">
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-900">
                  {relatedMetrics.filter(m => m.trend === 'up').length}
                </div>
                <div className="text-sm text-purple-700 mt-1">正相关指标</div>
                <div className="text-xs text-purple-600 mt-2">
                  共 {relatedMetrics.length} 个关联指标
                </div>
              </div>
            </Card>
          </div>

          <Card
            title={
              <div className="flex items-center justify-between w-full">
                <span className="flex items-center gap-2">
                  <Activity size={18} />
                  指标趋势分析
                </span>
                <Badge status={metricData.filter(d => d.anomaly).length > 0 ? 'warning' : 'success'}>
                  {metricData.filter(d => d.anomaly).length > 0 ? `${metricData.filter(d => d.anomaly).length}个异常点` : '无明显异常'}
                </Badge>
              </div>
            }
          >
            <Table columns={metricColumns} data={metricData} />
          </Card>

          <div className="grid grid-cols-2 gap-6">
            <Card
              title={
                <div className="flex items-center justify-between w-full">
                  <span className="flex items-center gap-2">
                    <BarChart3 size={18} />
                    下钻分析
                  </span>
                  <div className="flex gap-2">
                    {(['day', 'hour', 'minute'] as const).map(level => (
                      <button
                        key={level}
                        onClick={() => handleDrillDownChange(level)}
                        className={`px-3 py-1 text-xs rounded ${
                          drillDownLevel === level
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {level === 'day' ? '按天' : level === 'hour' ? '按时' : '按分钟'}
                      </button>
                    ))}
                  </div>
                </div>
              }
            >
              <Table columns={drillDownColumns} data={drillDownData} />
            </Card>

            <Card
              title={
                <span className="flex items-center gap-2">
                  <PieChart size={18} />
                  影响因素分析
                </span>
              }
            >
              <div className="space-y-4">
                {factors.slice(0, 5).map((factor, idx) => (
                  <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-900">{factor.name}</span>
                      <Badge status={factor.trend === 'up' ? 'success' : factor.trend === 'down' ? 'error' : 'warning'} size="sm">
                        贡献 {factor.impact}%
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{factor.description}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>相关性: {((factor.correlation ?? 0) * 100).toFixed(0)}%</span>
                      <span className={`flex items-center gap-1 ${factor.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                        {factor.trend === 'up' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        趋势{factor.trend === 'up' ? '上升' : '下降'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card
            title={
              <span className="flex items-center gap-2">
                <Activity size={18} />
                关联指标分析
              </span>
            }
          >
            <div className="grid grid-cols-5 gap-4">
              {relatedMetrics.map((metric, idx) => (
                <div key={idx} className="p-4 bg-gray-50 rounded-lg text-center">
                  <div className="font-medium text-gray-900 mb-2">{metric.name}</div>
                  {getStatusBadge(metric.trend)}
                  <div className="text-sm text-gray-600 mt-2">
                    相关性: {((metric.correlation ?? 0) * 100).toFixed(0)}%
                  </div>
                  <div className={`text-xs mt-1 ${metric.change > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {metric.change > 0 ? '+' : ''}{metric.change}%
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {report && (
            <Card
              title={
                <div className="flex items-center justify-between w-full">
                  <span className="flex items-center gap-2">
                    <FileText size={18} />
                    分析报告
                  </span>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setReportModalOpen(true)}>
                      查看详情
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setPushConfigOpen(true)}>
                      <Bell size={14} className="mr-1" />
                      配置告警
                    </Button>
                  </div>
                </div>
              }
            >
              <div className="space-y-4">
                <div className="p-4 bg-gradient-to-r from-blue-50 to-emerald-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">📊 分析摘要</h4>
                  <p className="text-sm text-gray-700">{report.summary}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">🔍 主要结论</h4>
                    <ul className="space-y-2">
                      {report.conclusions.slice(0, 3).map((conclusion, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                          <span className="text-emerald-600">✓</span>
                          {conclusion}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">💡 优化建议</h4>
                    <ul className="space-y-2">
                      {report.suggestions.slice(0, 3).map((suggestion, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                          <span className="text-blue-600">{idx + 1}.</span>
                          {suggestion}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </>
      )}

      {metricData.length === 0 && !analyzing && (
        <Card>
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Activity size={64} className="mb-4" />
            <h3 className="text-lg font-medium text-gray-600 mb-2">根因分析</h3>
            <p className="text-sm text-center max-w-md">
              选择指标和时间范围，系统将自动进行异常检测、因素分析、关联分析和报告生成
            </p>
          </div>
        </Card>
      )}

      <Modal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="完整分析报告"
      >
        {report && (
          <div className="space-y-6">
            <div className="p-4 bg-gradient-to-r from-blue-50 to-emerald-50 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-2">📊 分析摘要</h4>
              <p className="text-sm text-gray-700">{report.summary}</p>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">🔍 主要结论</h4>
              <ul className="space-y-2">
                {report.conclusions.map((conclusion, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="text-emerald-600 font-bold">{idx + 1}.</span>
                    {conclusion}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">💡 优化建议</h4>
              <ul className="space-y-2">
                {report.suggestions.map((suggestion, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="text-blue-600 font-bold">{idx + 1}.</span>
                    {suggestion}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">🔑 关键发现</h4>
              <ul className="space-y-2">
                {report.keyFindings.map((finding, idx) => (
                  <li key={idx} className="text-sm text-gray-700">{finding}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={pushConfigOpen}
        onClose={() => setPushConfigOpen(false)}
        title="配置异常告警"
      >
        <div className="space-y-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="text-sm text-gray-600">
              <div className="font-medium mb-2">监控指标：{selectedMetric}</div>
              <div>当指标出现异常波动时，发送告警通知</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">告警条件</label>
              <Select
                value={pushForm.field}
                onChange={(val) => setPushForm({ ...pushForm, field: val as string })}
                options={[
                  { value: '指标波动', label: '指标波动' },
                  { value: '指标值', label: '指标值' },
                  { value: '异常天数', label: '异常天数' },
                ]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">比较方式</label>
              <Select
                value={pushForm.operator}
                onChange={(val) => setPushForm({ ...pushForm, operator: val as 'gt' | 'lt' | 'eq' | 'gte' | 'lte' | 'neq' })}
                options={[
                  { value: 'gt', label: '大于' },
                  { value: 'gte', label: '大于等于' },
                  { value: 'lt', label: '小于' },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">阈值</label>
            <input
              type="number"
              value={pushForm.value}
              onChange={(e) => setPushForm({ ...pushForm, value: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="请输入阈值"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setPushConfigOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSavePushRule}>
            创建告警
          </Button>
        </div>
      </Modal>
    </div>
  );
};
