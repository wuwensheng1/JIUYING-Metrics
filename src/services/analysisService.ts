import { aiApi, RootCauseResponse } from './aiApi';
import { apiGet } from './api';

export interface MetricData {
  date: string;
  value: number;
  change?: number;
  anomaly?: boolean;
}

export interface DrillDownData {
  dimension: string;
  value: number;
  change: number;
  contribution: number;
  anomaly: boolean;
}

export interface Factor {
  name: string;
  impact: number;
  correlation: number;
  description: string;
  trend: 'up' | 'down' | 'stable';
}

export interface RelatedMetric {
  name: string;
  correlation: number;
  trend: 'up' | 'down';
  change: number;
}

export interface AnalysisReport {
  summary: string;
  conclusions: string[];
  suggestions: string[];
  keyFindings: string[];
}

interface MetricTrendResponse {
  metricCode: string;
  metricName: string;
  data: Array<{
    time: string;
    value: number;
  }>;
}

function mapRootCauseToMetricData(response: RootCauseResponse): MetricData[] {
  if (!response.metricData || response.metricData.length === 0) return [];

  return response.metricData.map((point, idx, arr) => {
    const prevValue = idx > 0 ? arr[idx - 1].value : point.value;
    const change = prevValue !== 0 ? ((point.value - prevValue) / prevValue) * 100 : 0;

    return {
      date: point.time,
      value: point.value,
      change: Math.round(change * 10) / 10,
      anomaly: false,
    };
  });
}

function mapRootCauseToDrillDown(response: RootCauseResponse): DrillDownData[] {
  if (!response.drillDownData || response.drillDownData.length === 0) return [];

  return response.drillDownData.map(item => ({
    dimension: item.value || item.dimension,
    value: 0,
    change: item.changeRate || 0,
    contribution: item.contribution || 0,
    anomaly: Math.abs(item.changeRate || 0) > 30,
  }));
}

function mapRootCauseToFactors(response: RootCauseResponse): Factor[] {
  if (!response.factors || response.factors.length === 0) return [];

  return response.factors.map(f => ({
    name: f.name,
    impact: f.impact || 0,
    correlation: 0,
    description: f.description || '',
    trend: (f.direction === 'up' ? 'up' : f.direction === 'down' ? 'down' : 'stable') as 'up' | 'down' | 'stable',
  }));
}

function mapRootCauseToRelatedMetrics(response: RootCauseResponse): RelatedMetric[] {
  if (!response.relatedMetrics || response.relatedMetrics.length === 0) return [];

  return response.relatedMetrics.map(m => ({
    name: m.metricName,
    correlation: m.correlation || 0,
    trend: (m.trend === 'up' ? 'up' : 'down') as 'up' | 'down',
    change: 0,
  }));
}

function mapRootCauseToReport(response: RootCauseResponse): AnalysisReport {
  const summary = response.summary || '分析完成';
  const recommendation = response.recommendation || '';

  return {
    summary,
    conclusions: [
      summary,
      ...(response.factors?.length
        ? [`${response.factors[0].name}是指标变化的主要驱动因素，影响贡献度达${response.factors[0].impact}%`]
        : []),
    ],
    suggestions: recommendation
      ? [recommendation, '可进一步细化分析维度，定位具体影响环节', '建议建立长期监控机制，及时发现指标波动']
      : ['可进一步细化分析维度，定位具体影响环节', '建议建立长期监控机制，及时发现指标波动'],
    keyFindings: (response.factors || []).slice(0, 3).map((f, idx) =>
      `发现${idx + 1}：${f.name}对指标影响显著（贡献度${f.impact}%）`
    ),
  };
}

class AnalysisService {
  private cachedRootCause: RootCauseResponse | null = null;

  async generateMetricData(days: number, metric: string): Promise<MetricData[]> {
    try {
      const response = await apiGet<MetricTrendResponse>('/query/metric-trend', {
        metricCode: metric,
        days,
      });
      if (response.data && response.data.length > 0) {
        return response.data.map((point, idx, arr) => {
          const prevValue = idx > 0 ? arr[idx - 1].value : point.value;
          const change = prevValue !== 0 ? ((point.value - prevValue) / prevValue) * 100 : 0;
          return {
            date: point.time,
            value: point.value,
            change: Math.round(change * 10) / 10,
            anomaly: false,
          };
        });
      }
    } catch (error) { console.error('[AnalysisService] generateMetricData failed:', error); }

    if (this.cachedRootCause) {
      return mapRootCauseToMetricData(this.cachedRootCause);
    }

    return [];
  }

  detectAnomalies(data: MetricData[]): MetricData[] {
    const values = data.map(d => d.value);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const stdDev = Math.sqrt(
      values.reduce((sq, n) => sq + Math.pow(n - mean, 2), 0) / values.length
    );

    return data.map(item => ({
      ...item,
      anomaly: item.value < mean - 2 * stdDev || item.value > mean + 2 * stdDev,
    }));
  }

  async analyzeDrillDown(metric: string, dimension: 'day' | 'hour' | 'minute'): Promise<DrillDownData[]> {
    if (this.cachedRootCause?.drillDownData) {
      return mapRootCauseToDrillDown(this.cachedRootCause);
    }
    return [];
  }

  async analyzeFactors(metric: string, anomalyDate: string): Promise<Factor[]> {
    if (this.cachedRootCause?.factors) {
      return mapRootCauseToFactors(this.cachedRootCause);
    }
    return [];
  }

  async analyzeRelatedMetrics(metric: string): Promise<RelatedMetric[]> {
    if (this.cachedRootCause?.relatedMetrics) {
      return mapRootCauseToRelatedMetrics(this.cachedRootCause);
    }
    return [];
  }

  async generateReport(
    metric: string,
    data: MetricData[],
    factors: Factor[],
    relatedMetrics: RelatedMetric[]
  ): Promise<AnalysisReport> {
    if (this.cachedRootCause) {
      return mapRootCauseToReport(this.cachedRootCause);
    }
    return { summary: '', conclusions: [], suggestions: [], keyFindings: [] };
  }

  async fullAnalysis(metric: string, days: number): Promise<{
    data: MetricData[];
    drillDown: DrillDownData[];
    factors: Factor[];
    relatedMetrics: RelatedMetric[];
    report: AnalysisReport;
  }> {
    try {
      const response = await aiApi.rootCauseAnalysis({ metricName: metric });
      this.cachedRootCause = response;

      const data = mapRootCauseToMetricData(response);
      const drillDown = mapRootCauseToDrillDown(response);
      const factors = mapRootCauseToFactors(response);
      const relatedMetrics = mapRootCauseToRelatedMetrics(response);
      const report = mapRootCauseToReport(response);

      return {
        data: data.length > 0 ? this.detectAnomalies(data) : [],
        drillDown,
        factors,
        relatedMetrics,
        report,
      };
    } catch (error) {
      console.error('[AnalysisService] fullAnalysis failed:', error);
      this.cachedRootCause = null;
      return {
        data: [],
        drillDown: [],
        factors: [],
        relatedMetrics: [],
        report: { summary: '', conclusions: [], suggestions: [], keyFindings: [] },
      };
    }
  }

  private formatNumber(num: number): string {
    if (num >= 100000000) return (num / 100000000).toFixed(2) + '亿';
    if (num >= 10000) return (num / 10000).toFixed(2) + '万';
    return num.toLocaleString();
  }
}

export const analysisService = new AnalysisService();
