package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("training_task")
public class TrainingTask {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String taskName;
    private Long modelId;
    private String modelType;
    private String dataset;
    private String status;
    private Integer progress;
    private Integer epochs;
    private Integer currentEpoch;
    private BigDecimal accuracy;
    private BigDecimal loss;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String creator;
    @TableLogic
    private Integer deleted;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
