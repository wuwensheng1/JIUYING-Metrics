package com.metric.platform.core.datasource.dto;

import lombok.Data;
import java.util.List;
import java.util.Map;

public class DorisDTO {

    @Data
    public static class TableInfo {
        private String tableName;
        private String engine;
        private Long rowCount;
        private Long dataSize;
        private List<ColumnDef> columns;
        private PartitionInfo partitionInfo;
        private DistributionInfo distributionInfo;
    }

    @Data
    public static class ColumnDef {
        private String name;
        private String type;
        private String comment;
        private boolean nullable;
        private boolean isKey;
    }

    @Data
    public static class PartitionInfo {
        private String type;
        private String partitionColumn;
        private List<PartitionRange> partitions;
    }

    @Data
    public static class PartitionRange {
        private String name;
        private String start;
        private String end;
    }

    @Data
    public static class DistributionInfo {
        private String type;
        private List<String> bucketColumns;
        private int buckets;
    }

    @Data
    public static class CreateTableRequest {
        @jakarta.validation.constraints.NotBlank(message = "表名不能为空")
        private String tableName;
        @jakarta.validation.constraints.NotNull(message = "列定义不能为空")
        @jakarta.validation.constraints.Size(min = 1, message = "至少需要一个列")
        private List<ColumnDef> columns;
        private String partitionType;
        private String partitionColumn;
        private String distributionType;
        private List<String> distributionColumns;
        private int buckets;
        private String replicationNum;
        private String comment;
    }

    @Data
    public static class QueryStats {
        private int activeQueries;
        private long totalQueries;
        private double avgQueryTimeMs;
        private long totalScanRows;
        private long totalScanBytes;
    }

    @Data
    public static class StreamLoadRequest {
        @jakarta.validation.constraints.NotBlank(message = "表名不能为空")
        private String tableName;
        @jakarta.validation.constraints.NotBlank(message = "CSV数据不能为空")
        private String csvData;
    }
}
