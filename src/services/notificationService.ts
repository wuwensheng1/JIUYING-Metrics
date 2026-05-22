import { notificationApi, NotificationDTO } from './notificationApi';
import { useMessageStore, Message } from '@/stores/messageStore';

export type NotificationType = 'approval_submitted' | 'approval_approved' | 'approval_rejected' | 'approval_pending' | 'system';

export interface NotificationRecipient {
  userId: string;
  userName: string;
  department: string;
  email?: string;
}

export interface NotificationData {
  type: NotificationType;
  title: string;
  content: string;
  relatedId?: string;
  relatedCode?: string;
  relatedName?: string;
  recipients: NotificationRecipient[];
  priority?: 'high' | 'normal' | 'low';
}

class NotificationService {

  async sendNotification(data: NotificationData): Promise<{ success: boolean; message: string }> {
    try {
      await notificationApi.create({
        title: data.title,
        content: data.content,
        type: data.type,
        level: data.priority === 'high' ? 'urgent' : data.priority === 'low' ? 'info' : 'normal',
        sender: 'system',
        link: data.relatedId || undefined,
      });
      return {
        success: true,
        message: `已向 ${data.recipients.length} 位相关人员发送通知`,
      };
    } catch (error) {
    console.error('[NotificationService] operation failed:', error);
      return this.sendNotificationLocal(data);
    }
  }

  private async sendNotificationLocal(data: NotificationData): Promise<{ success: boolean; message: string }> {
    const messageStore = useMessageStore.getState();

    const messageType = data.type === 'approval_rejected' ? 'alert' :
                        data.type === 'system' ? 'system' : 'push';

    for (const recipient of data.recipients) {
      const message: Omit<Message, 'id' | 'create_time'> = {
        type: messageType,
        title: data.title,
        content: data.content,
        source: 'system',
        relatedId: data.relatedId ? parseInt(data.relatedId) : undefined,
        isRead: false,
      };
      messageStore.addMessage(message);
    }

    return {
      success: true,
      message: `已向 ${data.recipients.length} 位相关人员发送通知（本地降级）`,
    };
  }

  async getNotifications(params: {
    page?: number;
    size?: number;
    type?: string;
    level?: string;
    isRead?: number;
  }): Promise<{
    records: NotificationDTO[];
    total: number;
  }> {
    try {
      const result = await notificationApi.list(params);
      return {
        records: result.records,
        total: result.total,
      };
    } catch (error) {
    console.error('[NotificationService] operation failed:', error);
      const messageStore = useMessageStore.getState();
      const messages = messageStore.messages;
      return {
        records: messages.map(m => ({
          id: m.id,
          title: m.title,
          content: m.content,
          type: m.type,
          level: m.source === 'system' ? 'normal' : 'info',
          sender: m.source,
          isRead: m.isRead ? 1 : 0,
          recipientId: null,
          link: m.relatedId ? String(m.relatedId) : null,
          createdAt: m.create_time,
        })),
        total: messages.length,
      };
    }
  }

  async markAsRead(id: number): Promise<void> {
    try {
      await notificationApi.markAsRead(id);
    } catch (error) {
    console.error('[NotificationService] operation failed:', error);
      useMessageStore.getState().markAsRead(id);
    }
  }

  async markAllAsRead(): Promise<void> {
    try {
      await notificationApi.markAllAsRead();
    } catch (error) {
    console.error('[NotificationService] operation failed:', error);
      useMessageStore.getState().markAllAsRead();
    }
  }

  async deleteNotification(id: number): Promise<void> {
    try {
      await notificationApi.delete(id);
    } catch (error) {
    console.error('[NotificationService] operation failed:', error);
      useMessageStore.getState().deleteMessage(id);
    }
  }

  async getUnreadCount(): Promise<number> {
    try {
      return await notificationApi.getUnreadCount();
    } catch (error) {
    console.error('[NotificationService] operation failed:', error);
      return useMessageStore.getState().messages.filter(m => !m.isRead).length;
    }
  }

  async notifyApprovalSubmitted(params: {
    approvalId: string;
    metricCode: string;
    metricName: string;
    action: string;
    applicantName: string;
    affectedDepartments: NotificationRecipient[];
  }): Promise<{ success: boolean; message: string }> {
    const notifyData: NotificationData = {
      type: 'approval_submitted',
      title: `指标变更申请已提交：${params.metricName}`,
      content: `${params.applicantName} 提交了指标「${params.metricName}」的${params.action === 'update' ? '修改' : params.action === 'create' ? '创建' : '删除'}申请，请相关部门的负责人进行审批。`,
      relatedId: params.approvalId,
      relatedCode: params.metricCode,
      relatedName: params.metricName,
      recipients: params.affectedDepartments,
      priority: 'high',
    };

    return this.sendNotification(notifyData);
  }

  async notifyApprovalPending(params: {
    approvalId: string;
    metricCode: string;
    metricName: string;
    applicantName: string;
    approverName: string;
  }): Promise<{ success: boolean; message: string }> {
    const notifyData: NotificationData = {
      type: 'approval_pending',
      title: `待审批：指标「${params.metricName}」`,
      content: `${params.applicantName} 提交的指标「${params.metricName}」变更申请需要您审批，请及时处理。`,
      relatedId: params.approvalId,
      relatedCode: params.metricCode,
      relatedName: params.metricName,
      recipients: [{
        userId: 'current_user',
        userName: params.approverName,
        department: '数据部门',
      }],
      priority: 'high',
    };

    return this.sendNotification(notifyData);
  }

  async notifyApprovalApproved(params: {
    approvalId: string;
    metricCode: string;
    metricName: string;
    applicantName: string;
    approverName: string;
    allApproversApproved: boolean;
  }): Promise<{ success: boolean; message: string }> {
    const notifyData: NotificationData = {
      type: 'approval_approved',
      title: `审批已通过：指标「${params.metricName}」`,
      content: params.allApproversApproved
        ? `指标「${params.metricName}」的变更申请已获得所有相关部门负责人的审批通过，变更已生效。`
        : `指标「${params.metricName}」的变更申请已获得 ${params.approverName} 的审批，等待其他部门负责人审批。`,
      relatedId: params.approvalId,
      relatedCode: params.metricCode,
      relatedName: params.metricName,
      recipients: [{
        userId: 'applicant',
        userName: params.applicantName,
        department: '数据部门',
      }],
      priority: 'normal',
    };

    return this.sendNotification(notifyData);
  }

  async notifyApprovalRejected(params: {
    approvalId: string;
    metricCode: string;
    metricName: string;
    applicantName: string;
    approverName: string;
    rejectReason: string;
  }): Promise<{ success: boolean; message: string }> {
    const notifyData: NotificationData = {
      type: 'approval_rejected',
      title: `审批已拒绝：指标「${params.metricName}」`,
      content: `指标「${params.metricName}」的变更申请已被 ${params.approverName} 拒绝。拒绝原因：${params.rejectReason}`,
      relatedId: params.approvalId,
      relatedCode: params.metricCode,
      relatedName: params.metricName,
      recipients: [{
        userId: 'applicant',
        userName: params.applicantName,
        department: '数据部门',
      }],
      priority: 'high',
    };

    return this.sendNotification(notifyData);
  }

  async notifyMultiDepartmentApproval(params: {
    approvalId: string;
    metricCode: string;
    metricName: string;
    action: string;
    applicantName: string;
    departments: NotificationRecipient[];
    pendingApprovers: string[];
  }): Promise<{ success: boolean; message: string }> {
    const notifyData: NotificationData = {
      type: 'approval_submitted',
      title: `多部门审批：指标「${params.metricName}」`,
      content: `${params.applicantName} 提交了指标「${params.metricName}」的${params.action === 'update' ? '修改' : params.action === 'create' ? '创建' : '删除'}申请，该指标影响以下部门：${params.departments.map(d => d.department).join('、')}。需要各部门负责人（${params.pendingApprovers.join('、')}）审批通过后才能生效。`,
      relatedId: params.approvalId,
      relatedCode: params.metricCode,
      relatedName: params.metricName,
      recipients: params.departments,
      priority: 'high',
    };

    return this.sendNotification(notifyData);
  }
}

export const notificationService = new NotificationService();