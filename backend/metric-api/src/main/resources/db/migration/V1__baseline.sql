-- ============================================================
-- V1 Baseline: 增量变更汇总
-- 包含本次开发会话中的所有 ALTER TABLE 和 CREATE TABLE
-- ============================================================

-- 1. sys_user: 添加用户设置列
ALTER TABLE sys_user ADD COLUMN settings TEXT COMMENT '用户设置JSON' AFTER avatar;

-- 2. approval_request: 添加多级审批相关列
ALTER TABLE approval_request ADD COLUMN approval_config TEXT COMMENT '审批层级配置JSON' AFTER approve_comment;
ALTER TABLE approval_request ADD COLUMN current_level INT DEFAULT 1 COMMENT '当前审批层级' AFTER approval_config;
ALTER TABLE approval_request ADD COLUMN total_levels INT DEFAULT 1 COMMENT '总审批层级数' AFTER current_level;
ALTER TABLE approval_request ADD COLUMN level_comments TEXT COMMENT '层级审批备注JSON' AFTER total_levels;
ALTER TABLE approval_request ADD COLUMN escalation_history TEXT COMMENT '升级记录JSON' AFTER level_comments;

-- 3. dws_metric_daily: 新建DWS日聚合表
CREATE TABLE IF NOT EXISTS dws_metric_daily (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_code VARCHAR(128) NOT NULL COMMENT '指标编码',
    metric_name VARCHAR(128) NOT NULL COMMENT '指标名称',
    business_domain VARCHAR(64) NOT NULL COMMENT '业务域',
    stat_date DATE NOT NULL COMMENT '统计日期',
    dimension_type VARCHAR(32) DEFAULT 'total' COMMENT '维度类型',
    dimension_value VARCHAR(64) COMMENT '维度值',
    metric_value DECIMAL(20,4) NOT NULL COMMENT '指标值',
    mom_change DECIMAL(10,4) COMMENT '环比变化率',
    yoy_change DECIMAL(10,4) COMMENT '同比变化率',
    unit VARCHAR(32) COMMENT '单位',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_metric_date_dim (metric_code, stat_date, dimension_type, dimension_value),
    INDEX idx_metric_code (metric_code),
    INDEX idx_stat_date (stat_date)
);

-- 4. metric_rating: 新建指标评分表
CREATE TABLE IF NOT EXISTS metric_rating (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_id BIGINT NOT NULL COMMENT '指标ID',
    user_id BIGINT NOT NULL COMMENT '评分用户ID',
    username VARCHAR(64) COMMENT '评分用户名',
    score INT NOT NULL COMMENT '评分(1-5)',
    comment TEXT COMMENT '评价内容',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_metric_user (metric_id, user_id),
    INDEX idx_metric_id (metric_id),
    INDEX idx_user_id (user_id)
);

-- 5. model_registry: 添加准确率和描述列
ALTER TABLE model_registry ADD COLUMN accuracy DECIMAL(5,2) COMMENT '准确率' AFTER status;
ALTER TABLE model_registry ADD COLUMN description TEXT COMMENT '描述' AFTER accuracy;
