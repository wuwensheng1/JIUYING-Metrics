import { apiGet, apiPut } from './api';

export interface ConfigDTO {
  id: number;
  configKey: string;
  configValue: string;
  configType: string;
  category: string;
  description: string;
  encrypted: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryConfigs {
  category: string;
  categoryName: string;
  configs: ConfigDTO[];
}

export const configApi = {
  list: (category?: string) =>
    apiGet<ConfigDTO[]>('/system/config', category ? { category } : undefined),
  listAllGrouped: () =>
    apiGet<CategoryConfigs[]>('/system/config/grouped'),
  getByKey: (key: string) =>
    apiGet<ConfigDTO>(`/system/config/${key}`),
  update: (key: string, configValue: string) =>
    apiPut<void>(`/system/config/${key}`, { configValue }),
  batchUpdate: (items: { configKey: string; configValue: string }[]) =>
    apiPut<void>('/system/config/batch', { items }),
};
