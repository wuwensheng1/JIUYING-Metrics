import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface PushRule {
  id: number;
  name: string;
  type: 'ask' | 'analysis';
  condition: {
    field: string;
    operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte' | 'neq';
    value: string | number;
  };
  targetQuery?: string;
  status: 'enabled' | 'disabled';
  create_time: string;
  update_time: string;
}

export interface Message {
  id: number;
  type: 'push' | 'system' | 'alert';
  title: string;
  content: string;
  source: 'ask' | 'analysis' | 'system';
  relatedId?: number;
  isRead: boolean;
  create_time: string;
}

interface MessageStore {
  messages: Message[];
  pushRules: PushRule[];
  addMessage: (message: Omit<Message, 'id' | 'create_time'>) => void;
  markAsRead: (id: number) => void;
  markAllAsRead: () => void;
  deleteMessage: (id: number) => void;
  clearMessages: () => void;
  addPushRule: (rule: Omit<PushRule, 'id' | 'create_time' | 'update_time'>) => void;
  updatePushRule: (id: number, updates: Partial<PushRule>) => void;
  deletePushRule: (id: number) => void;
  togglePushRule: (id: number) => void;
}

const defaultMessages: Message[] = [
  {
    id: 1,
    type: 'push',
    title: '查询结果触发推送',
    content: '今日销售额超过 ¥100,000，已达到 ¥125,680',
    source: 'ask',
    relatedId: 1,
    isRead: false,
    create_time: '2024-01-25 14:30',
  },
  {
    id: 2,
    type: 'alert',
    title: '指标异常告警',
    content: '转化率指标检测到异常波动，降幅达15%，请关注',
    source: 'analysis',
    relatedId: 2,
    isRead: false,
    create_time: '2024-01-25 11:20',
  },
  {
    id: 3,
    type: 'push',
    title: '周报数据已生成',
    content: '本周销售分析报告已生成，包含7项关键指标',
    source: 'ask',
    isRead: true,
    create_time: '2024-01-24 09:00',
  },
  {
    id: 4,
    type: 'system',
    title: '系统通知',
    content: '您的账号已成功开通 JIUYING Metrics 全部功能',
    source: 'system',
    isRead: true,
    create_time: '2024-01-23 10:00',
  },
];

const defaultPushRules: PushRule[] = [
  {
    id: 1,
    name: '销售额告警',
    type: 'ask',
    condition: {
      field: '销售额',
      operator: 'gt',
      value: '100000',
    },
    targetQuery: '今日销售额',
    status: 'enabled',
    create_time: '2024-01-20 10:00',
    update_time: '2024-01-25 14:00',
  },
  {
    id: 2,
    name: '转化率异常监控',
    type: 'analysis',
    condition: {
      field: '转化率',
      operator: 'lt',
      value: '5',
    },
    status: 'enabled',
    create_time: '2024-01-21 15:30',
    update_time: '2024-01-22 09:00',
  },
];

export const useMessageStore = create<MessageStore>()(
  persist(
    (set, get) => ({
      messages: defaultMessages,
      pushRules: defaultPushRules,

      addMessage: (message) => {
        const newMessage: Message = {
          ...message,
          id: Math.max(...get().messages.map((m) => m.id), 0) + 1,
          create_time: new Date().toLocaleString('zh-CN'),
        };
        set((state) => ({
          messages: [newMessage, ...state.messages],
        }));
      },

      markAsRead: (id) => {
        set((state) => ({
          messages: state.messages.map((m) =>
            m.id === id ? { ...m, isRead: true } : m
          ),
        }));
      },

      markAllAsRead: () => {
        set((state) => ({
          messages: state.messages.map((m) => ({ ...m, isRead: true })),
        }));
      },

      deleteMessage: (id) => {
        set((state) => ({
          messages: state.messages.filter((m) => m.id !== id),
        }));
      },

      clearMessages: () => {
        set({ messages: [] });
      },

      addPushRule: (rule) => {
        const newRule: PushRule = {
          ...rule,
          id: Math.max(...get().pushRules.map((r) => r.id), 0) + 1,
          create_time: new Date().toLocaleString('zh-CN'),
          update_time: new Date().toLocaleString('zh-CN'),
        };
        set((state) => ({
          pushRules: [newRule, ...state.pushRules],
        }));
      },

      updatePushRule: (id, updates) => {
        set((state) => ({
          pushRules: state.pushRules.map((r) =>
            r.id === id
              ? { ...r, ...updates, update_time: new Date().toLocaleString('zh-CN') }
              : r
          ),
        }));
      },

      deletePushRule: (id) => {
        set((state) => ({
          pushRules: state.pushRules.filter((r) => r.id !== id),
        }));
      },

      togglePushRule: (id) => {
        set((state) => ({
          pushRules: state.pushRules.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status: r.status === 'enabled' ? 'disabled' : 'enabled',
                  update_time: new Date().toLocaleString('zh-CN'),
                }
              : r
          ),
        }));
      },
    }),
    {
      name: 'message-storage',
    }
  )
);
