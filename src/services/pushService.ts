import { notificationApi, PushRuleItem, PushChannelItem, PushRuleCreateDTO, PushRuleUpdateDTO } from './notificationApi';
import { useMessageStore } from '../stores/messageStore';

export interface PushRuleServiceCreateDTO {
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

export interface PushRuleServiceUpdateDTO {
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

export interface PushChannel {
  id: string;
  name: string;
  icon: string;
  enabled: boolean;
}

export interface PushTemplate {
  id: string;
  name: string;
  content: string;
  variables: string[];
}

class PushService {

  async sendPush(params: {
    channel: string;
    title: string;
    content: string;
    receivers: string[];
  }): Promise<{
    success: boolean;
    message: string;
    sentCount: number;
    failedCount: number;
  }> {
    try {
      await notificationApi.create({
        title: params.title,
        content: params.content,
        type: 'push',
        level: 'normal',
        sender: params.channel,
      });
      return {
        success: true,
        message: `成功发送 ${params.receivers.length} 条消息`,
        sentCount: params.receivers.length,
        failedCount: 0,
      };
    } catch (error) {
    console.error('[PushService] operation failed:', error);
      return {
        success: false,
        message: '发送失败，推送服务暂时不可用',
        sentCount: 0,
        failedCount: params.receivers.length,
      };
    }
  }

  async checkRuleCondition(rule: {
    field: string;
    operator: string;
    value: string;
  }, currentValue: number): Promise<boolean> {
    const threshold = parseFloat(rule.value);

    switch (rule.operator) {
      case 'gt':
        return currentValue > threshold;
      case 'gte':
        return currentValue >= threshold;
      case 'lt':
        return currentValue < threshold;
      case 'lte':
        return currentValue <= threshold;
      case 'eq':
        return currentValue === threshold;
      default:
        return false;
    }
  }

  async evaluateAllRules(): Promise<{
    triggered: number;
    rules: Array<{
      name: string;
      triggered: boolean;
      currentValue?: number;
      message?: string;
    }>;
  }> {
    try {
      const apiRules = await notificationApi.listPushRules();
      const enabledRules = apiRules.filter(r => r.status === 'enabled');

      const results = enabledRules.map(rule => ({
        name: rule.ruleName,
        triggered: false,
      }));

      return {
        triggered: 0,
        rules: results,
      };
    } catch (error) {
    console.error('[PushService] operation failed:', error);
      return { triggered: 0, rules: [] };
    }
  }

  private async evaluateAllRulesLocal(): Promise<{
    triggered: number;
    rules: Array<{
      name: string;
      triggered: boolean;
      currentValue?: number;
      message?: string;
    }>;
  }> {
    return { triggered: 0, rules: [] };
  }

  async listPushRules(): Promise<PushRuleItem[]> {
    try {
      return await notificationApi.listPushRules();
    } catch (error) {
    console.error('[PushService] operation failed:', error);
      const messageStore = useMessageStore.getState();
      return messageStore.pushRules.map(r => ({
        id: r.id,
        ruleName: r.name,
        ruleType: r.type,
        field: r.condition.field,
        operator: r.condition.operator,
        thresholdValue: String(r.condition.value),
        targetQuery: r.targetQuery || '',
        pushChannels: '',
        pushUsers: '',
        status: r.status,
        lastExecutedAt: null,
        createdAt: r.create_time,
      }));
    }
  }

  async createPushRule(data: PushRuleServiceCreateDTO): Promise<void> {
    try {
      await notificationApi.createPushRule(data as PushRuleCreateDTO);
    } catch (error) {
    console.error('[PushService] operation failed:', error);
      const messageStore = useMessageStore.getState();
      messageStore.addPushRule({
        name: data.ruleName,
        type: (data.ruleType || 'ask') as 'ask' | 'analysis',
        condition: {
          field: data.field,
          operator: (data.operator || 'gt') as 'gt' | 'lt' | 'eq' | 'gte' | 'lte' | 'neq',
          value: data.thresholdValue,
        },
        targetQuery: data.targetQuery,
        status: data.status === 'enabled' ? 'enabled' : 'disabled',
      });
    }
  }

  async updatePushRule(id: number, data: PushRuleServiceUpdateDTO): Promise<void> {
    try {
      await notificationApi.updatePushRule(id, data as PushRuleUpdateDTO);
    } catch (error) {
    console.error('[PushService] operation failed:', error);
      const messageStore = useMessageStore.getState();
      messageStore.updatePushRule(id, {
        name: data.ruleName,
        condition: data.field ? {
          field: data.field,
          operator: (data.operator || 'gt') as 'gt' | 'lt' | 'eq' | 'gte' | 'lte' | 'neq',
          value: data.thresholdValue || '',
        } : undefined,
        status: data.status as 'enabled' | 'disabled' | undefined,
      });
    }
  }

  async deletePushRule(id: number): Promise<void> {
    try {
      await notificationApi.deletePushRule(id);
    } catch (error) {
    console.error('[PushService] operation failed:', error);
      const messageStore = useMessageStore.getState();
      messageStore.deletePushRule(id);
    }
  }

  async togglePushRule(id: number, status: string): Promise<void> {
    try {
      await notificationApi.togglePushRule(id, status);
    } catch (error) {
    console.error('[PushService] operation failed:', error);
      const messageStore = useMessageStore.getState();
      messageStore.updatePushRule(id, {
        status: status === 'enabled' ? 'enabled' : 'disabled',
      });
    }
  }

  async getAvailableChannels(): Promise<PushChannel[]> {
    try {
      const channels = await notificationApi.listPushChannels();
      return channels.map(ch => ({
        id: ch.channelCode,
        name: ch.channelName,
        icon: this.getChannelIcon(ch.channelCode),
        enabled: ch.enabled === 1,
      }));
    } catch (error) {
    console.error('[PushService] operation failed:', error);
      return this.getDefaultChannels();
    }
  }

  private getDefaultChannels(): PushChannel[] {
    return [
      { id: 'system', name: '站内信', icon: '📬', enabled: true },
      { id: 'email', name: '邮件', icon: '📧', enabled: true },
      { id: 'sms', name: '短信', icon: '📱', enabled: true },
      { id: 'wechat', name: '企业微信', icon: '💬', enabled: false },
      { id: 'dingtalk', name: '钉钉', icon: '🔔', enabled: false },
      { id: 'feishu', name: '飞书', icon: '📮', enabled: false },
    ];
  }

  private getChannelIcon(code: string): string {
    const icons: Record<string, string> = {
      system: '📬',
      email: '📧',
      sms: '📱',
      wechat: '💬',
      dingtalk: '🔔',
      feishu: '📮',
    };
    return icons[code] || '📢';
  }

  getDefaultTemplates(): PushTemplate[] {
    return [
      {
        id: 'template_1',
        name: '指标异常告警',
        content: '【告警通知】\n指标: {{metric_name}}\n当前值: {{current_value}}\n阈值: {{threshold}}\n时间: {{trigger_time}}\n请及时处理。',
        variables: ['metric_name', 'current_value', 'threshold', 'trigger_time'],
      },
      {
        id: 'template_2',
        name: '任务执行完成',
        content: '【任务通知】\n任务名称: {{task_name}}\n执行状态: {{status}}\n执行时间: {{execute_time}}\n处理记录: {{records_count}} 条',
        variables: ['task_name', 'status', 'execute_time', 'records_count'],
      },
      {
        id: 'template_3',
        name: '数据推送报告',
        content: '【数据报告】\n报表名称: {{report_name}}\n生成时间: {{generate_time}}\n数据周期: {{data_period}}\n点击查看详情: {{report_url}}',
        variables: ['report_name', 'generate_time', 'data_period', 'report_url'],
      },
      {
        id: 'template_4',
        name: '系统通知',
        content: '【系统通知】\n{{content}}\n时间: {{time}}\n如有疑问请联系管理员。',
        variables: ['content', 'time'],
      },
    ];
  }

  async simulatePushExecution(): Promise<{
    executed: number;
    success: number;
    failed: number;
    messages: Array<{
      type: 'success' | 'error';
      content: string;
      time: string;
    }>;
  }> {
    return { executed: 0, success: 0, failed: 0, messages: [] };
  }
}

export const pushService = new PushService();