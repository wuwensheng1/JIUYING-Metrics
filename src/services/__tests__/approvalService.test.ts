import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

vi.mock('../systemApi', () => {
  const mockApprovalApi = {
    create: vi.fn(() => Promise.resolve()),
    listPending: vi.fn(() => Promise.resolve({ records: [], total: 0, page: 1, size: 20 })),
    listMy: vi.fn(() => Promise.resolve({ records: [], total: 0, page: 1, size: 20 })),
    getById: vi.fn(() => Promise.resolve({})),
    approve: vi.fn(() => Promise.resolve()),
    cancel: vi.fn(() => Promise.resolve()),
    getToApprove: vi.fn(() => Promise.resolve({ records: [], total: 0, page: 1, size: 20 })),
    getApprovalFlow: vi.fn(() => Promise.resolve({})),
    escalate: vi.fn(() => Promise.resolve()),
    getStatistics: vi.fn(() => Promise.resolve({})),
  };
  return { approvalApi: mockApprovalApi, __mockApprovalApi: mockApprovalApi };
});

import { approvalService } from '../approvalService';

const mockApprovalApi = (await import('../systemApi') as any).__mockApprovalApi;

const sampleDTO = {
  id: 1, title: 'Test', type: 'metric', status: 'pending',
  metricId: null, metricCode: 'M001', metricName: 'Test Metric',
  content: null, reason: 'test reason', applicantId: 1, applicantName: 'User1',
  approverId: null, approverName: null, approveComment: null,
  approvedAt: null, createdAt: '2024-01-01',
};

const approvedDTO = {
  ...sampleDTO, id: 2, status: 'approved',
  approverId: 10, approverName: 'Approver1',
  approveComment: 'Looks good', approvedAt: '2024-01-02',
};

describe('approvalService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('submitMetricApproval', () => {
    it('returns failure when reason is empty', async () => {
      const result = await approvalService.submitMetricApproval({
        metricCode: 'M001', metricName: 'Test', metricId: 1,
        metricType: 'atomic', action: 'create', newData: {},
        reason: '', approvalType: 'normal',
      });
      expect(result.success).toBe(false);
      expect(result.message).toBe('申请理由不能为空');
    });

    it('returns failure when reason is whitespace', async () => {
      const result = await approvalService.submitMetricApproval({
        metricCode: 'M001', metricName: 'Test', metricId: 1,
        metricType: 'atomic', action: 'create', newData: {},
        reason: '   ', approvalType: 'normal',
      });
      expect(result.success).toBe(false);
    });

    it('returns success for create action', async () => {
      const result = await approvalService.submitMetricApproval({
        metricCode: 'M001', metricName: 'Test', metricId: 1,
        metricType: 'atomic', action: 'create', newData: {},
        reason: 'Need to create', approvalType: 'normal',
      });
      expect(result.success).toBe(true);
      expect(result.approvalId).toBeDefined();
      expect(mockApprovalApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: expect.stringContaining('创建') })
      );
    });

    it('returns success for update action', async () => {
      const result = await approvalService.submitMetricApproval({
        metricCode: 'M001', metricName: 'Test', metricId: 1,
        metricType: 'atomic', action: 'update', newData: {},
        reason: 'Need update', approvalType: 'normal',
      });
      expect(result.success).toBe(true);
      expect(mockApprovalApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: expect.stringContaining('更新') })
      );
    });

    it('returns success for delete action', async () => {
      const result = await approvalService.submitMetricApproval({
        metricCode: 'M001', metricName: 'Test', metricId: 1,
        metricType: 'atomic', action: 'delete', newData: {},
        reason: 'Need delete', approvalType: 'normal',
      });
      expect(result.success).toBe(true);
      expect(mockApprovalApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: expect.stringContaining('删除') })
      );
    });

    it('returns failure when API call fails', async () => {
      mockApprovalApi.create.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.submitMetricApproval({
        metricCode: 'M001', metricName: 'Test', metricId: 1,
        metricType: 'atomic', action: 'update', newData: {},
        reason: 'Need update', approvalType: 'normal',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('getMyPendingApprovals', () => {
    it('returns mapped records when API succeeds', async () => {
      mockApprovalApi.listPending.mockResolvedValueOnce({
        records: [sampleDTO], total: 1, page: 1, size: 20,
      });
      const result = await approvalService.getMyPendingApprovals('user1');
      expect(result).toHaveLength(1);
      expect(result[0].metricCode).toBe('M001');
    });

    it('returns empty array when API fails', async () => {
      mockApprovalApi.listPending.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.getMyPendingApprovals();
      expect(result).toEqual([]);
    });
  });

  describe('approveMetric', () => {
    it('returns success when API call succeeds', async () => {
      const result = await approvalService.approveMetric('123');
      expect(result.success).toBe(true);
      expect(mockApprovalApi.approve).toHaveBeenCalledWith(123, { approved: true });
    });

    it('returns failure when API call fails', async () => {
      mockApprovalApi.approve.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.approveMetric('123');
      expect(result.success).toBe(false);
    });
  });

  describe('rejectMetric', () => {
    it('returns failure when reason is empty', async () => {
      const result = await approvalService.rejectMetric('123', '');
      expect(result.success).toBe(false);
      expect(result.message).toBe('拒绝审批时必须填写原因');
    });

    it('returns success when valid reason is provided', async () => {
      const result = await approvalService.rejectMetric('123', 'Not valid');
      expect(result.success).toBe(true);
      expect(mockApprovalApi.approve).toHaveBeenCalledWith(123, { approved: false, comment: 'Not valid' });
    });

    it('returns failure when API call fails', async () => {
      mockApprovalApi.approve.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.rejectMetric('123', 'Reason');
      expect(result.success).toBe(false);
    });
  });

  describe('getApprovalList', () => {
    it('returns empty list when API returns empty', async () => {
      const result = await approvalService.getApprovalList();
      expect(result.records).toEqual([]);
    });

    it('filters by status', async () => {
      mockApprovalApi.listMy.mockResolvedValueOnce({
        records: [
          { ...sampleDTO, id: 1, status: 'pending' },
          { ...sampleDTO, id: 2, status: 'approved' },
        ],
        total: 2, page: 1, size: 20,
      });
      const result = await approvalService.getApprovalList({ status: ['pending'] });
      expect(result.records).toHaveLength(1);
      expect(result.records[0].status).toBe('pending');
    });

    it('filters by type', async () => {
      mockApprovalApi.listMy.mockResolvedValueOnce({
        records: [
          { ...sampleDTO, id: 1, type: 'metric' },
          { ...sampleDTO, id: 2, type: 'dimension' },
        ],
        total: 2, page: 1, size: 20,
      });
      const result = await approvalService.getApprovalList({ type: ['metric'] });
      expect(result.records).toHaveLength(1);
    });

    it('filters by keyword matching title', async () => {
      mockApprovalApi.listMy.mockResolvedValueOnce({
        records: [
          { ...sampleDTO, id: 1, title: '销售额创建申请' },
          { ...sampleDTO, id: 2, title: '订单数更新申请' },
        ],
        total: 2, page: 1, size: 20,
      });
      const result = await approvalService.getApprovalList({ keyword: '销售额' });
      expect(result.records).toHaveLength(1);
    });

    it('filters by keyword matching applicant name', async () => {
      mockApprovalApi.listMy.mockResolvedValueOnce({
        records: [
          { ...sampleDTO, id: 1, applicantName: '张三' },
          { ...sampleDTO, id: 2, applicantName: '李四' },
        ],
        total: 2, page: 1, size: 20,
      });
      const result = await approvalService.getApprovalList({ keyword: '张三' });
      expect(result.records).toHaveLength(1);
    });

    it('filters by keyword matching metric code', async () => {
      mockApprovalApi.listMy.mockResolvedValueOnce({
        records: [
          { ...sampleDTO, id: 1, metricCode: 'M001' },
          { ...sampleDTO, id: 2, metricCode: 'M002' },
        ],
        total: 2, page: 1, size: 20,
      });
      const result = await approvalService.getApprovalList({ keyword: 'M001' });
      expect(result.records).toHaveLength(1);
    });

    it('filters by keyword matching metric name', async () => {
      mockApprovalApi.listMy.mockResolvedValueOnce({
        records: [
          { ...sampleDTO, id: 1, metricName: '销售额' },
          { ...sampleDTO, id: 2, metricName: '订单数' },
        ],
        total: 2, page: 1, size: 20,
      });
      const result = await approvalService.getApprovalList({ keyword: '销售额' });
      expect(result.records).toHaveLength(1);
    });

    it('returns error result when API fails', async () => {
      mockApprovalApi.listMy.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.getApprovalList({ pageSize: 20 });
      expect(result.records).toEqual([]);
      expect(result.pageSize).toBe(20);
    });
  });

  describe('getApprovalDetail', () => {
    it('returns mapped record when found', async () => {
      mockApprovalApi.getById.mockResolvedValueOnce(sampleDTO);
      const result = await approvalService.getApprovalDetail('1');
      expect(result).not.toBeNull();
      expect(result!.id).toBe('1');
      expect(result!.targetObject.code).toBe('M001');
    });

    it('returns null when API fails', async () => {
      mockApprovalApi.getById.mockRejectedValueOnce(new Error('Not found'));
      const result = await approvalService.getApprovalDetail('999');
      expect(result).toBeNull();
    });
  });

  describe('approve', () => {
    it('returns success with comment', async () => {
      const result = await approvalService.approve('123', 'Looks good');
      expect(result.success).toBe(true);
      expect(result.message).toBe('Looks good');
      expect(mockApprovalApi.approve).toHaveBeenCalledWith(123, { approved: true, comment: 'Looks good' });
    });

    it('returns success without comment', async () => {
      const result = await approvalService.approve('123');
      expect(result.success).toBe(true);
      expect(result.message).toBe('审批已通过');
    });

    it('returns failure when API fails', async () => {
      mockApprovalApi.approve.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.approve('123');
      expect(result.success).toBe(false);
    });
  });

  describe('reject', () => {
    it('returns failure when comment is empty', async () => {
      const result = await approvalService.reject('123', '');
      expect(result.success).toBe(false);
      expect(result.message).toBe('拒绝审批时必须填写原因');
    });

    it('returns failure when comment is whitespace', async () => {
      const result = await approvalService.reject('123', '   ');
      expect(result.success).toBe(false);
    });

    it('returns success with valid comment', async () => {
      const result = await approvalService.reject('123', 'Not acceptable');
      expect(result.success).toBe(true);
      expect(result.message).toBe('审批已拒绝');
    });

    it('returns failure when API fails', async () => {
      mockApprovalApi.approve.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.reject('123', 'Reason');
      expect(result.success).toBe(false);
    });
  });

  describe('getApprovalHistory', () => {
    it('returns submitted history when no approver', async () => {
      mockApprovalApi.getById.mockResolvedValueOnce(sampleDTO);
      const result = await approvalService.getApprovalHistory('1');
      expect(result).toHaveLength(1);
      expect(result[0].action).toBe('submitted');
    });

    it('returns full history when approver exists', async () => {
      mockApprovalApi.getById.mockResolvedValueOnce(approvedDTO);
      const result = await approvalService.getApprovalHistory('2');
      expect(result).toHaveLength(2);
      expect(result[0].action).toBe('submitted');
      expect(result[1].action).toBe('approved');
    });

    it('returns rejected history for rejected status', async () => {
      mockApprovalApi.getById.mockResolvedValueOnce({
        ...approvedDTO, status: 'rejected',
      });
      const result = await approvalService.getApprovalHistory('2');
      expect(result).toHaveLength(2);
      expect(result[1].action).toBe('rejected');
    });

    it('returns empty array when API fails', async () => {
      mockApprovalApi.getById.mockRejectedValueOnce(new Error('Not found'));
      const result = await approvalService.getApprovalHistory('999');
      expect(result).toEqual([]);
    });
  });

  describe('submitApproval', () => {
    it('returns failure when reason is empty', async () => {
      const result = await approvalService.submitApproval({
        type: 'metric', action: 'create', targetCode: 'M001',
        targetName: 'Test', reason: '',
      });
      expect(result.success).toBe(false);
    });

    it('returns success for create action', async () => {
      const result = await approvalService.submitApproval({
        type: 'metric', action: 'create', targetCode: 'M001',
        targetName: 'Test', reason: 'Need it',
      });
      expect(result.success).toBe(true);
      expect(mockApprovalApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: expect.stringContaining('创建') })
      );
    });

    it('returns success for update action', async () => {
      const result = await approvalService.submitApproval({
        type: 'metric', action: 'update', targetCode: 'M001',
        targetName: 'Test', reason: 'Need update',
      });
      expect(result.success).toBe(true);
    });

    it('returns success for delete action', async () => {
      const result = await approvalService.submitApproval({
        type: 'metric', action: 'delete', targetCode: 'M001',
        targetName: 'Test', reason: 'Need delete',
      });
      expect(result.success).toBe(true);
    });

    it('returns success for grant action', async () => {
      const result = await approvalService.submitApproval({
        type: 'permission', action: 'grant', targetCode: 'P001',
        targetName: 'Perm', reason: 'Need grant',
      });
      expect(result.success).toBe(true);
      expect(mockApprovalApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: expect.stringContaining('授权') })
      );
    });

    it('returns success for revoke action', async () => {
      const result = await approvalService.submitApproval({
        type: 'permission', action: 'revoke', targetCode: 'P001',
        targetName: 'Perm', reason: 'Need revoke',
      });
      expect(result.success).toBe(true);
      expect(mockApprovalApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: expect.stringContaining('撤销') })
      );
    });

    it('includes changes in content when provided', async () => {
      const changes = [{ field: 'name', oldValue: 'A', newValue: 'B' }];
      await approvalService.submitApproval({
        type: 'metric', action: 'update', targetCode: 'M001',
        targetName: 'Test', reason: 'Need update', changes,
      });
      expect(mockApprovalApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ content: JSON.stringify(changes) })
      );
    });

    it('returns failure when API call fails', async () => {
      mockApprovalApi.create.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.submitApproval({
        type: 'metric', action: 'create', targetCode: 'M001',
        targetName: 'Test', reason: 'Need it',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('submitBatchApproval', () => {
    it('returns failure when items is empty', async () => {
      const result = await approvalService.submitBatchApproval({ items: [], action: 'approve' });
      expect(result.success).toBe(false);
    });

    it('returns failure when items exceeds 50', async () => {
      const items = Array.from({ length: 51 }, (_, i) => ({ approvalId: String(i) }));
      const result = await approvalService.submitBatchApproval({ items, action: 'approve' });
      expect(result.success).toBe(false);
    });

    it('returns success with approve action', async () => {
      mockApprovalApi.approve.mockResolvedValue({});
      const items = [{ approvalId: '1' }, { approvalId: '2' }];
      const result = await approvalService.submitBatchApproval({ items, action: 'approve' });
      expect(result.success).toBe(true);
      expect(result.batchId).toBeDefined();
      expect(result.message).toContain('通过');
    });

    it('returns success with reject action', async () => {
      mockApprovalApi.approve.mockResolvedValue({});
      const items = [{ approvalId: '1' }];
      const result = await approvalService.submitBatchApproval({ items, action: 'reject' });
      expect(result.success).toBe(true);
      expect(result.message).toContain('拒绝');
    });

    it('returns success with partial results when some API calls fail', async () => {
      mockApprovalApi.approve.mockReset();
      mockApprovalApi.approve.mockRejectedValueOnce(new Error('Network error'));
      const items = [{ approvalId: '1' }];
      const result = await approvalService.submitBatchApproval({ items, action: 'approve' });
      expect(result.success).toBe(true);
      expect(result.message).toContain('0/1');
    });
  });

  describe('approveBatch', () => {
    it('returns success when all items succeed', async () => {
      mockApprovalApi.approve.mockResolvedValue({});
      const items = [{ approvalId: '1' }, { approvalId: '2' }];
      const result = await approvalService.approveBatch({ items, action: 'approve' });
      expect(result.success).toBe(true);
      expect(result.successCount).toBe(2);
      expect(result.failedCount).toBe(0);
    });

    it('returns partial success when some items fail', async () => {
      mockApprovalApi.approve
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error('Failed'));
      const items = [{ approvalId: '1' }, { approvalId: '2' }];
      const result = await approvalService.approveBatch({ items, action: 'approve' });
      expect(result.success).toBe(false);
      expect(result.successCount).toBe(1);
      expect(result.failedCount).toBe(1);
      expect(result.failedItems[0].approvalId).toBe('2');
    });

    it('returns failure when outer try-catch triggers', async () => {
      mockApprovalApi.approve.mockImplementation(() => { throw new Error('Unexpected'); });
      const items = [{ approvalId: '1' }];
      const result = await approvalService.approveBatch({ items, action: 'approve' });
      expect(result.success).toBe(false);
      expect(result.successCount).toBe(0);
    });
  });

  describe('rejectBatch', () => {
    it('returns failure when batch comment is empty', async () => {
      const result = await approvalService.rejectBatch({
        items: [{ approvalId: '1' }], action: 'reject', batchComment: '',
      });
      expect(result.success).toBe(false);
      expect(result.failedItems[0].reason).toContain('必须填写原因');
    });

    it('returns success when all items succeed', async () => {
      mockApprovalApi.approve.mockResolvedValue({});
      const items = [{ approvalId: '1' }, { approvalId: '2' }];
      const result = await approvalService.rejectBatch({
        items, action: 'reject', batchComment: 'Batch reject reason',
      });
      expect(result.success).toBe(true);
      expect(result.successCount).toBe(2);
    });

    it('returns partial success when some items fail', async () => {
      mockApprovalApi.approve
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error('Failed'));
      const items = [{ approvalId: '1' }, { approvalId: '2' }];
      const result = await approvalService.rejectBatch({
        items, action: 'reject', batchComment: 'Reason',
      });
      expect(result.success).toBe(false);
      expect(result.failedCount).toBe(1);
    });

    it('returns failure when outer try-catch triggers', async () => {
      mockApprovalApi.approve.mockImplementation(() => { throw new Error('Unexpected'); });
      const items = [{ approvalId: '1' }];
      const result = await approvalService.rejectBatch({
        items, action: 'reject', batchComment: 'Reason',
      });
      expect(result.success).toBe(false);
      expect(result.successCount).toBe(0);
    });
  });

  describe('getBatchApprovalHistory', () => {
    it('returns empty array', async () => {
      const result = await approvalService.getBatchApprovalHistory();
      expect(result).toEqual([]);
    });
  });

  describe('submitMultiDepartmentApproval', () => {
    it('returns failure when reason is empty', async () => {
      const result = await approvalService.submitMultiDepartmentApproval({
        metricCode: 'M001', metricName: 'Test', metricId: 1, metricType: 'atomic',
        action: 'create', newData: {}, reason: '', approvalType: 'normal',
        affectedDepartments: [{ departmentId: '1', departmentName: 'Dept1', departmentHead: { id: '1', name: 'Head1' }, status: 'pending' }],
      });
      expect(result.success).toBe(false);
    });

    it('returns failure when no departments specified', async () => {
      const result = await approvalService.submitMultiDepartmentApproval({
        metricCode: 'M001', metricName: 'Test', metricId: 1, metricType: 'atomic',
        action: 'create', newData: {}, reason: 'test', approvalType: 'normal',
        affectedDepartments: [],
      });
      expect(result.success).toBe(false);
    });

    it('returns success with pending department statuses', async () => {
      const result = await approvalService.submitMultiDepartmentApproval({
        metricCode: 'M001', metricName: 'Test', metricId: 1, metricType: 'atomic',
        action: 'create', newData: {}, reason: 'test', approvalType: 'normal',
        affectedDepartments: [{ departmentId: '1', departmentName: 'Dept1', departmentHead: { id: '1', name: 'Head1' }, status: 'pending' as const }],
      });
      expect(result.success).toBe(true);
      expect(result.affectedDepartments).toHaveLength(1);
      expect(result.affectedDepartments[0].status).toBe('pending');
    });

    it('returns failure when API call fails', async () => {
      mockApprovalApi.create.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.submitMultiDepartmentApproval({
        metricCode: 'M001', metricName: 'Test', metricId: 1, metricType: 'atomic',
        action: 'update', newData: {}, reason: 'test', approvalType: 'normal',
        affectedDepartments: [{ departmentId: '1', departmentName: 'Dept1', departmentHead: { id: '1', name: 'Head1' }, status: 'pending' as const }],
      });
      expect(result.success).toBe(false);
    });
  });

  describe('getMultiDepartmentApprovalStatus', () => {
    it('returns mapped data when found', async () => {
      mockApprovalApi.getById.mockResolvedValueOnce(sampleDTO);
      const result = await approvalService.getMultiDepartmentApprovalStatus('1');
      expect(result).not.toBeNull();
      expect(result!.approvalId).toBe('1');
      expect(result!.metricCode).toBe('M001');
    });

    it('returns null when API fails', async () => {
      mockApprovalApi.getById.mockRejectedValueOnce(new Error('Not found'));
      const result = await approvalService.getMultiDepartmentApprovalStatus('999');
      expect(result).toBeNull();
    });
  });

  describe('approveByDepartment', () => {
    it('returns success when API call succeeds', async () => {
      mockApprovalApi.approve.mockResolvedValue({});
      const result = await approvalService.approveByDepartment('1', 'dept1', 'OK');
      expect(result.success).toBe(true);
      expect(result.allApproved).toBe(false);
    });

    it('returns failure when API call fails', async () => {
      mockApprovalApi.approve.mockReset();
      mockApprovalApi.approve.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.approveByDepartment('1', 'dept1');
      expect(result.success).toBe(false);
    });
  });

  describe('rejectByDepartment', () => {
    it('returns failure when rejectReason is empty', async () => {
      const result = await approvalService.rejectByDepartment('1', 'dept1', '');
      expect(result.success).toBe(false);
      expect(result.message).toContain('必须填写原因');
    });

    it('returns success with valid reason', async () => {
      mockApprovalApi.approve.mockResolvedValue({});
      const result = await approvalService.rejectByDepartment('1', 'dept1', 'Not acceptable');
      expect(result.success).toBe(true);
    });

    it('returns failure when API call fails', async () => {
      mockApprovalApi.approve.mockReset();
      mockApprovalApi.approve.mockRejectedValueOnce(new Error('Network error'));
      const result = await approvalService.rejectByDepartment('1', 'dept1', 'Reason');
      expect(result.success).toBe(false);
    });
  });
});
