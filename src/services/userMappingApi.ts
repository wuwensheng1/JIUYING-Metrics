import { apiGet, apiPost } from './api';

export interface UserMappingDTO {
  id: number;
  userId: number;
  username: string;
  supersonicUserId: number | null;
  supersonicUsername: string | null;
  syncStatus: 'synced' | 'pending' | 'failed';
  lastSyncTime: string | null;
  lastSyncError: string | null;
  createdAt: string;
  updatedAt: string;
}

export const userMappingApi = {
  list: () =>
    apiGet<UserMappingDTO[]>('/user-mapping/list'),

  syncUser: (userId: number) =>
    apiPost<UserMappingDTO>(`/user-mapping/sync/${userId}`),

  syncAll: () =>
    apiPost<void>('/user-mapping/sync-all'),
};
