CREATE DATABASE IF NOT EXISTS metric_platform DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE metric_platform;

CREATE TABLE IF NOT EXISTS sys_user (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    password VARCHAR(128) NOT NULL,
    name VARCHAR(64) NOT NULL,
    email VARCHAR(128),
    phone VARCHAR(32),
    department VARCHAR(64),
    avatar VARCHAR(256),
    settings TEXT COMMENT '用户设置JSON',
    status INT DEFAULT 1 COMMENT '1-启用 0-禁用',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sys_role (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    role_code VARCHAR(64) NOT NULL UNIQUE,
    role_name VARCHAR(64) NOT NULL,
    description VARCHAR(256),
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sys_user_role (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    UNIQUE KEY uk_user_role (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS sys_permission (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    permission_code VARCHAR(64) NOT NULL UNIQUE,
    permission_name VARCHAR(64) NOT NULL,
    module VARCHAR(64) NOT NULL,
    description VARCHAR(256),
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sys_role_permission (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    role_id BIGINT NOT NULL,
    permission_id BIGINT NOT NULL,
    UNIQUE KEY uk_role_permission (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS metric_definition (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_code VARCHAR(128) NOT NULL UNIQUE,
    metric_name VARCHAR(128) NOT NULL,
    alias_name VARCHAR(128),
    metric_type VARCHAR(32) NOT NULL DEFAULT 'atomic' COMMENT 'atomic-原子指标 derived-派生指标',
    business_domain VARCHAR(64) NOT NULL,
    time_period VARCHAR(64),
    organization VARCHAR(64),
    device VARCHAR(128),
    equipment VARCHAR(128),
    sql_query TEXT COMMENT '原子指标SQL',
    sql_calculate TEXT COMMENT '派生指标计算公式',
    category VARCHAR(64),
    description TEXT,
    unit VARCHAR(32),
    lifecycle VARCHAR(32) DEFAULT 'planning' COMMENT 'planning/developing/testing/published/running/deprecated',
    data_reliability VARCHAR(16) DEFAULT 'medium' COMMENT 'high/medium/low',
    business_owner VARCHAR(64),
    technical_owner VARCHAR(64),
    data_steward VARCHAR(64),
    current_version VARCHAR(32) DEFAULT '1.0.0',
    view_count INT DEFAULT 0,
    subscribe_count INT DEFAULT 0,
    status INT DEFAULT 1 COMMENT '1-启用 0-禁用',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_dimension (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    dimension_code VARCHAR(128) NOT NULL UNIQUE,
    dimension_name VARCHAR(128) NOT NULL,
    description VARCHAR(512),
    parent_id BIGINT DEFAULT 0 COMMENT '父维度ID, 0为顶级',
    sort_order INT DEFAULT 0,
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_tag (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tag_code VARCHAR(128) NOT NULL UNIQUE,
    tag_name VARCHAR(128) NOT NULL,
    alias_name VARCHAR(128),
    description VARCHAR(512),
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_dimension_relation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_id BIGINT NOT NULL,
    dimension_id BIGINT NOT NULL,
    UNIQUE KEY uk_metric_dimension (metric_id, dimension_id)
);

CREATE TABLE IF NOT EXISTS metric_tag_relation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_id BIGINT NOT NULL,
    tag_id BIGINT NOT NULL,
    UNIQUE KEY uk_metric_tag (metric_id, tag_id)
);

CREATE TABLE IF NOT EXISTS metric_derived_relation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    derived_metric_id BIGINT NOT NULL COMMENT '派生指标ID',
    atomic_metric_id BIGINT NOT NULL COMMENT '原子指标ID',
    UNIQUE KEY uk_derived_atomic (derived_metric_id, atomic_metric_id)
);

CREATE TABLE IF NOT EXISTS approval_request (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(256) NOT NULL,
    type VARCHAR(32) NOT NULL COMMENT 'create-新建 publish-发布 update-修改 delete-删除',
    status VARCHAR(32) DEFAULT 'pending' COMMENT 'pending-待审批 approved-已通过 rejected-已拒绝 cancelled-已撤回',
    metric_id BIGINT COMMENT '关联指标ID',
    metric_code VARCHAR(128),
    metric_name VARCHAR(128),
    content TEXT COMMENT '申请内容JSON',
    reason TEXT COMMENT '申请理由',
    applicant_id BIGINT NOT NULL,
    applicant_name VARCHAR(64),
    approver_id BIGINT COMMENT '审批人ID',
    approver_name VARCHAR(64),
    approve_comment TEXT COMMENT '审批意见',
    approved_at DATETIME,
    approval_config TEXT COMMENT '审批层级配置JSON',
    current_level INT DEFAULT 1 COMMENT '当前审批层级',
    total_levels INT DEFAULT 1 COMMENT '总审批层级数',
    level_comments TEXT COMMENT '层级审批备注JSON',
    escalation_history TEXT COMMENT '升级记录JSON',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_applicant_id (applicant_id),
    INDEX idx_status (status),
    INDEX idx_type (type)
);

CREATE TABLE IF NOT EXISTS data_source (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    source_name VARCHAR(128) NOT NULL,
    source_type VARCHAR(32) NOT NULL COMMENT 'mysql/postgresql/clickhouse/doris/hive/api',
    host VARCHAR(256) NOT NULL,
    port INT,
    database_name VARCHAR(128),
    username VARCHAR(128),
    password VARCHAR(256),
    extra_config TEXT COMMENT '额外配置JSON',
    status VARCHAR(16) DEFAULT 'disconnected' COMMENT 'connected/disconnected/error',
    description VARCHAR(512),
    last_test_time DATETIME,
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_source_type (source_type),
    UNIQUE KEY uk_source_name (source_name)
);

CREATE TABLE IF NOT EXISTS quality_rule (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_name VARCHAR(128) NOT NULL,
    metric_id BIGINT,
    metric_name VARCHAR(128),
    rule_type VARCHAR(32) NOT NULL COMMENT '完整性/唯一性/范围/时效性/一致性/自定义',
    frequency VARCHAR(32) DEFAULT '每天' COMMENT '每小时/每天/每周/每月',
    status VARCHAR(16) DEFAULT 'active' COMMENT 'active/inactive',
    config TEXT COMMENT '规则配置JSON',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_metric_id (metric_id),
    UNIQUE KEY uk_rule_name (rule_name)
);

CREATE TABLE IF NOT EXISTS quality_detection (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_id BIGINT,
    metric_name VARCHAR(128),
    rule_name VARCHAR(128),
    result VARCHAR(16) NOT NULL COMMENT '通过/异常/警告',
    detail TEXT,
    detect_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_rule_id (rule_id),
    INDEX idx_detect_time (detect_time)
);

CREATE TABLE IF NOT EXISTS alert_rule (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_name VARCHAR(128) NOT NULL,
    metric_id BIGINT,
    metric_name VARCHAR(128),
    condition_type VARCHAR(16) NOT NULL COMMENT 'absolute/mom/yoy',
    operator VARCHAR(8) NOT NULL COMMENT '>/</>=/<=/==',
    threshold DECIMAL(20,4) NOT NULL,
    level VARCHAR(16) NOT NULL COMMENT 'critical/warning/info',
    notify_method VARCHAR(128) COMMENT 'email,dingtalk,wecom',
    notify_users VARCHAR(256),
    status VARCHAR(16) DEFAULT 'active' COMMENT 'active/inactive',
    config TEXT COMMENT '告警配置JSON(含升级策略等)',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_metric_id (metric_id),
    UNIQUE KEY uk_rule_name (rule_name)
);

CREATE TABLE IF NOT EXISTS alert_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_id BIGINT,
    rule_name VARCHAR(128),
    metric_name VARCHAR(128),
    alert_value DECIMAL(20,4),
    threshold DECIMAL(20,4),
    level VARCHAR(16),
    status VARCHAR(32) DEFAULT 'unhandled' COMMENT 'unhandled/confirmed/fixing/rechecking/closed/ignored',
    handler VARCHAR(64),
    handle_note TEXT,
    escalated_at DATETIME COMMENT '告警升级时间',
    alert_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    handle_time DATETIME,
    INDEX idx_rule_id (rule_id),
    INDEX idx_alert_time (alert_time),
    INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS metric_standard (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    standard_type VARCHAR(32) NOT NULL COMMENT 'naming/calculation/caliber/quality',
    name VARCHAR(128) NOT NULL,
    pattern VARCHAR(256),
    formula TEXT,
    caliber_desc TEXT,
    unit VARCHAR(32),
    example VARCHAR(256),
    description TEXT,
    status VARCHAR(16) DEFAULT 'active' COMMENT 'active/inactive',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_type_name (standard_type, name)
);

CREATE TABLE IF NOT EXISTS metric_report (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    type VARCHAR(16) NOT NULL COMMENT 'daily/weekly/monthly',
    metric_ids TEXT COMMENT '指标ID列表,逗号分隔',
    frequency VARCHAR(16) COMMENT 'daily/weekly/monthly',
    push_methods VARCHAR(64) COMMENT 'email/dingtalk',
    status VARCHAR(16) DEFAULT 'pending' COMMENT 'pending/generating/generated',
    generated_at DATETIME,
    content TEXT COMMENT '报告内容JSON',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_name (name)
);

CREATE TABLE IF NOT EXISTS data_permission_policy (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    policy_type VARCHAR(16) NOT NULL COMMENT 'row/column',
    name VARCHAR(128) NOT NULL,
    role_id BIGINT,
    role_name VARCHAR(64),
    metric_id BIGINT,
    metric_name VARCHAR(128),
    filter_field VARCHAR(64),
    filter_operator VARCHAR(16),
    filter_value VARCHAR(256),
    field_name VARCHAR(64),
    mask_rule VARCHAR(16) COMMENT 'cover/hash/replace',
    replace_value VARCHAR(128),
    status VARCHAR(16) DEFAULT 'active' COMMENT 'active/inactive',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_name (name)
);

CREATE TABLE IF NOT EXISTS audit_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    operator VARCHAR(64) NOT NULL,
    operation_type VARCHAR(32) NOT NULL COMMENT 'create/update/delete/approve/deploy',
    target_object VARCHAR(256),
    detail TEXT,
    ip_address VARCHAR(64),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_operator (operator),
    INDEX idx_operation_type (operation_type),
    INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS ai_model (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    model_type VARCHAR(32) NOT NULL COMMENT 'classification/regression/clustering/nlp/recommendation',
    version VARCHAR(32) DEFAULT '1.0.0',
    status VARCHAR(16) DEFAULT 'developing' COMMENT 'developing/testing/online/offline',
    accuracy DECIMAL(8,4),
    related_metrics TEXT COMMENT '关联指标ID列表,逗号分隔',
    description TEXT,
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS training_task (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_name VARCHAR(128) NOT NULL,
    model_id BIGINT,
    model_type VARCHAR(32),
    dataset VARCHAR(256),
    status VARCHAR(16) DEFAULT 'pending' COMMENT 'pending/running/completed/failed/paused',
    progress INT DEFAULT 0,
    epochs INT DEFAULT 100,
    current_epoch INT DEFAULT 0,
    accuracy DECIMAL(8,4),
    loss DECIMAL(12,6),
    start_time DATETIME,
    end_time DATETIME,
    creator VARCHAR(64),
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_model_id (model_id),
    INDEX idx_status (status),
    UNIQUE KEY uk_task_name (task_name)
);

CREATE TABLE IF NOT EXISTS schedule_task (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_name VARCHAR(128) NOT NULL,
    task_type VARCHAR(32) NOT NULL COMMENT 'data_sync/quality_check/report_generate/data_pipeline/custom',
    cron_expression VARCHAR(64),
    metric_id BIGINT,
    data_source_id BIGINT COMMENT '数据源ID(管道用)',
    ds_process_code BIGINT COMMENT 'DolphinScheduler流程定义编码',
    ds_schedule_id BIGINT COMMENT 'DolphinScheduler调度ID',
    config TEXT COMMENT '任务配置JSON',
    status VARCHAR(16) DEFAULT 'stopped' COMMENT 'running/stopped/failed',
    last_run_time DATETIME,
    next_run_time DATETIME,
    creator VARCHAR(64),
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_task_type (task_type),
    INDEX idx_status (status),
    INDEX idx_data_source_id (data_source_id),
    UNIQUE KEY uk_task_name (task_name)
);

CREATE TABLE IF NOT EXISTS schedule_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_id BIGINT NOT NULL,
    status VARCHAR(16) NOT NULL COMMENT 'success/failed/running',
    start_time DATETIME,
    end_time DATETIME,
    duration_ms BIGINT,
    log_content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_task_id (task_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS notification (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(256) NOT NULL,
    content TEXT,
    type VARCHAR(32) NOT NULL COMMENT 'system/alert/approval/metric',
    level VARCHAR(16) DEFAULT 'info' COMMENT 'info/warning/critical',
    sender VARCHAR(64) DEFAULT 'system',
    is_read INT DEFAULT 0 COMMENT '0-未读 1-已读',
    recipient_id BIGINT COMMENT '接收人ID, NULL表示全体',
    link VARCHAR(256) COMMENT '关联链接',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_recipient_id (recipient_id),
    INDEX idx_is_read (is_read)
);

CREATE TABLE IF NOT EXISTS push_rule (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_name VARCHAR(128) NOT NULL,
    rule_type VARCHAR(32) NOT NULL COMMENT 'ask/analysis/metric',
    field VARCHAR(64),
    operator VARCHAR(16) COMMENT 'gt/lt/eq/gte/lte/neq',
    threshold_value VARCHAR(64),
    target_query VARCHAR(256),
    push_channels VARCHAR(128) COMMENT 'email/dingtalk/wecom,逗号分隔',
    push_users VARCHAR(256),
    status VARCHAR(16) DEFAULT 'enabled' COMMENT 'enabled/disabled',
    last_executed_at DATETIME,
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_rule_name (rule_name)
);

CREATE TABLE IF NOT EXISTS push_channel (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    channel_code VARCHAR(32) NOT NULL UNIQUE COMMENT 'email/dingtalk/wecom',
    channel_name VARCHAR(64) NOT NULL,
    enabled INT DEFAULT 1 COMMENT '0-禁用 1-启用',
    config TEXT COMMENT '渠道配置JSON',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS system_config (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    config_key VARCHAR(128) NOT NULL UNIQUE,
    config_value TEXT,
    config_type VARCHAR(32) NOT NULL DEFAULT 'string' COMMENT 'string/number/boolean/json',
    category VARCHAR(32) NOT NULL COMMENT 'basic/database/server/notification/security/ai',
    description VARCHAR(256),
    encrypted INT DEFAULT 0 COMMENT '0-否 1-是(敏感信息加密存储)',
    sort_order INT DEFAULT 0,
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_data (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_code VARCHAR(128) NOT NULL COMMENT '指标编码',
    metric_name VARCHAR(128) NOT NULL COMMENT '指标名称',
    business_domain VARCHAR(64) NOT NULL COMMENT '业务域',
    data_date DATE NOT NULL COMMENT '数据日期',
    organization VARCHAR(64) COMMENT '组织维度',
    region VARCHAR(64) COMMENT '区域维度',
    product_type VARCHAR(64) COMMENT '产品类型维度',
    metric_value DECIMAL(20,4) NOT NULL COMMENT '指标值',
    unit VARCHAR(32) COMMENT '单位',
    data_source VARCHAR(64) COMMENT '数据来源',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_metric_code (metric_code),
    INDEX idx_data_date (data_date),
    INDEX idx_business_domain (business_domain),
    INDEX idx_org_date (organization, data_date)
);

CREATE TABLE IF NOT EXISTS metric_value_daily (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_code VARCHAR(128) NOT NULL COMMENT '指标编码',
    metric_name VARCHAR(128) NOT NULL COMMENT '指标名称',
    business_domain VARCHAR(64) NOT NULL COMMENT '业务域',
    stat_date DATE NOT NULL COMMENT '统计日期',
    dimension_type VARCHAR(32) DEFAULT 'total' COMMENT '维度类型: total/organization/region/product_type',
    dimension_value VARCHAR(64) COMMENT '维度值',
    metric_value DECIMAL(20,4) NOT NULL COMMENT '指标值',
    mom_change DECIMAL(10,4) COMMENT '环比变化率',
    yoy_change DECIMAL(10,4) COMMENT '同比变化率',
    unit VARCHAR(32) COMMENT '单位',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_metric_date_dim (metric_code, stat_date, dimension_type, dimension_value),
    INDEX idx_metric_code (metric_code),
    INDEX idx_stat_date (stat_date),
    INDEX idx_business_domain (business_domain)
);

CREATE TABLE IF NOT EXISTS semantic_sync_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sync_type VARCHAR(32) NOT NULL COMMENT 'metric/dimension/tag/datasource/agent',
    operation VARCHAR(16) NOT NULL COMMENT 'create/update/delete/sync_all',
    local_id BIGINT COMMENT '本地实体ID',
    supersonic_id BIGINT COMMENT 'SuperSonic实体ID',
    status VARCHAR(16) NOT NULL COMMENT 'success/failed/pending',
    request_body TEXT COMMENT '请求体',
    response_body TEXT COMMENT '响应体',
    error_msg TEXT COMMENT '错误信息',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sync_type (sync_type),
    INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS user_mapping (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    local_user_id BIGINT NOT NULL COMMENT '指标中台用户ID',
    local_username VARCHAR(64) NOT NULL COMMENT '指标中台用户名',
    supersonic_user_id BIGINT COMMENT 'SuperSonic用户ID',
    supersonic_username VARCHAR(64) COMMENT 'SuperSonic用户名',
    sync_status VARCHAR(16) DEFAULT 'pending' COMMENT 'pending/synced/failed',
    last_sync_error TEXT COMMENT '最近同步错误信息',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_local_user (local_user_id),
    INDEX idx_sync_status (sync_status)
);

CREATE TABLE IF NOT EXISTS diagnosis_record (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_code VARCHAR(128) NOT NULL,
    metric_name VARCHAR(128),
    anomaly_date DATE NOT NULL,
    anomaly_type VARCHAR(32),
    change_rate DECIMAL(10,4),
    significance DECIMAL(5,2),
    top_dimension VARCHAR(256),
    top_combo VARCHAR(256),
    matched_pattern VARCHAR(64),
    feedback VARCHAR(16) COMMENT 'helpful/unhelpful',
    feedback_comment TEXT,
    feedback_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_metric_date (metric_code, anomaly_date),
    INDEX idx_pattern (matched_pattern),
    INDEX idx_feedback (feedback)
);

CREATE TABLE IF NOT EXISTS metric_apply (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_id BIGINT NOT NULL COMMENT '指标ID',
    applicant_id BIGINT NOT NULL COMMENT '申请人ID',
    applicant_name VARCHAR(64) COMMENT '申请人姓名',
    apply_reason TEXT COMMENT '申请原因',
    status VARCHAR(32) DEFAULT 'pending' COMMENT 'pending-待审批 approved-已通过 rejected-已拒绝',
    approval_id BIGINT COMMENT '关联审批记录ID',
    approver_comment TEXT COMMENT '审批意见',
    reject_reason TEXT COMMENT '拒绝原因',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_applicant_id (applicant_id),
    INDEX idx_metric_id (metric_id),
    INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS metric_organization (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    org_code VARCHAR(64) NOT NULL COMMENT '组织编码',
    org_name VARCHAR(128) NOT NULL COMMENT '组织名称',
    parent_id BIGINT DEFAULT 0 COMMENT '父组织ID, 0为顶级',
    org_level INT DEFAULT 1 COMMENT '组织层级',
    sort_order INT DEFAULT 0 COMMENT '排序顺序',
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_org_code (org_code),
    INDEX idx_parent_id (parent_id)
);

CREATE TABLE IF NOT EXISTS my_dashboard (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(128) NOT NULL COMMENT '看板名称',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    layout TEXT COMMENT '布局JSON: [{cardId,x,y,w,h}]',
    cards TEXT COMMENT '卡片JSON: [{metricCode,chartType,title}]',
    filters TEXT COMMENT '筛选条件JSON',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id)
);

CREATE TABLE IF NOT EXISTS model_registry (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    model_name VARCHAR(128) NOT NULL COMMENT '模型名称',
    model_type VARCHAR(32) COMMENT '模型类型: classification/regression/clustering/nlp/recommendation',
    version VARCHAR(32) COMMENT '版本号',
    status VARCHAR(16) DEFAULT 'developing' COMMENT '状态: developing/testing/online/offline',
    accuracy DECIMAL(5,2) COMMENT '准确率',
    description TEXT COMMENT '描述',
    metric_bindings TEXT COMMENT '指标绑定JSON: [{metricId,bindingType,createdAt}]',
    creator VARCHAR(64),
    deleted INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_model_name_version (model_name, version),
    INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS metric_version (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_id BIGINT NOT NULL COMMENT '指标ID',
    metric_code VARCHAR(128) COMMENT '指标编码',
    metric_name VARCHAR(128) COMMENT '指标名称',
    version_number VARCHAR(32) NOT NULL COMMENT '版本号',
    version_desc VARCHAR(256) COMMENT '版本说明',
    change_description VARCHAR(256) COMMENT '变更说明',
    snapshot_data TEXT NOT NULL COMMENT '完整快照JSON',
    created_by BIGINT COMMENT '创建人ID',
    created_by_name VARCHAR(64) COMMENT '创建人姓名',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_metric_id (metric_id),
    INDEX idx_version (version_number),
    UNIQUE KEY uk_metric_version (metric_id, version_number)
);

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
