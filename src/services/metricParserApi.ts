import { apiGet, apiPost } from './api';

export interface ParseResultDTO {
  question: string;
  sql: string;
  metricCode: string;
  metricName: string;
  dimensions: string[];
  filters: Record<string, string>;
}

export interface CanParseResultDTO {
  canParse: boolean;
  confidence: number;
}

export interface PatternDTO {
  id: number;
  pattern: string;
  description: string;
  example: string;
  category: string;
}

export const metricParserApi = {
  parseAndQuery: (data: { question: string }) => apiPost<ParseResultDTO>('/metric-parser/parse', data),
  canParse: (question: string) => apiGet<CanParseResultDTO>('/metric-parser/can-parse', { question }),
  getPatterns: () => apiGet<PatternDTO[]>('/metric-parser/patterns'),
};
