package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("alert_history")
public class AlertHistory {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long ruleId;
    private String ruleName;
    private String metricName;
    private BigDecimal alertValue;
    private BigDecimal threshold;
    private String level;
    private String status;
    private String handler;
    private String handleNote;
    private LocalDateTime alertTime;
    private LocalDateTime handleTime;
    private LocalDateTime escalatedAt;
}
