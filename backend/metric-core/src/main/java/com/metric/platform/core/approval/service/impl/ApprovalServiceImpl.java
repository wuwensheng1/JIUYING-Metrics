package com.metric.platform.core.approval.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.approval.dto.ApprovalDTO;
import com.metric.platform.core.approval.service.ApprovalService;
import com.metric.platform.infra.persistence.entity.ApprovalRequest;
import com.metric.platform.infra.persistence.mapper.ApprovalRequestMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ApprovalServiceImpl implements ApprovalService {

    private final ApprovalRequestMapper approvalMapper;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public PageResult<ApprovalDTO> listPending(int page, int size) {
        LambdaQueryWrapper<ApprovalRequest> wrapper = new LambdaQueryWrapper<ApprovalRequest>()
                .eq(ApprovalRequest::getStatus, "pending")
                .orderByDesc(ApprovalRequest::getCreatedAt);
        Page<ApprovalRequest> result = approvalMapper.selectPage(new Page<>(page, size), wrapper);
        List<ApprovalDTO> dtos = result.getRecords().stream().map(this::convertToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    public PageResult<ApprovalDTO> listByApplicant(Long applicantId, int page, int size) {
        LambdaQueryWrapper<ApprovalRequest> wrapper = new LambdaQueryWrapper<ApprovalRequest>()
                .eq(ApprovalRequest::getApplicantId, applicantId)
                .orderByDesc(ApprovalRequest::getCreatedAt);
        Page<ApprovalRequest> result = approvalMapper.selectPage(new Page<>(page, size), wrapper);
        List<ApprovalDTO> dtos = result.getRecords().stream().map(this::convertToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    public ApprovalDTO getById(Long id) {
        ApprovalRequest entity = approvalMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "审批记录不存在");
        return convertToDTO(entity);
    }

    @Override
    public void create(ApprovalDTO.CreateRequest request, Long applicantId, String applicantName) {
        ApprovalRequest entity = new ApprovalRequest();
        entity.setTitle(request.getTitle());
        entity.setType(request.getType());
        entity.setStatus("pending");
        entity.setMetricId(request.getMetricId());
        entity.setContent(request.getContent());
        entity.setReason(request.getReason());
        entity.setApplicantId(applicantId);
        entity.setApplicantName(applicantName);
        
        if (request.getApprovalLevels() != null && !request.getApprovalLevels().isEmpty()) {
            try {
                entity.setApprovalConfig(objectMapper.writeValueAsString(request.getApprovalLevels()));
                entity.setCurrentLevel(1);
                entity.setTotalLevels(request.getApprovalLevels().size());
            } catch (Exception e) {
                log.warn("序列化审批配置失败: {}", e.getMessage());
            }
        } else {
            entity.setCurrentLevel(1);
            entity.setTotalLevels(1);
        }
        
        approvalMapper.insert(entity);
    }

    @Override
    @Transactional
    public void approve(Long id, Long approverId, String approverName, ApprovalDTO.ApproveRequest request) {
        ApprovalRequest entity = approvalMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "审批记录不存在");
        if (!"pending".equals(entity.getStatus())) throw new BusinessException("该申请已处理");

        if (hasMultiLevelApproval(entity)) {
            processMultiLevelApproval(entity, approverId, approverName, request);
        } else {
            entity.setApproverId(approverId);
            entity.setApproverName(approverName);
            entity.setApproveComment(request.getComment());
            entity.setApprovedAt(LocalDateTime.now());
            entity.setStatus(request.getApproved() ? "approved" : "rejected");
            approvalMapper.updateById(entity);
        }
    }

    private boolean hasMultiLevelApproval(ApprovalRequest entity) {
        return StringUtils.hasText(entity.getApprovalConfig()) && entity.getTotalLevels() > 1;
    }

    private void processMultiLevelApproval(ApprovalRequest entity, Long approverId, String approverName, ApprovalDTO.ApproveRequest request) {
        if (!request.getApproved()) {
            entity.setApproverId(approverId);
            entity.setApproverName(approverName);
            entity.setApproveComment(request.getComment());
            entity.setApprovedAt(LocalDateTime.now());
            entity.setStatus("rejected");
            approvalMapper.updateById(entity);
            return;
        }

        List<ApprovalDTO.ApprovalLevel> levels = parseApprovalLevels(entity.getApprovalConfig());
        int currentLevel = entity.getCurrentLevel() != null ? entity.getCurrentLevel() : 1;

        if (currentLevel >= levels.size()) {
            entity.setApproverId(approverId);
            entity.setApproverName(approverName);
            entity.setApproveComment(request.getComment());
            entity.setApprovedAt(LocalDateTime.now());
            entity.setStatus("approved");
            entity.setCurrentLevel(currentLevel);
            approvalMapper.updateById(entity);
        } else {
            String levelComments = entity.getLevelComments() != null ? entity.getLevelComments() : "[]";
            List<Map<String, Object>> comments = parseLevelComments(levelComments);
            
            Map<String, Object> levelComment = new LinkedHashMap<>();
            levelComment.put("level", currentLevel);
            levelComment.put("approverId", approverId);
            levelComment.put("approverName", approverName);
            levelComment.put("comment", request.getComment());
            levelComment.put("approvedAt", LocalDateTime.now().toString());
            comments.add(levelComment);
            
            try {
                entity.setLevelComments(objectMapper.writeValueAsString(comments));
            } catch (Exception e) {
                log.warn("序列化审批层级备注失败: {}", e.getMessage());
            }
            
            entity.setCurrentLevel(currentLevel + 1);
            approvalMapper.updateById(entity);
            
            log.info("多级审批: 第{}级审批通过, 进入第{}级", currentLevel, currentLevel + 1);
        }
    }

    @Override
    @Transactional
    public void cancel(Long id, Long applicantId) {
        ApprovalRequest entity = approvalMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "审批记录不存在");
        if (!entity.getApplicantId().equals(applicantId)) throw new BusinessException("只能撤回自己的申请");
        if (!"pending".equals(entity.getStatus())) throw new BusinessException("该申请已处理，无法撤回");
        entity.setStatus("cancelled");
        approvalMapper.updateById(entity);
    }

    private ApprovalDTO convertToDTO(ApprovalRequest entity) {
        ApprovalDTO dto = new ApprovalDTO();
        dto.setId(entity.getId());
        dto.setTitle(entity.getTitle());
        dto.setType(entity.getType());
        dto.setStatus(entity.getStatus());
        dto.setMetricId(entity.getMetricId());
        dto.setMetricCode(entity.getMetricCode());
        dto.setMetricName(entity.getMetricName());
        dto.setContent(entity.getContent());
        dto.setReason(entity.getReason());
        dto.setApplicantId(entity.getApplicantId());
        dto.setApplicantName(entity.getApplicantName());
        dto.setApproverId(entity.getApproverId());
        dto.setApproverName(entity.getApproverName());
        dto.setApproveComment(entity.getApproveComment());
        dto.setApprovedAt(entity.getApprovedAt());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setCurrentLevel(entity.getCurrentLevel());
        dto.setTotalLevels(entity.getTotalLevels());
        
        if (StringUtils.hasText(entity.getLevelComments())) {
            try {
                dto.setLevelComments(objectMapper.readValue(entity.getLevelComments(), new TypeReference<List<Map<String, Object>>>() {}));
            } catch (Exception e) {
                log.warn("解析审批层级备注失败: {}", e.getMessage());
            }
        }
        
        return dto;
    }

    private List<ApprovalDTO.ApprovalLevel> parseApprovalLevels(String configJson) {
        if (!StringUtils.hasText(configJson)) {
            return Collections.emptyList();
        }
        try {
            return objectMapper.readValue(configJson, new TypeReference<List<ApprovalDTO.ApprovalLevel>>() {});
        } catch (Exception e) {
            log.warn("解析审批层级配置失败: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    private List<Map<String, Object>> parseLevelComments(String commentsJson) {
        if (!StringUtils.hasText(commentsJson)) {
            return new ArrayList<>();
        }
        try {
            return objectMapper.readValue(commentsJson, new TypeReference<List<Map<String, Object>>>() {});
        } catch (Exception e) {
            log.warn("解析层级备注失败: {}", e.getMessage());
            return new ArrayList<>();
        }
    }

    @Override
    public PageResult<ApprovalDTO> listByApprover(Long approverId, int page, int size) {
        LambdaQueryWrapper<ApprovalRequest> wrapper = new LambdaQueryWrapper<ApprovalRequest>()
                .eq(ApprovalRequest::getStatus, "pending")
                .and(w -> w.isNull(ApprovalRequest::getApproverId)
                        .or()
                        .eq(ApprovalRequest::getApproverId, approverId))
                .orderByDesc(ApprovalRequest::getCreatedAt);
        
        Page<ApprovalRequest> result = approvalMapper.selectPage(new Page<>(page, size), wrapper);
        List<ApprovalDTO> dtos = result.getRecords().stream().map(this::convertToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    public ApprovalDTO.ApprovalFlow getApprovalFlow(Long approvalId) {
        ApprovalRequest entity = approvalMapper.selectById(approvalId);
        if (entity == null) throw new BusinessException(404, "审批记录不存在");
        
        ApprovalDTO.ApprovalFlow flow = new ApprovalDTO.ApprovalFlow();
        flow.setApprovalId(approvalId);
        flow.setCurrentLevel(entity.getCurrentLevel());
        flow.setTotalLevels(entity.getTotalLevels());
        flow.setStatus(entity.getStatus());
        
        if (StringUtils.hasText(entity.getApprovalConfig())) {
            flow.setLevels(parseApprovalLevels(entity.getApprovalConfig()));
        }
        
        if (StringUtils.hasText(entity.getLevelComments())) {
            flow.setHistory(parseLevelComments(entity.getLevelComments()));
        }
        
        return flow;
    }

    @Override
    @Transactional
    public void escalate(Long id, Long escalatorId, ApprovalDTO.EscalateRequest request) {
        ApprovalRequest entity = approvalMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "审批记录不存在");
        if (!"pending".equals(entity.getStatus())) throw new BusinessException("该申请已处理");
        
        String escalationHistory = entity.getEscalationHistory() != null ? entity.getEscalationHistory() : "[]";
        List<Map<String, Object>> history = parseLevelComments(escalationHistory);
        
        Map<String, Object> escalation = new LinkedHashMap<>();
        escalation.put("escalatorId", escalatorId);
        escalation.put("reason", request.getReason());
        if (request.getEscalateToUserId() != null) {
            escalation.put("escalateToUserId", request.getEscalateToUserId());
        }
        escalation.put("escalatedAt", LocalDateTime.now().toString());
        history.add(escalation);
        
        try {
            entity.setEscalationHistory(objectMapper.writeValueAsString(history));
        } catch (Exception e) {
            log.warn("序列化升级记录失败: {}", e.getMessage());
        }
        
        if (entity.getCurrentLevel() != null && entity.getTotalLevels() != null 
                && entity.getCurrentLevel() < entity.getTotalLevels()) {
            entity.setCurrentLevel(entity.getCurrentLevel() + 1);
            log.info("审批升级: 从第{}级升级到第{}级", entity.getCurrentLevel() - 1, entity.getCurrentLevel());
        }
        
        approvalMapper.updateById(entity);
    }

    @Override
    public Map<String, Object> getApprovalStatistics() {
        Map<String, Object> stats = new LinkedHashMap<>();
        
        long total = approvalMapper.selectCount(null);
        
        LambdaQueryWrapper<ApprovalRequest> pendingWrapper = new LambdaQueryWrapper<>();
        pendingWrapper.eq(ApprovalRequest::getStatus, "pending");
        long pendingCount = approvalMapper.selectCount(pendingWrapper);
        
        LambdaQueryWrapper<ApprovalRequest> approvedWrapper = new LambdaQueryWrapper<>();
        approvedWrapper.eq(ApprovalRequest::getStatus, "approved");
        long approvedCount = approvalMapper.selectCount(approvedWrapper);
        
        LambdaQueryWrapper<ApprovalRequest> rejectedWrapper = new LambdaQueryWrapper<>();
        rejectedWrapper.eq(ApprovalRequest::getStatus, "rejected");
        long rejectedCount = approvalMapper.selectCount(rejectedWrapper);
        
        stats.put("total", total);
        stats.put("pendingCount", pendingCount);
        stats.put("approvedCount", approvedCount);
        stats.put("rejectedCount", rejectedCount);
        
        return stats;
    }
}
