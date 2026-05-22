#!/bin/bash
echo "Waiting for Doris FE to be ready..."
until mysql -h 127.0.0.1 -P 9030 -u root -e "SHOW DATABASES;" &>/dev/null; do
  echo "Doris FE not ready, waiting..."
  sleep 5
done

echo "Doris FE is ready, creating database and tables..."

mysql -h 127.0.0.1 -P 9030 -u root <<EOF
CREATE DATABASE IF NOT EXISTS metric_platform;
USE metric_platform;

CREATE TABLE IF NOT EXISTS metric_data (
    metric_code VARCHAR(64) NOT NULL COMMENT '指标编码',
    metric_name VARCHAR(128) COMMENT '指标名称',
    data_date DATE NOT NULL COMMENT '数据日期',
    region VARCHAR(32) COMMENT '区域',
    product_type VARCHAR(32) COMMENT '产品类型',
    metric_value DECIMAL(18,4) COMMENT '指标值',
    dimension_type VARCHAR(32) DEFAULT 'total' COMMENT '维度类型',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=OLAP
DUPLICATE KEY(metric_code, data_date)
PARTITION BY RANGE(data_date) ()
DISTRIBUTED BY HASH(metric_code) BUCKETS 8
PROPERTIES ("replication_num" = "1");

CREATE TABLE IF NOT EXISTS metric_value_daily (
    metric_code VARCHAR(64) NOT NULL,
    stat_date DATE NOT NULL,
    dimension_type VARCHAR(32) DEFAULT 'total',
    dimension_value VARCHAR(64) DEFAULT '',
    metric_value DECIMAL(18,4),
    prev_value DECIMAL(18,4),
    change_rate DECIMAL(10,4),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=OLAP
DUPLICATE KEY(metric_code, stat_date)
PARTITION BY RANGE(stat_date) ()
DISTRIBUTED BY HASH(metric_code) BUCKETS 4
PROPERTIES ("replication_num" = "1");

ALTER TABLE metric_data SET ("dynamic_partition.enable" = "true", "dynamic_partition.time_unit" = "DAY", "dynamic_partition.start" = "-30", "dynamic_partition.end" = "3", "dynamic_partition.prefix" = "p", "dynamic_partition.buckets" = "8");
ALTER TABLE metric_value_daily SET ("dynamic_partition.enable" = "true", "dynamic_partition.time_unit" = "DAY", "dynamic_partition.start" = "-30", "dynamic_partition.end" = "3", "dynamic_partition.prefix" = "p", "dynamic_partition.buckets" = "4");

CREATE DATABASE IF NOT EXISTS dolphinscheduler;
EOF

echo "Doris initialization completed!"
