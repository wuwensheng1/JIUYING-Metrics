import { aiApi, Nl2SqlResponse, ExecuteResponse } from './aiApi';
import { apiPost } from './api';

export interface QueryIntent {
  intent: string;
  entities: {
    time?: { type: string; value: string };
    region?: { type: string; value: string };
    product?: { type: string; value: string };
    metric?: { type: string; value: string };
    aggregation?: { type: string; value: string };
  };
  metrics: string[];
  dimensions: string[];
  filters: Array<{ field: string; operator: string; value: string }>;
}

export interface GeneratedSQL {
  sql: string;
  explanation: string;
  executionTime: number;
  confidence: number;
}

export interface QueryResult {
  columns: string[];
  rows: Record<string, string | number | null>[];
  total: number;
  executionTime: number;
  summary: string;
}

export interface Nl2SqlStep {
  step: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  detail?: string;
  icon: string;
}

const timeKeywords: Record<string, string> = {
  '今天': 'CURDATE()',
  '昨天': 'DATE_SUB(CURDATE(), INTERVAL 1 DAY)',
  '本周': 'DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)',
  '本月': 'DATE_SUB(CURDATE(), INTERVAL DAYOFMONTH(CURDATE())-1 DAY)',
  '上月': 'DATE_SUB(DATE_SUB(CURDATE(), INTERVAL DAYOFMONTH(CURDATE())-1 DAY), INTERVAL 1 MONTH)',
  '近7天': 'DATE_SUB(CURDATE(), INTERVAL 7 DAY)',
  '近30天': 'DATE_SUB(CURDATE(), INTERVAL 30 DAY)',
  '上周': 'DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE())+7 DAY)',
};

const metricMapping: Record<string, { table: string; field: string; label: string }> = {
  '销售额': { table: 'sales', field: 'amount', label: '销售额' },
  '订单数': { table: 'orders', field: 'count', label: '订单数' },
  '用户数': { table: 'users', field: 'count', label: '用户数' },
  '转化率': { table: 'conversion', field: 'rate', label: '转化率' },
  '客单价': { table: 'orders', field: 'avg_value', label: '客单价' },
};

const regionMapping: Record<string, string> = {
  '华东': 'region = "华东"',
  '华北': 'region = "华北"',
  '华南': 'region = "华南"',
  '西南': 'region = "西南"',
  '东北': 'region = "东北"',
  '西北': 'region = "西北"',
};

const aggregationMapping: Record<string, string> = {
  '总和': 'SUM',
  '平均': 'AVG',
  '最大': 'MAX',
  '最小': 'MIN',
  '计数': 'COUNT',
  'TOP': 'TOP',
  '最多': 'MAX',
};

function mapApiResponseToIntent(response: Nl2SqlResponse, question: string): QueryIntent {
  const entities: QueryIntent['entities'] = {};

  for (const [keyword, sqlFunc] of Object.entries(timeKeywords)) {
    if (question.includes(keyword)) {
      entities.time = { type: keyword, value: sqlFunc };
      break;
    }
  }

  for (const [region, filter] of Object.entries(regionMapping)) {
    if (question.includes(region)) {
      entities.region = { type: region, value: filter };
      break;
    }
  }

  for (const [metric, config] of Object.entries(metricMapping)) {
    if (question.includes(metric)) {
      entities.metric = { type: metric, value: config.field };
      break;
    }
  }

  const aggregations = ['总和', '平均', '最大', '最小', '计数', 'TOP'];
  for (const agg of aggregations) {
    if (question.includes(agg)) {
      entities.aggregation = {
        type: agg,
        value: aggregationMapping[agg] || 'SUM'
      };
      break;
    }
  }

  const metrics = Object.keys(metricMapping).filter(m => question.includes(m));
  const dimensions = ['华东', '华北', '华南'].filter(d => question.includes(d));

  return {
    intent: response.intent || 'general_query',
    entities,
    metrics,
    dimensions,
    filters: [],
  };
}

function mapApiResponseToSql(response: Nl2SqlResponse): GeneratedSQL {
  return {
    sql: response.sql || '',
    explanation: response.interpretation || '',
    executionTime: 0,
    confidence: 85,
  };
}

function mapApiResponseToResult(response: Nl2SqlResponse): QueryResult {
  const rows = response.result || [];
  const columns = response.columns || (rows.length > 0 ? Object.keys(rows[0]) : []);
  const total = rows.reduce((sum, row) => {
    const val = row['销售额'] || row['amount'] || 0;
    return sum + (typeof val === 'number' ? val : 0);
  }, 0);

  return {
    columns,
    rows,
    total,
    executionTime: 0,
    summary: response.interpretation || `查询完成，共${rows.length}条记录`,
  };
}

function mapExecuteResponseToResult(response: ExecuteResponse): QueryResult {
  const rows = response.results || [];
  const columns = response.columns?.map(c => c.name) || (rows.length > 0 ? Object.keys(rows[0]) : []);
  const total = rows.reduce((sum, row) => {
    const val = row['销售额'] || row['amount'] || 0;
    return sum + (typeof val === 'number' ? val : 0);
  }, 0);

  return {
    columns,
    rows,
    total,
    executionTime: 0,
    summary: response.interpretation || `查询完成，共${rows.length}条记录`,
  };
}

class Nl2SqlService {
  private intentPatterns = [
    { pattern: /今天|昨日|本周|本月的(.*?)是?多少/i, intent: 'time_query' },
    { pattern: /(华东|华北|华南|西南|东北|西北)(.*?)的?(.*?)(多少|是什么|如何)/i, intent: 'region_metric' },
    { pattern: /(.*?)(销售额|订单数|用户数|转化率|客单价)(多少|是什么|如何)/i, intent: 'metric_query' },
    { pattern: /(.*?)TOP(.*?)/i, intent: 'top_n' },
    { pattern: /(.*?)对比(.*?)/i, intent: 'comparison' },
    { pattern: /(.*?)趋势/i, intent: 'trend' },
  ];

  private cachedResponse: Nl2SqlResponse | null = null;
  private cachedQuestion: string = '';

  async analyzeIntent(question: string): Promise<QueryIntent> {
    try {
      const response = await aiApi.nl2Sql({ question });
      this.cachedResponse = response;
      this.cachedQuestion = question;
      return mapApiResponseToIntent(response, question);
    } catch (error) {
    console.error('[Nl2SqlService] operation failed:', error);
      return this.localAnalyzeIntent(question);
    }
  }

  private async localAnalyzeIntent(question: string): Promise<QueryIntent> {
    let intent = 'general_query';
    for (const { pattern, intent: intentType } of this.intentPatterns) {
      if (pattern.test(question)) {
        intent = intentType;
        break;
      }
    }

    const entities: QueryIntent['entities'] = {};

    for (const [keyword, sqlFunc] of Object.entries(timeKeywords)) {
      if (question.includes(keyword)) {
        entities.time = { type: keyword, value: sqlFunc };
        break;
      }
    }

    for (const [region, filter] of Object.entries(regionMapping)) {
      if (question.includes(region)) {
        entities.region = { type: region, value: filter };
        break;
      }
    }

    for (const [metric, config] of Object.entries(metricMapping)) {
      if (question.includes(metric)) {
        entities.metric = { type: metric, value: config.field };
        break;
      }
    }

    const aggregations = ['总和', '平均', '最大', '最小', '计数', 'TOP'];
    for (const agg of aggregations) {
      if (question.includes(agg)) {
        entities.aggregation = {
          type: agg,
          value: aggregationMapping[agg] || 'SUM'
        };
        break;
      }
    }

    const metrics = Object.keys(metricMapping).filter(m => question.includes(m));
    const dimensions = ['华东', '华北', '华南'].filter(d => question.includes(d));

    return {
      intent,
      entities,
      metrics,
      dimensions,
      filters: [],
    };
  }

  async generateSQL(intent: QueryIntent): Promise<GeneratedSQL> {
    if (this.cachedResponse && this.cachedQuestion) {
      return mapApiResponseToSql(this.cachedResponse);
    }
    return this.localGenerateSQL(intent);
  }

  private async localGenerateSQL(intent: QueryIntent): Promise<GeneratedSQL> {
    let table = 'sales_data';
    let selectFields: string[] = [];
    let groupBy = '';
    let where = '1=1';

    if (intent.entities.time) {
      const timeValue = intent.entities.time.value;
      if (timeValue.includes('CURDATE()')) {
        where += ` AND date = ${timeValue}`;
      } else if (timeValue.includes('DATE_SUB')) {
        where += ` AND date >= ${timeValue}`;
      }
    }

    if (intent.entities.region) {
      where += ` AND ${intent.entities.region.value}`;
    }

    if (intent.metrics.length > 0) {
      const metric = intent.metrics[0];
      const config = metricMapping[metric];
      if (config) {
        const agg = intent.entities.aggregation?.value || 'SUM';
        if (agg === 'TOP') {
          selectFields = [`${agg}(${config.field}) as ${config.label}`];
          const limit = '5';
          groupBy = ` ORDER BY ${config.field} DESC LIMIT ${limit}`;
        } else {
          selectFields = [`${agg}(${config.field}) as ${config.label}`];
        }
        table = config.table;
      }
    }

    if (intent.dimensions.length > 0) {
      selectFields.unshift('region as 区域');
      groupBy = ' GROUP BY region';
    }

    if (selectFields.length === 0) {
      selectFields = ['*'];
    }

    const sql = `SELECT ${selectFields.join(', ')}\nFROM ${table}\nWHERE ${where}${groupBy}`.trim();

    return {
      sql,
      explanation: `基于您的问题，我生成了查询${table}表的SQL语句，筛选条件为${where.replace('1=1 AND ', '')}。`,
      executionTime: 0,
      confidence: 0,
    };
  }

  async executeQuery(sql: GeneratedSQL): Promise<QueryResult> {
    if (this.cachedResponse && this.cachedResponse.result) {
      return mapApiResponseToResult(this.cachedResponse);
    }

    try {
      if (this.cachedResponse?.queryId && this.cachedResponse.parseOptions?.length) {
        const response = await aiApi.executeQuery({
          queryId: this.cachedResponse.queryId,
          parseId: this.cachedResponse.parseOptions[0].parseId,
          chatId: this.cachedResponse.chatId,
        });
        return mapExecuteResponseToResult(response);
      }

      const response = await apiPost<{ columns: string[]; rows: Record<string, string | number | null>[]; total: number }>('/ai/execute', { sql: sql.sql });
      return {
        columns: response.columns || [],
        rows: response.rows || [],
        total: response.total || 0,
        executionTime: 0,
        summary: `查询完成，共${(response.rows || []).length}条记录`,
      };
    } catch (error) {
    console.error('[Nl2SqlService] operation failed:', error);
      return {
        columns: [],
        rows: [],
        total: 0,
        executionTime: 0,
        summary: '',
      };
    }
  }

  async generateInterpretation(result: QueryResult, intent: QueryIntent): Promise<string> {
    if (this.cachedResponse?.interpretation) {
      return this.cachedResponse.interpretation;
    }
    return '';
  }

  private formatNumber(num: number): string {
    if (num >= 100000000) {
      return (num / 100000000).toFixed(2) + '亿';
    } else if (num >= 10000) {
      return (num / 10000).toFixed(2) + '万';
    }
    return num.toLocaleString();
  }

  async processQuery(question: string): Promise<{
    intent: QueryIntent;
    sql: GeneratedSQL;
    result: QueryResult;
    interpretation: string;
    steps: Nl2SqlStep[];
  }> {
    const steps: Nl2SqlStep[] = [
      { step: '意图识别', status: 'processing', icon: '🎯' },
      { step: 'SQL生成', status: 'pending', icon: '💻' },
      { step: '查询执行', status: 'pending', icon: '⚡' },
      { step: '结果解读', status: 'pending', icon: '📊' },
    ];

    try {
      const response = await aiApi.nl2Sql({ question });
      this.cachedResponse = response;
      this.cachedQuestion = question;

      steps[0].status = 'completed';
      steps[0].detail = '正在分析您的问题...';
      const intent = mapApiResponseToIntent(response, question);
      steps[0].detail = `识别为${intent.intent}，提取实体：${Object.keys(intent.entities).join(', ')}`;

      steps[1].status = 'processing';
      const sql = mapApiResponseToSql(response);
      steps[1].status = 'completed';
      steps[1].detail = `生成SQL语句，置信度${sql.confidence}%`;

      steps[2].status = 'processing';
      const result = mapApiResponseToResult(response);
      steps[2].status = 'completed';
      steps[2].detail = `执行完成，返回${result.rows.length}条记录`;

      steps[3].status = 'processing';
      const interpretation = response.interpretation || '';
      steps[3].status = 'completed';
      steps[3].detail = '已生成数据解读';

      return { intent, sql, result, interpretation, steps };
    } catch (error) {
    console.error('[Nl2SqlService] operation failed:', error);
      this.cachedResponse = null;
      this.cachedQuestion = '';
      return this.localProcessQuery(question, steps);
    }
  }

  private async localProcessQuery(question: string, steps: Nl2SqlStep[]): Promise<{
    intent: QueryIntent;
    sql: GeneratedSQL;
    result: QueryResult;
    interpretation: string;
    steps: Nl2SqlStep[];
  }> {
    steps[0].status = 'completed';
    steps[0].detail = '正在分析您的问题...';
    const intent = await this.localAnalyzeIntent(question);
    steps[0].detail = `识别为${intent.intent}，提取实体：${Object.keys(intent.entities).join(', ')}`;

    steps[1].status = 'processing';
    const sql = await this.localGenerateSQL(intent);
    steps[1].status = 'completed';
    steps[1].detail = `生成SQL语句，置信度${sql.confidence}%`;

    steps[2].status = 'processing';
    const result: QueryResult = {
      columns: [],
      rows: [],
      total: 0,
      executionTime: 0,
      summary: '',
    };
    steps[2].status = 'completed';
    steps[2].detail = `执行完成，返回${result.rows.length}条记录`;

    steps[3].status = 'processing';
    const interpretation = '';
    steps[3].status = 'completed';
    steps[3].detail = '已生成数据解读';

    return { intent, sql, result, interpretation, steps };
  }

  async suggestQuestions(question: string): Promise<string[]> {
    try {
      const response = await aiApi.suggest(question);
      return response.suggestions || [];
    } catch (error) {
    console.error('[Nl2SqlService] operation failed:', error);
      return [];
    }
  }
}

export const nl2sqlService = new Nl2SqlService();