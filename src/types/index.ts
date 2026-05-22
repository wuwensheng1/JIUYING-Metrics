export type MetricLifecycle = 'planning' | 'developing' | 'testing' | 'published' | 'running' | 'deprecated';

export interface User {
  id: string;
  username: string;
  name: string;
  email?: string;
  phone?: string;
  avatar?: string;
  department?: string;
  role: 'admin' | 'data_admin' | 'analyst' | 'business_user';
  permissions: string[];
}

export interface AtomicMetric {
  id: number;
  metricCode: string;
  metricName: string;
  aliasName?: string;
  businessDomain: string;
  timePeriod: string;
  organization: string;
  device?: string;
  equipment?: string;
  sqlQuery: string;
  category?: string;
  description: string;
  tagIds: number[];
  lifecycle: MetricLifecycle;
  dataReliability: 'high' | 'medium' | 'low';
  unit?: string;
  businessOwner?: string;
  technicalOwner?: string;
  dataSteward?: string;
  currentVersion?: string;
  viewCount: number;
  subscribeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DerivedMetric {
  id: number;
  metricCode: string;
  metricName: string;
  aliasName?: string;
  businessDomain: string;
  timePeriod: string;
  organization: string;
  device?: string;
  equipment?: string;
  sqlCalculate: string;
  category: string;
  description: string;
  relatedAtomicMetricIds: number[];
  tagIds: number[];
  lifecycle: MetricLifecycle;
  dataReliability: 'high' | 'medium' | 'low';
  unit?: string;
  businessOwner?: string;
  technicalOwner?: string;
  dataSteward?: string;
  currentVersion?: string;
  viewCount: number;
  subscribeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MetricTag {
  id: number;
  tagCode: string;
  tagName: string;
  aliasName?: string;
  description?: string;
}

export interface DataSourceDTO {
  id: number;
  sourceName: string;
  sourceType: string;
  host: string;
  port: number;
  databaseName: string;
  username: string;
  status: string;
  description: string | null;
  extraConfig: string | null;
  lastTestTime: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleTask {
  id: number;
  taskName: string;
  cronExpression: string;
  dataSourceId: number;
  taskType: string;
  metricType?: string;
  status: 'enabled' | 'disabled' | 'running' | 'failed' | 'stopped';
  lastRunTime?: string;
  nextRunTime?: string;
  createdAt: string;
  description?: string;
}

export interface QueryHistory {
  id: number;
  question: string;
  sql: string;
  createdAt: string;
}

export interface TableColumn<T> {
  key: keyof T | string;
  title: string | React.ReactNode;
  render?(value: unknown, row: T): React.ReactNode;
  width?: string | number;
}

export interface PaginationProps {
  current: number;
  pageSize: number;
  total: number;
  onChange: (page: number, pageSize: number) => void;
}

export interface MetricQualityRule {
  id: number;
  metricId: number;
  ruleName: string;
  ruleType: 'completeness' | 'uniqueness' | 'range' | 'timeliness' | 'consistency' | 'custom';
  ruleExpression: string;
  frequency: string;
  alertThreshold: number;
  status: 'active' | 'inactive';
}

export interface MetricAlertRule {
  id: number;
  metricId: number;
  ruleName: string;
  conditionType: 'absolute' | 'mom' | 'yoy';
  operator: '>' | '<' | '>=' | '<=' | '==';
  threshold: number;
  alertLevel: 'critical' | 'warning' | 'info';
  notifyChannels: string[];
  status: 'active' | 'inactive';
}

export interface MetricModelRelation {
  id: number;
  metricId: number;
  modelId: string;
  modelName: string;
  relationType: 'input' | 'output' | 'evaluation';
}

export interface DataPermissionPolicy {
  id: number;
  policyName: string;
  policyType: 'row' | 'column';
  roleId: number;
  roleName: string;
  metricIds: number[];
  filterConditions?: { field: string; operator: string; value: string }[];
  maskedFields?: { field: string; rule: 'mask' | 'hash' | 'replace'; replaceValue?: string }[];
  status: 'active' | 'inactive';
}
