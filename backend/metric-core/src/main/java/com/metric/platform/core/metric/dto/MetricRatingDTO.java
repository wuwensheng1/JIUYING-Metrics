package com.metric.platform.core.metric.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class MetricRatingDTO {
    private Long id;
    private Long metricId;
    private String metricName;
    private Long userId;
    private String username;
    private Integer score;
    private String comment;
    private LocalDateTime createdAt;

    @Data
    public static class SubmitRequest {
        @NotNull(message = "评分不能为空")
        @Min(value = 1, message = "评分最低为1")
        @Max(value = 5, message = "评分最高为5")
        private Integer score;
        private String comment;
    }
}
