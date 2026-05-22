import { apiGet, apiPost } from './api';

export interface DSProjectDTO {
  code: number;
  name: string;
  description: string | null;
  createTime: string | null;
  updateTime: string | null;
}

export interface DSProcessDefinitionDTO {
  code: number;
  name: string;
  projectCode: number;
  description: string | null;
  createTime: string | null;
  updateTime: string | null;
  version: number;
}

export interface DSProcessInstanceDTO {
  id: number;
  name: string;
  processDefinitionCode: number;
  state: string;
  startTime: string | null;
  endTime: string | null;
  duration: string | null;
}

export const dolphinSchedulerApi = {
  isAvailable: () =>
    apiGet<{ available: boolean }>('/schedule/dolphin/available'),
  listProjects: () =>
    apiGet<DSProjectDTO[]>('/schedule/dolphin/projects'),
  createProject: (data: { name: string; description?: string }) =>
    apiPost<void>('/schedule/dolphin/projects', data),
  listProcessDefinitions: (projectCode: number) =>
    apiGet<DSProcessDefinitionDTO[]>(`/schedule/dolphin/process-definitions`, { projectCode }),
  createProcessDefinition: (data: { projectCode: number; name: string; description?: string; locations?: string; taskDefinitionJson?: string }) =>
    apiPost<void>('/schedule/dolphin/process-definitions', data),
  triggerProcess: (code: number) =>
    apiPost<void>(`/schedule/dolphin/trigger/${code}`),
  getProcessInstance: (id: number) =>
    apiGet<DSProcessInstanceDTO>(`/schedule/dolphin/instances/${id}`),
  syncTask: (taskId: number) =>
    apiPost<void>(`/schedule/dolphin/sync/${taskId}`),
};
