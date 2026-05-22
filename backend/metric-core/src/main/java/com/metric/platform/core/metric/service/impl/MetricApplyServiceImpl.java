package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.approval.dto.ApprovalDTO;
import com.metric.platform.core.approval.service.ApprovalService;
import com.metric.platform.core.metric.dto.MetricApplyDTO;
import com.metric.platform.core.metric.service.MetricApplyService;
import com.metric.platform.infra.persistence.entity.ApprovalRequest;
import com.metric.platform.infra.persistence.entity.MetricApply;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.mapper.ApprovalRequestMapper;
import com.metric.platform.infra.persistence.mapper.MetricApplyMapper;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MetricApplyServiceImpl implements MetricApplyService {

    private final MetricApplyMapper metricApplyMapper;
    private final MetricDefinitionMapper metricDefinitionMapper;
    private final ApprovalRequestMapper approvalRequestMapper;
    private final ApprovalService approvalService;

    @Override
    @Transactional
    public Long submitApply(MetricApplyDTO.ApplyRequest request, Long userId, String userName) {
        MetricDefinition metric = metricDefinitionMapper.selectById(request.getMetricId());
        if (metric == null) {
            throw new BusinessException(404, "指标不存在");
        }

        MetricApply apply = new MetricApply();
        apply.setMetricId(request.getMetricId());
        apply.setApplicantId(userId);
        apply.setApplicantName(userName);
        apply.setApplyReason(request.getApplyReason());
        apply.setStatus("pending");
        metricApplyMapper.insert(apply);

        ApprovalDTO.CreateRequest approvalRequest = new ApprovalDTO.CreateRequest();
        approvalRequest.setTitle("指标申请: " + metric.getMetricName());
        approvalRequest.setType("metric_access");
        approvalRequest.setMetricId(request.getMetricId());
        approvalRequest.setContent("申请使用指标: " + metric.getMetricName() + " (" + metric.getMetricCode() + ")");
        approvalRequest.setReason(request.getApplyReason());
        approvalService.create(approvalRequest, userId, userName);

        List<ApprovalRequest> approvals = approvalRequestMapper.selectList(
                new LambdaQueryWrapper<ApprovalRequest>()
                        .eq(ApprovalRequest::getApplicantId, userId)
                        .eq(ApprovalRequest::getMetricId, request.getMetricId())
                        .orderByDesc(ApprovalRequest::getCreatedAt)
                        .last("LIMIT 1")
        );

        if (!approvals.isEmpty()) {
            apply.setApprovalId(approvals.get(0).getId());
            metricApplyMapper.updateById(apply);
        }

        return apply.getId();
    }

    @Override
    public PageResult<MetricApplyDTO> listMyApplies(Long userId, int page, int size) {
        LambdaQueryWrapper<MetricApply> wrapper = new LambdaQueryWrapper<MetricApply>()
                .eq(MetricApply::getApplicantId, userId)
                .orderByDesc(MetricApply::getCreatedAt);

        Page<MetricApply> result = metricApplyMapper.selectPage(new Page<>(page, size), wrapper);
        List<MetricApplyDTO> dtos = result.getRecords().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());

        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    public PageResult<MetricApplyDTO> listPendingApplies(int page, int size) {
        LambdaQueryWrapper<MetricApply> wrapper = new LambdaQueryWrapper<MetricApply>()
                .eq(MetricApply::getStatus, "pending")
                .orderByDesc(MetricApply::getCreatedAt);

        Page<MetricApply> result = metricApplyMapper.selectPage(new Page<>(page, size), wrapper);
        List<MetricApplyDTO> dtos = result.getRecords().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());

        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    @Transactional
    public void approve(Long applyId, MetricApplyDTO.ApproveRequest request, Long approverId, String approverName) {
        MetricApply apply = metricApplyMapper.selectById(applyId);
        if (apply == null) {
            throw new BusinessException(404, "申请记录不存在");
        }
        if (!"pending".equals(apply.getStatus())) {
            throw new BusinessException("该申请已处理");
        }

        apply.setStatus("approved");
        apply.setApproverComment(request.getApproverComment());
        metricApplyMapper.updateById(apply);

        if (apply.getApprovalId() != null) {
            ApprovalDTO.ApproveRequest approvalReq = new ApprovalDTO.ApproveRequest();
            approvalReq.setApproved(true);
            approvalReq.setComment(request.getApproverComment());
            approvalService.approve(apply.getApprovalId(), approverId, approverName, approvalReq);
        }
    }

    @Override
    @Transactional
    public void reject(Long applyId, MetricApplyDTO.RejectRequest request, Long approverId, String approverName) {
        MetricApply apply = metricApplyMapper.selectById(applyId);
        if (apply == null) {
            throw new BusinessException(404, "申请记录不存在");
        }
        if (!"pending".equals(apply.getStatus())) {
            throw new BusinessException("该申请已处理");
        }

        apply.setStatus("rejected");
        apply.setRejectReason(request.getRejectReason());
        metricApplyMapper.updateById(apply);

        if (apply.getApprovalId() != null) {
            ApprovalDTO.ApproveRequest approvalReq = new ApprovalDTO.ApproveRequest();
            approvalReq.setApproved(false);
            approvalReq.setComment(request.getRejectReason());
            approvalService.approve(apply.getApprovalId(), approverId, approverName, approvalReq);
        }
    }

    @Override
    public MetricApplyDTO getById(Long id) {
        MetricApply apply = metricApplyMapper.selectById(id);
        if (apply == null) {
            throw new BusinessException(404, "申请记录不存在");
        }
        return convertToDTO(apply);
    }

    private MetricApplyDTO convertToDTO(MetricApply apply) {
        MetricApplyDTO dto = new MetricApplyDTO();
        dto.setId(apply.getId());
        dto.setMetricId(apply.getMetricId());
        dto.setApplicantId(apply.getApplicantId());
        dto.setApplicantName(apply.getApplicantName());
        dto.setApplyReason(apply.getApplyReason());
        dto.setStatus(apply.getStatus());
        dto.setApprovalId(apply.getApprovalId());
        dto.setApproverComment(apply.getApproverComment());
        dto.setRejectReason(apply.getRejectReason());
        dto.setCreatedAt(apply.getCreatedAt());
        dto.setUpdatedAt(apply.getUpdatedAt());

        MetricDefinition metric = metricDefinitionMapper.selectById(apply.getMetricId());
        if (metric != null) {
            dto.setMetricCode(metric.getMetricCode());
            dto.setMetricName(metric.getMetricName());
            dto.setBusinessDomain(metric.getBusinessDomain());
        }

        return dto;
    }
}
