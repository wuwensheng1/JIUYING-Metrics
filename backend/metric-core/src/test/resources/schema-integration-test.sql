CREATE TABLE IF NOT EXISTS metric_definition (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_code VARCHAR(128) NOT NULL,
    metric_name VARCHAR(128) NOT NULL,
    alias_name VARCHAR(200),
    metric_type VARCHAR(20),
    business_domain VARCHAR(50),
    time_period VARCHAR(20),
    organization VARCHAR(50),
    device VARCHAR(50),
    equipment VARCHAR(50),
    sql_query CLOB,
    sql_calculate CLOB,
    category VARCHAR(50),
    description CLOB,
    unit VARCHAR(20),
    lifecycle VARCHAR(20),
    data_reliability VARCHAR(20),
    business_owner VARCHAR(100),
    technical_owner VARCHAR(100),
    data_steward VARCHAR(100),
    current_version VARCHAR(20),
    view_count INT DEFAULT 0,
    subscribe_count INT DEFAULT 0,
    status INT DEFAULT 1,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_tag (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tag_code VARCHAR(100),
    tag_name VARCHAR(100) NOT NULL,
    alias_name VARCHAR(200),
    description CLOB,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_tag_relation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_id BIGINT NOT NULL,
    tag_id BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS metric_dimension (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    dimension_code VARCHAR(100),
    dimension_name VARCHAR(100) NOT NULL,
    description CLOB,
    parent_id BIGINT,
    sort_order INT DEFAULT 0,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_dimension_relation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_id BIGINT NOT NULL,
    dimension_id BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS metric_derived_relation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    derived_metric_id BIGINT NOT NULL,
    atomic_metric_id BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS metric_rating (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    username VARCHAR(100),
    score INT NOT NULL,
    comment CLOB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_apply (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_id BIGINT,
    applicant_id BIGINT,
    applicant_name VARCHAR(100),
    apply_reason CLOB,
    status VARCHAR(20),
    approval_id BIGINT,
    approver_comment CLOB,
    reject_reason CLOB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_organization (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    org_code VARCHAR(50),
    org_name VARCHAR(200) NOT NULL,
    parent_id BIGINT,
    org_level INT,
    sort_order INT DEFAULT 0,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_version (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_id BIGINT,
    metric_code VARCHAR(128),
    metric_name VARCHAR(128),
    version_number VARCHAR(20),
    version_desc CLOB,
    change_description CLOB,
    snapshot_data CLOB,
    created_by BIGINT,
    created_by_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_report (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200),
    type VARCHAR(50),
    metric_ids CLOB,
    frequency VARCHAR(20),
    push_methods VARCHAR(200),
    status VARCHAR(20),
    generated_at TIMESTAMP,
    content CLOB,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_standard (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    standard_type VARCHAR(50),
    name VARCHAR(200),
    pattern CLOB,
    formula CLOB,
    caliber_desc CLOB,
    unit VARCHAR(20),
    example CLOB,
    description CLOB,
    status VARCHAR(20),
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS alert_rule (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_name VARCHAR(200) NOT NULL,
    metric_id BIGINT,
    metric_name VARCHAR(200),
    condition_type VARCHAR(50),
    operator VARCHAR(10),
    threshold DECIMAL(20,4),
    level VARCHAR(20),
    notify_method VARCHAR(200),
    notify_users CLOB,
    status VARCHAR(20),
    config CLOB,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS alert_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_id BIGINT,
    rule_name VARCHAR(200),
    metric_name VARCHAR(200),
    alert_value DECIMAL(20,4),
    threshold DECIMAL(20,4),
    level VARCHAR(20),
    status VARCHAR(20) NOT NULL,
    handler VARCHAR(100),
    handle_note CLOB,
    alert_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    handle_time TIMESTAMP,
    escalated_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metric_value_daily (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_name VARCHAR(255),
    metric_code VARCHAR(255),
    metric_value DOUBLE,
    stat_date DATE
);

CREATE TABLE IF NOT EXISTS system_config (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    config_key VARCHAR(100),
    config_value CLOB,
    config_type VARCHAR(50),
    category VARCHAR(50),
    description CLOB,
    encrypted INT DEFAULT 0,
    sort_order INT DEFAULT 0,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sys_user (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    password VARCHAR(200),
    name VARCHAR(100),
    email VARCHAR(100),
    phone VARCHAR(20),
    department VARCHAR(100),
    avatar VARCHAR(500),
    settings CLOB,
    status INT DEFAULT 1,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sys_role (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    role_code VARCHAR(50) NOT NULL,
    role_name VARCHAR(100) NOT NULL,
    description CLOB,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sys_permission (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    permission_code VARCHAR(100),
    permission_name VARCHAR(100),
    module VARCHAR(50),
    description CLOB,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sys_role_permission (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    role_id BIGINT,
    permission_id BIGINT
);

CREATE TABLE IF NOT EXISTS sys_user_role (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT,
    role_id BIGINT
);

CREATE TABLE IF NOT EXISTS audit_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    operator VARCHAR(100),
    operation_type VARCHAR(50),
    target_object VARCHAR(200),
    detail CLOB,
    ip_address VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS approval_request (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200),
    type VARCHAR(50),
    status VARCHAR(20),
    metric_id BIGINT,
    metric_code VARCHAR(128),
    metric_name VARCHAR(128),
    content CLOB,
    reason CLOB,
    applicant_id BIGINT,
    applicant_name VARCHAR(100),
    approver_id BIGINT,
    approver_name VARCHAR(100),
    approve_comment CLOB,
    approved_at TIMESTAMP,
    approval_config CLOB,
    current_level INT,
    total_levels INT,
    level_comments CLOB,
    escalation_history CLOB,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS data_source (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200),
    type VARCHAR(50),
    host VARCHAR(200),
    port INT,
    database_name VARCHAR(200),
    username VARCHAR(100),
    password VARCHAR(200),
    config CLOB,
    status INT DEFAULT 1,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS data_permission_policy (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    policy_type VARCHAR(50),
    name VARCHAR(200),
    role_id BIGINT,
    role_name VARCHAR(100),
    metric_id BIGINT,
    metric_name VARCHAR(200),
    filter_field VARCHAR(100),
    filter_operator VARCHAR(20),
    filter_value CLOB,
    field_name VARCHAR(100),
    mask_rule VARCHAR(100),
    replace_value VARCHAR(200),
    status VARCHAR(20),
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quality_rule (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_name VARCHAR(200),
    metric_id BIGINT,
    metric_name VARCHAR(200),
    rule_type VARCHAR(50),
    frequency VARCHAR(20),
    status VARCHAR(20),
    config CLOB,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quality_detection (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_id BIGINT,
    metric_name VARCHAR(200),
    rule_name VARCHAR(200),
    result VARCHAR(20),
    detail CLOB,
    detect_time TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notification (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200),
    content CLOB,
    type VARCHAR(50),
    level VARCHAR(20),
    sender VARCHAR(100),
    is_read INT DEFAULT 0,
    recipient_id BIGINT,
    link VARCHAR(500),
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS push_channel (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    channel_code VARCHAR(50),
    channel_name VARCHAR(100),
    enabled INT DEFAULT 1,
    config CLOB,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS push_rule (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_name VARCHAR(200),
    rule_type VARCHAR(50),
    field VARCHAR(100),
    operator VARCHAR(20),
    threshold_value VARCHAR(100),
    target_query CLOB,
    push_channels CLOB,
    push_users CLOB,
    status VARCHAR(20),
    last_executed_at TIMESTAMP,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_model (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200),
    model_type VARCHAR(50),
    version VARCHAR(50),
    status VARCHAR(20),
    accuracy DECIMAL(10,4),
    related_metrics CLOB,
    description CLOB,
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS model_registry (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    model_name VARCHAR(200),
    model_type VARCHAR(50),
    version VARCHAR(50),
    status VARCHAR(20),
    accuracy DECIMAL(10,4),
    description CLOB,
    metric_bindings CLOB,
    creator VARCHAR(100),
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS training_task (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_name VARCHAR(200),
    model_id BIGINT,
    model_type VARCHAR(50),
    dataset CLOB,
    status VARCHAR(20),
    progress INT,
    epochs INT,
    current_epoch INT,
    accuracy DECIMAL(10,4),
    loss DECIMAL(10,4),
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    creator VARCHAR(100),
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS schedule_task (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_name VARCHAR(200),
    task_type VARCHAR(50),
    cron_expression VARCHAR(100),
    metric_id BIGINT,
    data_source_id BIGINT,
    ds_process_code BIGINT,
    ds_schedule_id BIGINT,
    config CLOB,
    status VARCHAR(20),
    last_run_time TIMESTAMP,
    next_run_time TIMESTAMP,
    creator VARCHAR(100),
    deleted INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS my_dashboard (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200),
    user_id BIGINT,
    layout CLOB,
    cards CLOB,
    filters CLOB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_mapping (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT,
    external_id VARCHAR(200),
    external_type VARCHAR(50),
    external_name VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS semantic_sync_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sync_type VARCHAR(50),
    status VARCHAR(20),
    detail CLOB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
