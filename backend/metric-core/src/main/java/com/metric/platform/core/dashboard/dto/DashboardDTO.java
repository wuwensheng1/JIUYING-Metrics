package com.metric.platform.core.dashboard.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class DashboardDTO {

    private Long id;
    private String name;
    private Long userId;
    private String layout;
    private String cards;
    private String filters;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class DashboardRequest {
        @NotBlank(message = "仪表盘名称不能为空")
        private String name;
        private Long userId;
        private String layout;
        private String cards;
        private String filters;
    }

    @Data
    public static class CardItem {
        private String cardId;
        private String metricCode;
        private String chartType;
        private String title;
    }
}
