package com.metric.platform.core.metric.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.metric.dto.MetricApplyDTO;

public interface MetricApplyService {
    Long submitApply(MetricApplyDTO.ApplyRequest request, Long userId, String userName);

    PageResult<MetricApplyDTO> listMyApplies(Long userId, int page, int size);

    PageResult<MetricApplyDTO> listPendingApplies(int page, int size);

    void approve(Long applyId, MetricApplyDTO.ApproveRequest request, Long approverId, String approverName);

    void reject(Long applyId, MetricApplyDTO.RejectRequest request, Long approverId, String approverName);

    MetricApplyDTO getById(Long id);
}
