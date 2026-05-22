package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("quality_detection")
public class QualityDetection {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long ruleId;
    private String metricName;
    private String ruleName;
    private String result;
    private String detail;
    private LocalDateTime detectTime;
}
