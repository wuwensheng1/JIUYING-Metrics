package com.metric.platform.core.approval.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.approval.dto.ApprovalDTO;

import java.util.Map;

public interface ApprovalService {
    PageResult<ApprovalDTO> listPending(int page, int size);
    PageResult<ApprovalDTO> listByApplicant(Long applicantId, int page, int size);
    PageResult<ApprovalDTO> listByApprover(Long approverId, int page, int size);
    ApprovalDTO getById(Long id);
    void create(ApprovalDTO.CreateRequest request, Long applicantId, String applicantName);
    void approve(Long id, Long approverId, String approverName, ApprovalDTO.ApproveRequest request);
    void cancel(Long id, Long applicantId);
    ApprovalDTO.ApprovalFlow getApprovalFlow(Long approvalId);
    void escalate(Long id, Long escalatorId, ApprovalDTO.EscalateRequest request);
    Map<String, Object> getApprovalStatistics();
}
