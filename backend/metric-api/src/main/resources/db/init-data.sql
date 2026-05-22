USE metric_platform;

INSERT INTO sys_user (id, username, password, name, email, department, status) VALUES
(1, 'admin', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVKIUi', '超级管理员', 'admin@example.com', '技术部', 1),
(2, 'zhangsan', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVKIUi', '张三', 'zhangsan@example.com', '销售部', 1),
(3, 'lisi', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVKIUi', '李四', 'lisi@example.com', '业务分析部', 1);

INSERT INTO sys_role (id, role_code, role_name, description) VALUES
(1, 'admin', '超级管理员', '拥有系统所有权限'),
(2, 'metric_admin', '指标管理员', '指标定义、标准制定、质量规则、审批管理'),
(3, 'data_engineer', '数据工程师', '数据源配置、调度任务、指标计算开发'),
(4, 'analyst', '业务分析师', '智能问数、根因分析、指标市场消费'),
(5, 'user', '业务用户', '查看报表、接收告警、指标申请');

INSERT INTO sys_user_role (user_id, role_id) VALUES
(1, 1),
(2, 2),
(3, 4);

INSERT INTO sys_permission (id, permission_code, permission_name, module, description) VALUES
(1, 'user:read', '查看用户', '用户管理', '查看用户列表和详情'),
(2, 'user:write', '编辑用户', '用户管理', '创建、编辑用户信息'),
(3, 'user:delete', '删除用户', '用户管理', '删除用户账号'),
(4, 'role:read', '查看角色', '角色管理', '查看角色列表和权限'),
(5, 'role:write', '编辑角色', '角色管理', '创建、编辑角色'),
(6, 'metric:read', '查看指标', '指标管理', '查看指标信息'),
(7, 'metric:write', '编辑指标', '指标管理', '创建、编辑指标'),
(8, 'metric:delete', '删除指标', '指标管理', '删除指标'),
(9, 'datasource:read', '查看数据源', '数据源', '查看数据源配置'),
(10, 'datasource:write', '编辑数据源', '数据源', '配置数据源连接'),
(11, 'approval:read', '查看审批', '审批管理', '查看审批列表'),
(12, 'approval:write', '审批操作', '审批管理', '审批通过或拒绝'),
(13, 'ai:train', 'AI训练', 'AI平台', '发起模型训练任务'),
(14, 'ai:deploy', 'AI部署', 'AI平台', '部署AI模型'),
(15, 'system:config', '系统配置', '系统管理', '修改系统配置');

INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(1,1),(1,2),(1,3),(1,4),(1,5),(1,6),(1,7),(1,8),(1,9),(1,10),(1,11),(1,12),(1,13),(1,14),(1,15),
(2,6),(2,7),(2,8),(2,11),(2,12),
(3,6),(3,9),(3,10),
(4,6),(4,11);

INSERT INTO metric_dimension (id, dimension_code, dimension_name, description, parent_id, sort_order) VALUES
(1, 'time', '时间维度', '按时间分析指标', 0, 1),
(2, 'region', '地域维度', '按地域分析指标', 0, 2),
(3, 'product', '产品维度', '按产品分析指标', 0, 3),
(4, 'channel', '渠道维度', '按渠道分析指标', 0, 4),
(5, 'org', '组织维度', '按组织分析指标', 0, 5),
(6, 'time_day', '日', '按日统计', 1, 1),
(7, 'time_week', '周', '按周统计', 1, 2),
(8, 'time_month', '月', '按月统计', 1, 3),
(9, 'time_quarter', '季度', '按季度统计', 1, 4),
(10, 'time_year', '年', '按年统计', 1, 5);

INSERT INTO metric_tag (id, tag_code, tag_name, alias_name, description) VALUES
(1, 'core', '核心指标', '北极星指标', '反映业务核心价值的指标'),
(2, 'financial', '财务指标', '财务类', '与财务相关的指标'),
(3, 'operational', '运营指标', '运营类', '与运营相关的指标'),
(4, 'user', '用户指标', '用户类', '与用户行为相关的指标'),
(5, 'quality', '质量指标', '质量类', '与产品质量相关的指标'),
(6, 'efficiency', '效率指标', '效率类', '与效率相关的指标');

INSERT INTO metric_definition (id, metric_code, metric_name, alias_name, metric_type, business_domain, time_period, organization, sql_query, category, description, unit, lifecycle, data_reliability, business_owner, technical_owner, data_steward, view_count, subscribe_count) VALUES
(1, 'GMV_TOTAL', '总交易额', 'GMV', 'atomic', '交易', '日', '全公司', 'SELECT SUM(order_amount) FROM orders WHERE status = ''completed''', '财务', '统计所有已完成订单的交易总额', '元', 'running', 'high', '张三', '李工', '王数据', 256, 45),
(2, 'USER_ACTIVE_DAU', '日活跃用户数', 'DAU', 'atomic', '用户', '日', '全公司', 'SELECT COUNT(DISTINCT user_id) FROM user_activity WHERE activity_date = CURRENT_DATE', '运营', '统计每日活跃的独立用户数', '人', 'running', 'high', '张三', '赵工', '王数据', 312, 67),
(3, 'ORDER_COUNT', '订单量', '订单总数', 'atomic', '交易', '日', '全公司', 'SELECT COUNT(*) FROM orders WHERE created_at >= CURRENT_DATE', '运营', '统计每日新增订单数量', '笔', 'running', 'high', '张三', '李工', '王数据', 198, 34),
(4, 'CONVERSION_RATE', '转化率', 'CVR', 'derived', '交易', '日', '全公司', NULL, '运营', '下单用户数/访问用户数，反映用户转化效果', '%', 'running', 'medium', '张三', '赵工', '王数据', 189, 56),
(5, 'ARPU', '单用户平均收入', 'ARPU', 'derived', '财务', '月', '全公司', NULL, '财务', '总收入/活跃用户数，反映单用户贡献', '元', 'published', 'medium', '张三', '李工', '王数据', 145, 23),
(6, 'RETENTION_D7', '7日留存率', '七留', 'derived', '用户', '周', '全公司', NULL, '运营', '第7天仍活跃的用户占比', '%', 'testing', 'medium', '张三', '赵工', '王数据', 98, 12),
(7, 'REVENUE_GROWTH', '收入增长率', '收入增速', 'derived', '财务', '月', '全公司', NULL, '财务', '(本月收入-上月收入)/上月收入*100%', '%', 'published', 'high', '张三', '李工', '王数据', 167, 38),
(8, 'DEFECT_RATE', '缺陷率', 'BUG率', 'atomic', '质量', '周', '技术部', 'SELECT COUNT(*) FROM defects WHERE week = CURRENT_WEEK / NULL', '质量', '每周新增缺陷数占比', '%', 'developing', 'low', '李四', '孙工', '王数据', 56, 8);

INSERT INTO metric_tag_relation (metric_id, tag_id) VALUES
(1,1),(1,2),(1,3),
(2,1),(2,4),(2,3),
(3,1),(3,3),
(4,1),(4,3),(4,4),
(5,1),(5,2),
(6,4),(6,3),
(7,1),(7,2),
(8,5),(8,6);

INSERT INTO metric_dimension_relation (metric_id, dimension_id) VALUES
(1,1),(1,2),(1,3),(1,4),
(2,1),(2,2),(2,5),
(3,1),(3,3),(3,4),
(4,1),(4,2),(4,3),(4,4),
(5,1),(5,2),(5,5),
(6,1),(6,2),
(7,1),(7,2),(7,5),
(8,1),(8,5);

INSERT INTO metric_derived_relation (derived_metric_id, atomic_metric_id) VALUES
(4,2),(4,3),
(5,1),(5,2),
(6,2),
(7,1);

INSERT IGNORE INTO push_channel (channel_code, channel_name, enabled, config) VALUES
('email', '邮件通知', 1, '{"smtpHost":"smtp.example.com","smtpPort":"587"}'),
('dingtalk', '钉钉通知', 1, '{"webhook":"https://oapi.dingtalk.com/robot/send?access_token="}'),
('wecom', '企业微信通知', 0, '{"webhook":"https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key="}');

INSERT IGNORE INTO notification (title, content, type, level, sender, is_read) VALUES
('系统上线通知', '指标中台系统已正式上线，欢迎使用。', 'system', 'info', 'system', 0),
('指标审批提醒', '您提交的指标「用户活跃度」正在审批中。', 'approval', 'info', 'system', 0),
('告警通知', '指标「日产量」触发异常告警，请及时处理。', 'alert', 'critical', 'system', 0);

INSERT IGNORE INTO system_config (config_key, config_value, config_type, category, description, encrypted, sort_order) VALUES
('site_name', '企业数据中台', 'string', 'basic', '站点名称', 0, 1),
('site_description', '一站式数据分析和指标管理平台', 'string', 'basic', '站点描述', 0, 2),
('company_name', 'XX科技有限公司', 'string', 'basic', '公司名称', 0, 3),
('contact_email', 'support@example.com', 'string', 'basic', '联系邮箱', 0, 4),
('time_zone', 'Asia/Shanghai', 'string', 'basic', '时区', 0, 5),
('language', 'zh-CN', 'string', 'basic', '语言', 0, 6),
('db_host', 'localhost', 'string', 'database', '数据库主机', 0, 1),
('db_port', '3306', 'number', 'database', '数据库端口', 0, 2),
('db_name', 'metric_platform', 'string', 'database', '数据库名', 0, 3),
('db_username', 'root', 'string', 'database', '数据库用户名', 0, 4),
('db_password', '', 'string', 'database', '数据库密码', 1, 5),
('db_max_connections', '100', 'number', 'database', '最大连接数', 0, 6),
('db_connection_timeout', '30000', 'number', 'database', '连接超时(ms)', 0, 7),
('api_base_url', 'https://api.example.com', 'string', 'server', 'API基础地址', 0, 1),
('upload_max_size', '100', 'number', 'server', '文件上传最大大小(MB)', 0, 2),
('cache_type', 'redis', 'string', 'server', '缓存类型', 0, 3),
('log_level', 'info', 'string', 'server', '日志级别', 0, 4),
('session_timeout', '1800', 'number', 'server', '会话超时(秒)', 0, 5),
('email_enabled', 'true', 'boolean', 'notification', '启用邮件通知', 0, 1),
('smtp_host', 'smtp.example.com', 'string', 'notification', 'SMTP主机', 0, 2),
('smtp_port', '587', 'number', 'notification', 'SMTP端口', 0, 3),
('smtp_user', 'noreply@example.com', 'string', 'notification', 'SMTP用户', 0, 4),
('smtp_password', '', 'string', 'notification', 'SMTP密码', 1, 5),
('sms_enabled', 'false', 'boolean', 'notification', '启用短信通知', 0, 6),
('dingtalk_enabled', 'true', 'boolean', 'notification', '启用钉钉通知', 0, 7),
('wecom_enabled', 'false', 'boolean', 'notification', '启用企微通知', 0, 8),
('password_min_length', '8', 'number', 'security', '密码最小长度', 0, 1),
('password_require_number', 'true', 'boolean', 'security', '密码必须包含数字', 0, 2),
('password_require_special', 'true', 'boolean', 'security', '密码必须包含特殊字符', 0, 3),
('password_expire_days', '90', 'number', 'security', '密码过期天数', 0, 4),
('login_max_attempts', '5', 'number', 'security', '最大登录尝试次数', 0, 5),
('login_lock_duration', '30', 'number', 'security', '登录锁定时长(分钟)', 0, 6),
('enable_two_factor', 'false', 'boolean', 'security', '启用双因素认证', 0, 7),
('ai_api_key', '', 'string', 'ai', 'AI API Key', 1, 1),
('ai_api_base_url', 'https://api.openai.com/v1', 'string', 'ai', 'AI API Base URL', 0, 2),
('ai_model', 'gpt-4', 'string', 'ai', '默认模型', 0, 3),
('ai_max_tokens', '2000', 'number', 'ai', '最大Token数', 0, 4),
('ai_temperature', '0.7', 'string', 'ai', '温度', 0, 5),
('ai_training_enabled', 'true', 'boolean', 'ai', '启用AI训练', 0, 6),
('ai_max_training_jobs', '5', 'number', 'ai', '最大训练任务数', 0, 7),
('ai_model_storage_path', '/data/models', 'string', 'ai', '模型存储路径', 0, 8),
('supersonic_base_url', '', 'string', 'ai', 'SuperSonic服务地址(如http://localhost:9080，留空则使用内置LLM)', 0, 9),
('supersonic_agent_id', '1', 'number', 'ai', 'SuperSonic智能助理ID', 0, 10),
('supersonic_username', 'metric_admin', 'string', 'ai', 'SuperSonic登录用户名', 0, 11),
('supersonic_password', 'metric123', 'string', 'ai', 'SuperSonic登录密码', 0, 12);

INSERT IGNORE INTO metric_data (metric_code, metric_name, business_domain, data_date, organization, region, product_type, metric_value, unit, data_source) VALUES
('prod_output', '生产产量', '生产管理', '2026-05-01', '总公司', '华东区', '产品A', 12500.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-01', '总公司', '华东区', '产品B', 8300.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-01', '总公司', '华北区', '产品A', 9800.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-02', '总公司', '华东区', '产品A', 13200.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-02', '总公司', '华东区', '产品B', 7600.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-02', '总公司', '华北区', '产品A', 10100.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-03', '总公司', '华东区', '产品A', 11800.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-03', '总公司', '华东区', '产品B', 9100.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-03', '总公司', '华北区', '产品A', 10500.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-04', '总公司', '华东区', '产品A', 14100.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-04', '总公司', '华东区', '产品B', 8800.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-04', '总公司', '华北区', '产品A', 11200.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-05', '总公司', '华东区', '产品A', 13500.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-05', '总公司', '华东区', '产品B', 9500.00, '吨', 'MES系统'),
('prod_output', '生产产量', '生产管理', '2026-05-05', '总公司', '华北区', '产品A', 10800.00, '吨', 'MES系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-01', '总公司', '华东区', '产品A', 2560000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-01', '总公司', '华东区', '产品B', 1830000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-01', '总公司', '华北区', '产品A', 1980000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-02', '总公司', '华东区', '产品A', 2710000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-02', '总公司', '华东区', '产品B', 1650000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-02', '总公司', '华北区', '产品A', 2100000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-03', '总公司', '华东区', '产品A', 2430000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-03', '总公司', '华东区', '产品B', 1960000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-03', '总公司', '华北区', '产品A', 2050000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-04', '总公司', '华东区', '产品A', 2890000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-04', '总公司', '华东区', '产品B', 1780000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-04', '总公司', '华北区', '产品A', 2200000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-05', '总公司', '华东区', '产品A', 2650000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-05', '总公司', '华东区', '产品B', 2010000.00, '元', 'ERP系统'),
('sales_revenue', '销售收入', '销售管理', '2026-05-05', '总公司', '华北区', '产品A', 2150000.00, '元', 'ERP系统'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-01', '总公司', '华东区', NULL, 45600.00, 'kWh', 'SCADA系统'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-02', '总公司', '华东区', NULL, 47200.00, 'kWh', 'SCADA系统'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-03', '总公司', '华东区', NULL, 43800.00, 'kWh', 'SCADA系统'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-04', '总公司', '华东区', NULL, 49100.00, 'kWh', 'SCADA系统'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-05', '总公司', '华东区', NULL, 46500.00, 'kWh', 'SCADA系统'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-01', '总公司', '华北区', NULL, 38200.00, 'kWh', 'SCADA系统'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-02', '总公司', '华北区', NULL, 39800.00, 'kWh', 'SCADA系统'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-03', '总公司', '华北区', NULL, 37500.00, 'kWh', 'SCADA系统'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-04', '总公司', '华北区', NULL, 41200.00, 'kWh', 'SCADA系统'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-05', '总公司', '华北区', NULL, 38900.00, 'kWh', 'SCADA系统'),
('quality_rate', '合格率', '质量管理', '2026-05-01', '总公司', '华东区', '产品A', 98.50, '%', 'QMS系统'),
('quality_rate', '合格率', '质量管理', '2026-05-02', '总公司', '华东区', '产品A', 97.80, '%', 'QMS系统'),
('quality_rate', '合格率', '质量管理', '2026-05-03', '总公司', '华东区', '产品A', 99.10, '%', 'QMS系统'),
('quality_rate', '合格率', '质量管理', '2026-05-04', '总公司', '华东区', '产品A', 98.20, '%', 'QMS系统'),
('quality_rate', '合格率', '质量管理', '2026-05-05', '总公司', '华东区', '产品A', 98.90, '%', 'QMS系统'),
('quality_rate', '合格率', '质量管理', '2026-05-01', '总公司', '华北区', '产品A', 97.60, '%', 'QMS系统'),
('quality_rate', '合格率', '质量管理', '2026-05-02', '总公司', '华北区', '产品A', 98.10, '%', 'QMS系统'),
('quality_rate', '合格率', '质量管理', '2026-05-03', '总公司', '华北区', '产品A', 97.40, '%', 'QMS系统'),
('quality_rate', '合格率', '质量管理', '2026-05-04', '总公司', '华北区', '产品A', 98.50, '%', 'QMS系统'),
('quality_rate', '合格率', '质量管理', '2026-05-05', '总公司', '华北区', '产品A', 97.90, '%', 'QMS系统'),
('inventory_turnover', '库存周转率', '库存管理', '2026-05-01', '总公司', '华东区', NULL, 5.20, '次/月', 'WMS系统'),
('inventory_turnover', '库存周转率', '库存管理', '2026-05-02', '总公司', '华东区', NULL, 5.35, '次/月', 'WMS系统'),
('inventory_turnover', '库存周转率', '库存管理', '2026-05-03', '总公司', '华东区', NULL, 5.10, '次/月', 'WMS系统'),
('inventory_turnover', '库存周转率', '库存管理', '2026-05-04', '总公司', '华东区', NULL, 5.45, '次/月', 'WMS系统'),
('inventory_turnover', '库存周转率', '库存管理', '2026-05-05', '总公司', '华东区', NULL, 5.60, '次/月', 'WMS系统');

INSERT IGNORE INTO metric_value_daily (metric_code, metric_name, business_domain, stat_date, dimension_type, dimension_value, metric_value, mom_change, yoy_change, unit) VALUES
('prod_output', '生产产量', '生产管理', '2026-05-01', 'total', '全部', 40600.00, NULL, NULL, '吨'),
('prod_output', '生产产量', '生产管理', '2026-05-02', 'total', '全部', 30900.00, -23.89, NULL, '吨'),
('prod_output', '生产产量', '生产管理', '2026-05-03', 'total', '全部', 31400.00, 1.62, NULL, '吨'),
('prod_output', '生产产量', '生产管理', '2026-05-04', 'total', '全部', 34100.00, 8.60, NULL, '吨'),
('prod_output', '生产产量', '生产管理', '2026-05-05', 'total', '全部', 33800.00, -0.88, NULL, '吨'),
('prod_output', '生产产量', '生产管理', '2026-05-01', 'region', '华东区', 20800.00, NULL, NULL, '吨'),
('prod_output', '生产产量', '生产管理', '2026-05-01', 'region', '华北区', 9800.00, NULL, NULL, '吨'),
('prod_output', '生产产量', '生产管理', '2026-05-02', 'region', '华东区', 20800.00, 0.00, NULL, '吨'),
('prod_output', '生产产量', '生产管理', '2026-05-02', 'region', '华北区', 10100.00, 3.06, NULL, '吨'),
('sales_revenue', '销售收入', '销售管理', '2026-05-01', 'total', '全部', 6370000.00, NULL, NULL, '元'),
('sales_revenue', '销售收入', '销售管理', '2026-05-02', 'total', '全部', 6460000.00, 1.41, NULL, '元'),
('sales_revenue', '销售收入', '销售管理', '2026-05-03', 'total', '全部', 6440000.00, -0.31, NULL, '元'),
('sales_revenue', '销售收入', '销售管理', '2026-05-04', 'total', '全部', 6870000.00, 6.68, NULL, '元'),
('sales_revenue', '销售收入', '销售管理', '2026-05-05', 'total', '全部', 6810000.00, -0.87, NULL, '元'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-01', 'total', '全部', 83800.00, NULL, NULL, 'kWh'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-02', 'total', '全部', 87000.00, 3.82, NULL, 'kWh'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-03', 'total', '全部', 81300.00, -6.55, NULL, 'kWh'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-04', 'total', '全部', 90300.00, 11.07, NULL, 'kWh'),
('energy_consumption', '能耗总量', '设备管理', '2026-05-05', 'total', '全部', 85400.00, -5.43, NULL, 'kWh'),
('quality_rate', '合格率', '质量管理', '2026-05-01', 'total', '全部', 98.05, NULL, NULL, '%'),
('quality_rate', '合格率', '质量管理', '2026-05-02', 'total', '全部', 97.95, -0.10, NULL, '%'),
('quality_rate', '合格率', '质量管理', '2026-05-03', 'total', '全部', 98.25, 0.31, NULL, '%'),
('quality_rate', '合格率', '质量管理', '2026-05-04', 'total', '全部', 98.35, 0.10, NULL, '%'),
('quality_rate', '合格率', '质量管理', '2026-05-05', 'total', '全部', 98.40, 0.05, NULL, '%');
