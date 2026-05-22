import { apiGet, apiPost } from './api';

export type LineageLevel = 'ODS' | 'DWD' | 'DWS' | 'ADS';
export type LineageType = 'table' | 'metric' | 'report' | 'task';

export interface LineageNode {
  id: string;
  code: string;
  name: string;
  level: LineageLevel;
  type: LineageType;
  description?: string;
  updateTime?: string;
  businessDomain?: string;
  sql?: string;
  department?: string;
  owner?: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  headUserId: string;
  headUserName: string;
}

export interface AffectedDepartments {
  departments: Department[];
  relatedMetrics: Array<{ code: string; name: string; department: string }>;
  impactScore: number;
}

export interface LineageData {
  metricCode: string;
  metricName: string;
  upstream: LineageNode[];
  downstream: LineageNode[];
}

export interface LineageEdge {
  source: string;
  target: string;
  relationType: string;
}

export interface LineageFullData {
  metricCode: string;
  metricName: string;
  nodes: LineageNode[];
  edges: LineageEdge[];
}

export interface ImpactAnalysis {
  metricCode: string;
  metricName: string;
  impactMetrics: number;
  impactReports: number;
  impactTasks: number;
  dataSources: number;
  impactScore: number;
  keyPaths: Array<{ code: string; name: string }>;
  criticalPaths: Array<{ code: string; name: string }>;
}

class LineageService {
  async getLineageData(metricCode: string): Promise<LineageData> {
    try {
      const data = await apiGet<LineageFullData>(`/lineage/${metricCode}`);
      const upstream = data.nodes.filter(n =>
        data.edges.some(e => e.target === n.id && e.source !== n.id)
      );
      const downstream = data.nodes.filter(n =>
        data.edges.some(e => e.source === n.id && e.target !== n.id)
      );
      return {
        metricCode: data.metricCode,
        metricName: data.metricName,
        upstream,
        downstream,
      };
    } catch (error) {
      console.error('[LineageService] getLineageData failed:', error);
      return this.getFallbackLineageData(metricCode);
    }
  }

  async getUpstreamDependencies(metricCode: string): Promise<LineageNode[]> {
    try {
      return await apiGet<LineageNode[]>(`/lineage/${metricCode}/upstream`);
    } catch (error) {
      console.error('[LineageService] getUpstreamDependencies failed:', error);
      return [];
    }
  }

  async getDownstreamImpacts(metricCode: string): Promise<LineageNode[]> {
    try {
      return await apiGet<LineageNode[]>(`/lineage/${metricCode}/downstream`);
    } catch (error) {
      console.error('[LineageService] getDownstreamImpacts failed:', error);
      return [];
    }
  }

  async analyzeImpact(metricCode: string): Promise<ImpactAnalysis> {
    try {
      return await apiPost<ImpactAnalysis>('/lineage/impact-analysis', { metricCode });
    } catch (error) {
      console.error('[LineageService] analyzeImpact failed:', error);
      return {
        metricCode,
        metricName: metricCode,
        impactMetrics: 0,
        impactReports: 0,
        impactTasks: 0,
        dataSources: 0,
        impactScore: 0,
        keyPaths: [],
        criticalPaths: [],
      };
    }
  }

  async searchMetrics(query: string): Promise<Array<{ code: string; name: string }>> {
    try {
      return await apiGet<Array<{ code: string; name: string }>>('/lineage/search', { keyword: query });
    } catch (error) {
      console.error('[LineageService] searchMetrics failed:', error);
      return [];
    }
  }

  async getAffectedDepartments(metricCode: string): Promise<AffectedDepartments> {
    try {
      const downstream = await this.getDownstreamImpacts(metricCode);
      const relatedMetrics = downstream
        .filter(n => n.type === 'metric')
        .map(n => ({
          code: n.code,
          name: n.name,
          department: n.department || n.businessDomain || '数据平台部',
        }));

      const departmentMap = new Map<string, Department>();
      for (const node of downstream) {
        const deptName = node.department || node.businessDomain;
        if (deptName && !departmentMap.has(deptName)) {
          departmentMap.set(deptName, {
            id: `dept_${departmentMap.size + 1}`,
            name: deptName,
            code: deptName,
            headUserId: `owner_${departmentMap.size + 1}`,
            headUserName: node.owner || deptName + '负责人',
          });
        }
      }

      return {
        departments: Array.from(departmentMap.values()),
        relatedMetrics,
        impactScore: downstream.length * 10,
      };
    } catch (error) {
      console.error('[LineageService] getAffectedDepartments failed:', error);
      return { departments: [], relatedMetrics: [], impactScore: 0 };
    }
  }

  private getFallbackLineageData(metricCode: string): LineageData {
    return {
      metricCode,
      metricName: metricCode,
      upstream: [],
      downstream: [],
    };
  }
}

export const lineageService = new LineageService();
