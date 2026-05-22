import { apiGet, apiPost } from './api';

export interface Nl2SqlRequest {
  question: string;
  dataSourceId?: string;
  chatId?: number;
  agentId?: number;
}

export interface ParseInfo {
  parseId: number;
  name: string;
  sql: string;
  score: number;
  type: string;
}

export interface DimValueContribution {
  value: string;
  current: number;
  prev: number;
  delta: number;
  contribution: number;
  excessContribution: number;
}

export interface DimContribution {
  dimension: string;
  values: DimValueContribution[];
}

export interface DimComboContribution {
  combo: string;
  current: number;
  prev: number;
  delta: number;
  contribution: number;
  excessContribution: number;
}

export interface RootCauseCandidate {
  combo: string;
  ps: number;
  delta: number;
  contribution: number;
}

export interface MctsStats {
  iterations: number;
  candidatesEvaluated: number;
  converged: boolean;
}

export interface AnomalyResult {
  anomaly: boolean;
  type: string;
  significance: number;
  confidence: number;
  baseline: number;
  current: number;
  changeRate: number;
  prevChangeRate: number;
  meanReversion: boolean;
  strategy: string;
  dataPoints: number;
  warning?: string;
}

export interface RootCauseDetail {
  rootCause: string;
  ps: number;
  metricType: string;
  dataSufficiency: string;
  strategy: string;
  warning?: string;
  singleDimensions: DimContribution[];
  crossDimensions: DimComboContribution[];
  candidates: RootCauseCandidate[];
  mctsStats?: MctsStats;
}

export interface RelatedMetricDetail {
  metricCode: string;
  metricName: string;
  sameDayAnomaly: boolean;
  sameDimensionAnomaly: boolean;
  direction: string;
  changeRate: number;
  correlationStrength: number;
  plausibility: string;
  relationType: string;
  verificationSuccess?: boolean;
  verificationData?: Record<string, unknown>[];
}

export interface LaggedCorrelation {
  metricCode: string;
  metricName: string;
  lagDays: number;
  correlation: number;
  direction: string;
  changeRate: number;
  interpretation: string;
}

export interface CorrelationDetail {
  relatedMetrics: RelatedMetricDetail[];
  laggedCorrelations?: LaggedCorrelation[];
  externalFactorHint: boolean;
  hypothesis: string;
  hypothesisType: string;
}

export interface RecommendationItem {
  priority: string;
  action: string;
  evidence: string;
  confidence: number;
  speculative: boolean;
  responsibleTeam: string;
}

export interface RecommendationDetail {
  recommendations: RecommendationItem[];
  generatedBy: string;
}

export interface DiagnosisResult {
  recordId?: number;
  anomaly: AnomalyResult;
  rootCause?: RootCauseDetail;
  correlation?: CorrelationDetail;
  recommendation?: RecommendationDetail;
  disclaimer: string;
}

export interface Nl2SqlResponse {
  intent: string;
  sql: string;
  result: Record<string, string | number | null>[];
  interpretation: string;
  steps: string[];
  columns: string[];
  chatId?: number;
  queryId?: number;
  parseOptions?: ParseInfo[];
  recommendedQuestions?: string[];
  queryState?: string;
  diagnosisResult?: DiagnosisResult;
}

export interface ExecuteRequest {
  queryId: number;
  parseId: number;
  chatId?: number;
  queryText?: string;
}

export interface ColumnInfo {
  name: string;
  type: string;
  nameExt?: string;
}

export interface ExecuteResponse {
  querySql: string;
  results: Record<string, string | number | null>[];
  columns: ColumnInfo[];
  queryState: string;
  interpretation?: string;
}

export interface ChatSessionRequest {
  name?: string;
  agentId?: number;
}

export interface ChatSessionResponse {
  chatId: number;
  name: string;
  agentId?: number;
  recommendedQuestions?: string[];
}

export interface RootCauseRequest {
  metricName: string;
  timeRange?: string;
  dimension?: string;
}

export interface MetricDataPoint {
  time: string;
  value: number;
}

export interface DrillDownItem {
  dimension: string;
  value: string;
  changeRate: number;
  contribution: number;
}

export interface FactorItem {
  name: string;
  impact: number;
  direction: string;
  description: string;
}

export interface RelatedMetricItem {
  metricName: string;
  correlation: number;
  trend: string;
}

export interface RootCauseResponse {
  metricData: MetricDataPoint[];
  drillDownData: DrillDownItem[];
  factors: FactorItem[];
  relatedMetrics: RelatedMetricItem[];
  summary: string;
  recommendation: string;
}

export interface AgentInfo {
  id: number;
  name: string;
  description: string;
  examples: string[];
  status: string;
}

export interface DiagnosisFeedbackRequest {
  recordId: number;
  helpful: boolean;
  comment?: string;
}

export const aiApi = {
  nl2Sql: (request: Nl2SqlRequest) =>
    apiPost<Nl2SqlResponse>('/query/ask', request),
  suggest: (question: string) =>
    apiPost<{ suggestions: string[]; parseOptions: ParseInfo[] }>('/ai/suggest', { question }),
  executeQuery: (request: ExecuteRequest) =>
    apiPost<ExecuteResponse>('/ai/execute', request),
  createChatSession: (request: ChatSessionRequest) =>
    apiPost<ChatSessionResponse>('/ai/chat-session', request),
  rootCauseAnalysis: (request: RootCauseRequest) =>
    apiPost<RootCauseResponse>('/ai/root-cause', request),
  listAgents: () =>
    apiGet<{ agents: AgentInfo[] }>('/ai/agent/list'),
  submitDiagnosisFeedback: (request: DiagnosisFeedbackRequest) =>
    apiPost<{ success: boolean; message: string }>('/query/diagnosis/feedback', request),
};
