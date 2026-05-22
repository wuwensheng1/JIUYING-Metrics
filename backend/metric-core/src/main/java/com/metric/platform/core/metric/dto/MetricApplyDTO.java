package com.metric.platform.core.metric.dto;

import lombok.Data;
import java.time.LocalDateTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@Data
public class MetricApplyDTO {
    private Long id;
    private Long metricId;
    private String metricCode;
    private String metricName;
    private String businessDomain;
    private Long applicantId;
    private String applicantName;
    private String applyReason;
    private String status;
    private Long approvalId;
    private String approverComment;
    private String rejectReason;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class ApplyRequest {
        @NotNull(message = "指标ID不能为空")
        private Long metricId;
        @NotBlank(message = "申请原因不能为空")
        private String applyReason;
    }

    @Data
    public static class ApproveRequest {
        private String approverComment;
    }

    @Data
    public static class RejectRequest {
        @NotBlank(message = "驳回原因不能为空")
        private String rejectReason;
    }
}
