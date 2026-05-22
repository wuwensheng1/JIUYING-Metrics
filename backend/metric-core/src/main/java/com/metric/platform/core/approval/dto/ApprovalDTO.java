package com.metric.platform.core.approval.dto;

import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
public class ApprovalDTO {
    private Long id;
    private String title;
    private String type;
    private String status;
    private Long metricId;
    private String metricCode;
    private String metricName;
    private String content;
    private String reason;
    private Long applicantId;
    private String applicantName;
    private Long approverId;
    private String approverName;
    private String approveComment;
    private LocalDateTime approvedAt;
    private LocalDateTime createdAt;
    private Integer currentLevel;
    private Integer totalLevels;
    private List<Map<String, Object>> levelComments;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "申请标题不能为空")
        private String title;
        @NotBlank(message = "申请类型不能为空")
        private String type;
        @NotNull(message = "指标ID不能为空")
        private Long metricId;
        private String content;
        private String reason;
        private List<ApprovalLevel> approvalLevels;
    }

    @Data
    public static class ApproveRequest {
        @NotNull(message = "审批结果不能为空")
        private Boolean approved;
        private String comment;
    }

    @Data
    public static class ApprovalLevel {
        private Integer level;
        private String role;
        private Long userId;
        private String userName;
        private String department;
    }

    @Data
    public static class ApprovalFlow {
        private Long approvalId;
        private Integer currentLevel;
        private Integer totalLevels;
        private String status;
        private List<ApprovalLevel> levels;
        private List<Map<String, Object>> history;
    }

    @Data
    public static class StatisticsDTO {
        private Long total;
        private Long pendingCount;
        private Long approvedCount;
        private Long rejectedCount;
    }

    @Data
    public static class EscalateRequest {
        @NotBlank(message = "升级原因不能为空")
        private String reason;
        private Long escalateToUserId;
    }
}
