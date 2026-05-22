import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface NotificationDTO {
  id: number;
  title: string;
  content: string;
  type: string;
  level: string;
  sender: string;
  isRead: number;
  recipientId: number | null;
  link: string | null;
  createdAt: string;
}

export interface NotificationCreateDTO {
  title: string;
  content: string;
  type: string;
  level: string;
  sender: string;
  recipientId?: number;
  link?: string;
}

export interface PushRuleItem {
  id: number;
  ruleName: string;
  ruleType: string;
  field: string;
  operator: string;
  thresholdValue: string;
  targetQuery: string;
  pushChannels: string;
  pushUsers: string;
  status: string;
  lastExecutedAt: string | null;
  createdAt: string;
}

export interface PushRuleCreateDTO {
  ruleName: string;
  ruleType: string;
  field: string;
  operator: string;
  thresholdValue: string;
  targetQuery?: string;
  pushChannels?: string;
  pushUsers?: string;
  status?: string;
}

export interface PushRuleUpdateDTO {
  ruleName?: string;
  ruleType?: string;
  field?: string;
  operator?: string;
  thresholdValue?: string;
  targetQuery?: string;
  pushChannels?: string;
  pushUsers?: string;
  status?: string;
}

export interface PushChannelItem {
  id: number;
  channelCode: string;
  channelName: string;
  enabled: number;
  config: string;
  createdAt: string;
}

export interface PushChannelUpdateDTO {
  channelName?: string;
  enabled?: number;
  config?: string;
}

export const notificationApi = {
  list: (params: { page?: number; size?: number; type?: string; level?: string; isRead?: number }) =>
    apiGet<PageResult<NotificationDTO>>('/notifications', params),
  getById: (id: number) =>
    apiGet<NotificationDTO>(`/notifications/${id}`),
  create: (data: NotificationCreateDTO) =>
    apiPost<void>('/notifications', data),
  markAsRead: (id: number) =>
    apiPut<void>(`/notifications/${id}/read`),
  markAllAsRead: () =>
    apiPut<void>('/notifications/read-all'),
  delete: (id: number) =>
    apiDelete<void>(`/notifications/${id}`),
  getUnreadCount: () =>
    apiGet<number>('/notifications/unread-count'),
  listPushRules: () =>
    apiGet<PushRuleItem[]>('/notifications/push-rules'),
  createPushRule: (data: PushRuleCreateDTO) =>
    apiPost<void>('/notifications/push-rules', data),
  updatePushRule: (id: number, data: PushRuleUpdateDTO) =>
    apiPut<void>(`/notifications/push-rules/${id}`, data),
  deletePushRule: (id: number) =>
    apiDelete<void>(`/notifications/push-rules/${id}`),
  togglePushRule: (id: number, status: string) =>
    apiPut<void>(`/notifications/push-rules/${id}/toggle?status=${status}`),
  listPushChannels: () =>
    apiGet<PushChannelItem[]>('/notifications/push-channels'),
  updatePushChannel: (id: number, data: PushChannelUpdateDTO) =>
    apiPut<void>(`/notifications/push-channels/${id}`, data),
};
