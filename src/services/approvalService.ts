import { approvalApi, ApprovalDTO } from './systemApi';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type ApprovalLevel = 'level1' | 'level2' | 'level3' | 'final';
export type ApprovalType = 'metric' | 'dimension' | 'model' | 'datasource' | 'permission';
export type ApprovalAction = 'create' | 'update' | 'delete' | 'grant' | 'revoke';

export interface ApprovalApplicant {
  id: string;
  name: string;
  department: string;
  email: string;
}

export interface ApprovalChange {
  field: string;
  oldValue?: string | number | boolean | null;
  newValue?: string | number | boolean | null;
}

export interface ApprovalStep {
  level: ApprovalLevel;
  levelName: string;
  approver: {
    id: string;
    name: string;
    department: string;
  };
  status: ApprovalStatus;
  comment?: string;
  actionTime?: string;
  order: number;
}

export interface ApprovalRecord {
  id: string;
  title: string;
  type: ApprovalType;
  action: ApprovalAction;
  status: ApprovalStatus;
  currentLevel: ApprovalLevel;
  totalLevels: number;
  applicant: ApprovalApplicant;
  targetObject: {
    code: string;
    name: string;
    description?: string;
  };
  changes: ApprovalChange[];
  reason: string;
  steps: ApprovalStep[];
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalHistory {
  id: string;
  approvalId: string;
  action: 'approved' | 'rejected' | 'submitted' | 'cancelled' | 'escalated';
  actor: {
    id: string;
    name: string;
    role: string;
  };
  comment?: string;
  timestamp: string;
  level?: ApprovalLevel;
}

export interface ApprovalListQuery {
  status?: ApprovalStatus[];
  type?: ApprovalType[];
  currentLevel?: ApprovalLevel;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface ApprovalListResponse {
  records: ApprovalRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface BatchApprovalItem {
  approvalId: string;
  comment?: string;
}

export interface BatchApprovalRequest {
  items: BatchApprovalItem[];
  action: 'approve' | 'reject';
  batchComment?: string;
}

export interface BatchApprovalResult {
  success: boolean;
  totalCount: number;
  successCount: number;
  failedCount: number;
  failedItems: {
    approvalId: string;
    reason: string;
  }[];
}

export interface BatchApprovalRecord {
  id: string;
  title: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  action: 'approve' | 'reject';
  totalCount: number;
  successCount: number;
  failedCount: number;
  createdAt: string;
  completedAt?: string;
  operator: {
    id: string;
    name: string;
    department: string;
  };
}

export interface DepartmentApproval {
  departmentId: string;
  departmentName: string;
  departmentHead: {
    id: string;
    name: string;
  };
  status: ApprovalStatus;
  comment?: string;
  actionTime?: string;
}

export interface MultiDepartmentApprovalRequest {
  approvalId: string;
  metricCode: string;
  metricName: string;
  metricId: number;
  metricType: 'atomic' | 'derived';
  action: 'create' | 'update' | 'delete';
  oldData?: Record<string, unknown>;
  newData: Record<string, unknown>;
  reason: string;
  approvalType: 'normal' | 'urgent';
  applicant: {
    id: string;
    name: string;
    department: string;
  };
  affectedDepartments: DepartmentApproval[];
  changes: ApprovalChange[];
  createdAt: string;
  updatedAt: string;
}

export interface MultiDepartmentApprovalResponse {
  success: boolean;
  approvalId?: string;
  affectedDepartments: DepartmentApproval[];
  message: string;
}

function mapDTOToApprovalRecord(dto: ApprovalDTO): ApprovalRecord {
  return {
    id: String(dto.id),
    title: dto.title,
    type: (dto.type as ApprovalType) || 'metric',
    action: 'update' as ApprovalAction,
    status: (dto.status as ApprovalStatus) || 'pending',
    currentLevel: 'level1',
    totalLevels: 1,
    applicant: {
      id: String(dto.applicantId),
      name: dto.applicantName,
      department: '',
      email: '',
    },
    targetObject: {
      code: dto.metricCode || '',
      name: dto.metricName || '',
      description: dto.content || undefined,
    },
    changes: [],
    reason: dto.reason || '',
    steps: [],
    createdAt: dto.createdAt,
    updatedAt: dto.approvedAt || dto.createdAt,
  };
}

class ApprovalService {

  async submitMetricApproval(data: {
    metricCode: string;
    metricName: string;
    metricId: number;
    metricType: 'atomic' | 'derived';
    action: 'create' | 'update' | 'delete';
    oldData?: Record<string, unknown>;
    newData: Record<string, unknown>;
    reason: string;
    approvalType: 'normal' | 'urgent';
  }): Promise<{ success: boolean; approvalId?: string; message: string }> {
    if (!data.reason || data.reason.trim() === '') {
      return { success: false, message: '申请理由不能为空' };
    }

    try {
      await approvalApi.create({
        title: `${data.metricName}${data.action === 'create' ? '创建' : data.action === 'update' ? '更新' : '删除'}申请`,
        type: 'metric',
        metricId: data.metricId,
        content: JSON.stringify({ oldData: data.oldData, newData: data.newData, metricType: data.metricType, approvalType: data.approvalType }),
        reason: data.reason,
      });
      return { success: true, approvalId: `metric_apr_${Date.now()}`, message: '审批申请已提交' };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return { success: false, message: '操作失败，请稍后重试' };
    }
  }

  async getMyPendingApprovals(userId?: string): Promise<Record<string, unknown>[]> {
    try {
      const result = await approvalApi.listPending(1, 50);
      return result.records.map(dto => {
        const record = mapDTOToApprovalRecord(dto);
        return {
          id: record.id,
          metricCode: record.targetObject.code,
          metricName: record.targetObject.name,
          metricType: 'atomic' as const,
          action: 'update' as const,
          status: record.status,
          reason: record.reason,
          approvalType: 'normal' as const,
          submittedBy: record.applicant.name,
          submittedAt: record.createdAt,
          affectedDepartments: [],
          changes: [],
          downstreamImpact: { metricCount: 0, reportCount: 0, taskCount: 0, affectedDepartments: [] },
        };
      });
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return [];
    }
  }

  async approveMetric(approvalId: string): Promise<{ success: boolean; message: string }> {
    try {
      await approvalApi.approve(Number(approvalId), { approved: true });
      return { success: true, message: '审批已通过' };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return { success: false, message: '操作失败，请稍后重试' };
    }
  }

  async rejectMetric(approvalId: string, reason: string): Promise<{ success: boolean; message: string }> {
    if (!reason || reason.trim() === '') {
      return { success: false, message: '拒绝审批时必须填写原因' };
    }
    try {
      await approvalApi.approve(Number(approvalId), { approved: false, comment: reason });
      return { success: true, message: '审批已拒绝' };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return { success: false, message: '操作失败，请稍后重试' };
    }
  }

  async getApprovalList(query: ApprovalListQuery = {}): Promise<ApprovalListResponse> {
    const { page = 1, pageSize = 10 } = query;

    try {
      const result = await approvalApi.listMy(page, pageSize);
      let records = result.records.map(mapDTOToApprovalRecord);

      if (query.status && query.status.length > 0) {
        records = records.filter(r => query.status!.includes(r.status));
      }
      if (query.type && query.type.length > 0) {
        records = records.filter(r => query.type!.includes(r.type));
      }
      if (query.keyword) {
        const lowerKeyword = query.keyword.toLowerCase();
        records = records.filter(
          r =>
            r.title.toLowerCase().includes(lowerKeyword) ||
            r.applicant.name.toLowerCase().includes(lowerKeyword) ||
            r.targetObject.code.toLowerCase().includes(lowerKeyword) ||
            r.targetObject.name.toLowerCase().includes(lowerKeyword)
        );
      }

      return {
        records,
        total: result.total,
        page: result.page,
        pageSize: result.size,
      };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return { records: [], total: 0, page: 1, pageSize: query.pageSize || 10 };
    }
  }

  async getApprovalDetail(id: string): Promise<ApprovalRecord | null> {
    try {
      const dto = await approvalApi.getById(Number(id));
      return mapDTOToApprovalRecord(dto);
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return null;
    }
  }

  async approve(approvalId: string, comment?: string): Promise<{ success: boolean; message: string }> {
    try {
      await approvalApi.approve(Number(approvalId), { approved: true, comment });
      return { success: true, message: comment || '审批已通过' };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return { success: false, message: '操作失败，请稍后重试' };
    }
  }

  async reject(approvalId: string, comment: string): Promise<{ success: boolean; message: string }> {
    if (!comment || comment.trim() === '') {
      return { success: false, message: '拒绝审批时必须填写原因' };
    }
    try {
      await approvalApi.approve(Number(approvalId), { approved: false, comment });
      return { success: true, message: '审批已拒绝' };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return { success: false, message: '操作失败，请稍后重试' };
    }
  }

  async getApprovalHistory(approvalId: string): Promise<ApprovalHistory[]> {
    try {
      const dto = await approvalApi.getById(Number(approvalId));
      const history: ApprovalHistory[] = [
        {
          id: `hist_${approvalId}_0`,
          approvalId,
          action: 'submitted',
          actor: { id: String(dto.applicantId), name: dto.applicantName, role: '申请人' },
          timestamp: dto.createdAt,
        },
      ];
      if (dto.approverName && dto.approvedAt) {
        history.push({
          id: `hist_${approvalId}_1`,
          approvalId,
          action: dto.status === 'approved' ? 'approved' : 'rejected',
          actor: { id: String(dto.approverId), name: dto.approverName, role: '审批人' },
          comment: dto.approveComment || undefined,
          timestamp: dto.approvedAt,
        });
      }
      return history.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return [];
    }
  }

  async submitApproval(data: {
    type: ApprovalType;
    action: ApprovalAction;
    targetCode: string;
    targetName: string;
    reason: string;
    changes?: ApprovalChange[];
  }): Promise<{ success: boolean; approvalId?: string; message: string }> {
    if (!data.reason || data.reason.trim() === '') {
      return { success: false, message: '申请理由不能为空' };
    }

    try {
      await approvalApi.create({
        title: `${data.targetName}${data.action === 'create' ? '创建' : data.action === 'update' ? '更新' : data.action === 'delete' ? '删除' : data.action === 'grant' ? '授权' : '撤销'}申请`,
        type: data.type,
        content: data.changes ? JSON.stringify(data.changes) : undefined,
        reason: data.reason,
      });
      return { success: true, approvalId: `apr_${Date.now()}`, message: '审批申请已提交' };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return { success: false, message: '操作失败，请稍后重试' };
    }
  }

  async submitBatchApproval(request: BatchApprovalRequest): Promise<{ success: boolean; batchId?: string; message: string }> {
    if (!request.items || request.items.length === 0) {
      return { success: false, message: '批量审批项不能为空' };
    }
    if (request.items.length > 50) {
      return { success: false, message: '单次批量审批最多支持50条记录' };
    }

    try {
      const results = await Promise.allSettled(
        request.items.map(item =>
          approvalApi.approve(Number(item.approvalId), {
            approved: request.action === 'approve',
            comment: item.comment || request.batchComment,
          })
        )
      );
      const successCount = results.filter(r => r.status === 'fulfilled').length;
      return {
        success: true,
        batchId: `batch_${Date.now()}`,
        message: `批量${request.action === 'approve' ? '通过' : '拒绝'}申请已提交，成功 ${successCount}/${request.items.length} 条`,
      };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return {
        success: false,
        message: '操作失败，请稍后重试',
      };
    }
  }

  async approveBatch(request: BatchApprovalRequest): Promise<BatchApprovalResult> {
    try {
      const results = await Promise.allSettled(
        request.items.map(item =>
          approvalApi.approve(Number(item.approvalId), { approved: true, comment: item.comment })
        )
      );
      const failedItems: { approvalId: string; reason: string }[] = [];
      let successCount = 0;
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') {
          successCount++;
        } else {
          failedItems.push({ approvalId: request.items[i].approvalId, reason: r.reason?.message || '审批失败' });
        }
      });
      return {
        success: failedItems.length === 0,
        totalCount: request.items.length,
        successCount,
        failedCount: failedItems.length,
        failedItems,
      };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return {
        success: false,
        totalCount: request.items.length,
        successCount: 0,
        failedCount: request.items.length,
        failedItems: request.items.map(item => ({ approvalId: item.approvalId, reason: '操作失败' })),
      };
    }
  }

  async rejectBatch(request: BatchApprovalRequest): Promise<BatchApprovalResult> {
    if (!request.batchComment || request.batchComment.trim() === '') {
      return {
        success: false,
        totalCount: request.items.length,
        successCount: 0,
        failedCount: request.items.length,
        failedItems: request.items.map(item => ({
          approvalId: item.approvalId,
          reason: '批量拒绝时必须填写原因',
        })),
      };
    }

    try {
      const results = await Promise.allSettled(
        request.items.map(item =>
          approvalApi.approve(Number(item.approvalId), { approved: false, comment: request.batchComment })
        )
      );
      const failedItems: { approvalId: string; reason: string }[] = [];
      let successCount = 0;
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') {
          successCount++;
        } else {
          failedItems.push({ approvalId: request.items[i].approvalId, reason: r.reason?.message || '审批失败' });
        }
      });
      return {
        success: failedItems.length === 0,
        totalCount: request.items.length,
        successCount,
        failedCount: failedItems.length,
        failedItems,
      };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return {
        success: false,
        totalCount: request.items.length,
        successCount: 0,
        failedCount: request.items.length,
        failedItems: request.items.map(item => ({ approvalId: item.approvalId, reason: '操作失败' })),
      };
    }
  }

  async getBatchApprovalHistory(): Promise<BatchApprovalRecord[]> {
    return [];
  }

  async submitMultiDepartmentApproval(data: {
    metricCode: string;
    metricName: string;
    metricId: number;
    metricType: 'atomic' | 'derived';
    action: 'create' | 'update' | 'delete';
    oldData?: Record<string, unknown>;
    newData: Record<string, unknown>;
    reason: string;
    approvalType: 'normal' | 'urgent';
    affectedDepartments: DepartmentApproval[];
  }): Promise<MultiDepartmentApprovalResponse> {
    if (!data.reason || data.reason.trim() === '') {
      return { success: false, affectedDepartments: [], message: '申请理由不能为空' };
    }
    if (data.affectedDepartments.length === 0) {
      return { success: false, affectedDepartments: [], message: '必须指定至少一个受影响部门' };
    }

    try {
      await approvalApi.create({
        title: `${data.metricName}${data.action === 'create' ? '创建' : data.action === 'update' ? '更新' : '删除'}申请（多部门）`,
        type: 'metric',
        metricId: data.metricId,
        content: JSON.stringify({ oldData: data.oldData, newData: data.newData, metricType: data.metricType, approvalType: data.approvalType, affectedDepartments: data.affectedDepartments }),
        reason: data.reason,
      });
      const updatedDepartments = data.affectedDepartments.map(dept => ({ ...dept, status: 'pending' as ApprovalStatus }));
      return {
        success: true,
        approvalId: `metric_apr_${Date.now()}`,
        affectedDepartments: updatedDepartments,
        message: `审批申请已提交，需要 ${updatedDepartments.length} 个部门负责人审批通过`,
      };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return {
        success: false,
        affectedDepartments: [],
        message: '操作失败，请稍后重试',
      };
    }
  }

  async getMultiDepartmentApprovalStatus(approvalId: string): Promise<MultiDepartmentApprovalRequest | null> {
    try {
      const dto = await approvalApi.getById(Number(approvalId));
      return {
        approvalId: String(dto.id),
        metricCode: dto.metricCode || '',
        metricName: dto.metricName || '',
        metricId: dto.metricId || 0,
        metricType: 'atomic',
        action: 'update',
        oldData: {},
        newData: {},
        reason: dto.reason || '',
        approvalType: 'normal',
        applicant: { id: String(dto.applicantId), name: dto.applicantName, department: '' },
        affectedDepartments: [],
        changes: [],
        createdAt: dto.createdAt,
        updatedAt: dto.approvedAt || dto.createdAt,
      };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return null;
    }
  }

  async approveByDepartment(
    approvalId: string,
    departmentId: string,
    comment?: string
  ): Promise<{ success: boolean; allApproved: boolean; message: string }> {
    try {
      await approvalApi.approve(Number(approvalId), { approved: true, comment });
      return { success: true, allApproved: false, message: '该部门审批已通过' };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return { success: false, allApproved: false, message: '操作失败，请稍后重试' };
    }
  }

  async rejectByDepartment(
    approvalId: string,
    departmentId: string,
    rejectReason: string
  ): Promise<{ success: boolean; message: string }> {
    if (!rejectReason || rejectReason.trim() === '') {
      return { success: false, message: '拒绝审批时必须填写原因' };
    }
    try {
      await approvalApi.approve(Number(approvalId), { approved: false, comment: rejectReason });
      return { success: true, message: '审批已拒绝，该指标变更申请终止' };
    } catch (error) {
      console.error('[ApprovalService] operation failed:', error);
      return { success: false, message: '操作失败，请稍后重试' };
    }
  }

}

export const approvalService = new ApprovalService();
