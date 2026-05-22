CREATE TABLE IF NOT EXISTS metric_value_daily (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_name VARCHAR(255),
    metric_code VARCHAR(255),
    metric_value DOUBLE,
    stat_date DATE
);
