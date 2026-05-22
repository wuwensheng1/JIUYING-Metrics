USE metric_platform;

-- ============================================================
-- 华能集团（能源制造企业）测试数据
-- 下属：华东分公司、华北分公司、华南分公司
-- 产品：汽油、柴油、航空煤油
-- ============================================================

-- 1. metric_definition - 指标定义（15个）
INSERT IGNORE INTO metric_definition (id, metric_code, metric_name, alias_name, metric_type, business_domain, time_period, organization, sql_query, sql_calculate, category, description, unit, lifecycle, data_reliability, business_owner, technical_owner, data_steward, view_count, subscribe_count) VALUES
(101, 'revenue', '销售收入', '营收', 'atomic', '销售管理', '日', '华能集团', 'SELECT SUM(sale_amount) FROM sales WHERE status = ''completed'' AND data_date = #{date}', NULL, '财务', '统计所有已完成销售订单的收入总额', '万元', 'running', 'high', '王明', '赵工', '陈数据', 356, 78),
(102, 'prod_output', '生产产量', '产量', 'atomic', '生产管理', '日', '华能集团', 'SELECT SUM(output_tons) FROM production WHERE data_date = #{date}', NULL, '运营', '统计每日各装置的生产产出总量', '吨', 'running', 'high', '李强', '钱工', '陈数据', 412, 92),
(103, 'energy_consumption', '能耗', '综合能耗', 'atomic', '设备管理', '日', '华能集团', 'SELECT SUM(energy_kwh) FROM energy_meter WHERE data_date = #{date}', NULL, '运营', '统计每日综合能源消耗量', 'kWh', 'running', 'high', '张伟', '孙工', '陈数据', 289, 65),
(104, 'quality_rate', '质量合格率', '合格率', 'atomic', '质量管理', '日', '华能集团', 'SELECT AVG(qualified_rate) FROM quality_inspection WHERE data_date = #{date}', NULL, '质量', '产品出厂质量合格率', '%', 'running', 'high', '刘洋', '周工', '陈数据', 234, 56),
(105, 'inventory_turnover', '库存周转率', '周转率', 'derived', '库存管理', '月', '华能集团', NULL, 'COGS / AVG(inventory)', '运营', '库存周转率=销售成本/平均库存', '次/月', 'running', 'medium', '陈静', '吴工', '陈数据', 178, 34),
(106, 'equipment_utilization', '设备利用率', '设备开动率', 'atomic', '设备管理', '日', '华能集团', 'SELECT AVG(run_hours / total_hours) FROM equipment_status WHERE data_date = #{date}', NULL, '运营', '设备实际运行时间与计划运行时间之比', '%', 'running', 'medium', '张伟', '孙工', '陈数据', 156, 28),
(107, 'safety_incidents', '安全事件数', '安全事故', 'atomic', '安全管理', '日', '华能集团', 'SELECT COUNT(*) FROM safety_events WHERE data_date = #{date}', NULL, '安全', '每日安全事件发生次数', '次', 'running', 'high', '黄磊', '郑工', '陈数据', 198, 45),
(108, 'crude_processed', '原油加工量', '加工量', 'atomic', '生产管理', '日', '华能集团', 'SELECT SUM(crude_tons) FROM crude_processing WHERE data_date = #{date}', NULL, '运营', '每日原油加工总量', '吨', 'running', 'high', '李强', '钱工', '陈数据', 267, 58),
(109, 'commodity_rate', '综合商品率', '商品率', 'derived', '生产管理', '日', '华能集团', NULL, 'SUM(product_output) / SUM(crude_input) * 100', '运营', '综合商品率=产品产出总量/原油投入总量×100%', '%', 'published', 'medium', '李强', '钱工', '陈数据', 145, 31),
(110, 'process_loss_rate', '加工损失率', '损失率', 'derived', '生产管理', '日', '华能集团', NULL, '(SUM(crude_input) - SUM(product_output)) / SUM(crude_input) * 100', '运营', '加工损失率=(原油投入-产品产出)/原油投入×100%', '%', 'published', 'medium', '李强', '钱工', '陈数据', 132, 27),
(111, 'gasoline_output', '汽油产量', '汽油', 'atomic', '生产管理', '日', '华能集团', 'SELECT SUM(output_tons) FROM production WHERE product_type = ''gasoline'' AND data_date = #{date}', NULL, '运营', '每日汽油生产产出量', '吨', 'running', 'high', '李强', '钱工', '陈数据', 223, 48),
(112, 'diesel_output', '柴油产量', '柴油', 'atomic', '生产管理', '日', '华能集团', 'SELECT SUM(output_tons) FROM production WHERE product_type = ''diesel'' AND data_date = #{date}', NULL, '运营', '每日柴油生产产出量', '吨', 'running', 'high', '李强', '钱工', '陈数据', 201, 42),
(113, 'jet_fuel_output', '航煤产量', '航空煤油', 'atomic', '生产管理', '日', '华能集团', 'SELECT SUM(output_tons) FROM production WHERE product_type = ''jet_fuel'' AND data_date = #{date}', NULL, '运营', '每日航空煤油生产产出量', '吨', 'running', 'medium', '李强', '钱工', '陈数据', 167, 35),
(114, 'unit_energy', '单位能耗', '单耗', 'derived', '设备管理', '日', '华能集团', NULL, 'energy_consumption / prod_output', '运营', '单位能耗=综合能耗/生产产量', 'kWh/吨', 'published', 'medium', '张伟', '孙工', '陈数据', 189, 41),
(115, 'profit_margin', '利润率', '毛利率', 'derived', '财务', '月', '华能集团', NULL, '(revenue - total_cost) / revenue * 100', '财务', '利润率=(收入-成本)/收入×100%', '%', 'published', 'high', '王明', '赵工', '陈数据', 312, 72);

-- 2. metric_organization - 组织架构
INSERT IGNORE INTO metric_organization (id, org_code, org_name, parent_id, org_level, sort_order) VALUES
(1, 'HN_GROUP', '华能集团', 0, 1, 1),
(2, 'HN_HUADONG', '华东分公司', 1, 2, 1),
(3, 'HN_HUABEI', '华北分公司', 1, 2, 2),
(4, 'HN_HUANAN', '华南分公司', 1, 2, 3),
(5, 'HD_SH_BASE', '上海基地', 2, 3, 1),
(6, 'HD_NJ_BASE', '南京基地', 2, 3, 2),
(7, 'HD_HZ_BASE', '杭州基地', 2, 3, 3),
(8, 'HB_BJ_BASE', '北京基地', 3, 3, 1),
(9, 'HB_TJ_BASE', '天津基地', 3, 3, 2),
(10, 'HN_GZ_BASE', '广州基地', 4, 3, 1),
(11, 'HN_SZ_BASE', '深圳基地', 4, 3, 2),
(12, 'DEPT_SALES', '销售部', 1, 3, 4),
(13, 'DEPT_PROD', '生产运营部', 1, 3, 5),
(14, 'DEPT_QUALITY', '质量管理部', 1, 3, 6),
(15, 'DEPT_SAFETY', '安全环保部', 1, 3, 7);

-- 3. metric_data - 指标事实明细（使用存储过程生成30天数据）
DROP PROCEDURE IF EXISTS generate_metric_data;
DELIMITER $$
CREATE PROCEDURE generate_metric_data()
BEGIN
    DECLARE day_offset INT;
    DECLARE metric_idx INT;
    DECLARE region_idx INT;
    DECLARE product_idx INT;
    DECLARE v_date DATE;
    DECLARE v_metric_code VARCHAR(128);
    DECLARE v_metric_name VARCHAR(128);
    DECLARE v_business_domain VARCHAR(64);
    DECLARE v_unit VARCHAR(32);
    DECLARE v_data_source VARCHAR(64);
    DECLARE v_region VARCHAR(64);
    DECLARE v_product VARCHAR(64);
    DECLARE v_base_value DECIMAL(20,4);
    DECLARE v_value DECIMAL(20,4);
    DECLARE v_anomaly_day INT;

    SET day_offset = 29;
    WHILE day_offset >= 0 DO
        SET v_date = DATE_SUB(CURDATE(), INTERVAL day_offset DAY);
        SET metric_idx = 0;

        WHILE metric_idx < 15 DO
            CASE metric_idx
                WHEN 0 THEN SET v_metric_code='revenue', v_metric_name='销售收入', v_business_domain='销售管理', v_unit='万元', v_data_source='ERP系统', v_base_value=8500;
                WHEN 1 THEN SET v_metric_code='prod_output', v_metric_name='生产产量', v_business_domain='生产管理', v_unit='吨', v_data_source='MES系统', v_base_value=12000;
                WHEN 2 THEN SET v_metric_code='energy_consumption', v_metric_name='能耗', v_business_domain='设备管理', v_unit='kWh', v_data_source='SCADA系统', v_base_value=45000;
                WHEN 3 THEN SET v_metric_code='quality_rate', v_metric_name='质量合格率', v_business_domain='质量管理', v_unit='%', v_data_source='QMS系统', v_base_value=98.5;
                WHEN 4 THEN SET v_metric_code='inventory_turnover', v_metric_name='库存周转率', v_business_domain='库存管理', v_unit='次/月', v_data_source='WMS系统', v_base_value=5.2;
                WHEN 5 THEN SET v_metric_code='equipment_utilization', v_metric_name='设备利用率', v_business_domain='设备管理', v_unit='%', v_data_source='SCADA系统', v_base_value=92.0;
                WHEN 6 THEN SET v_metric_code='safety_incidents', v_metric_name='安全事件数', v_business_domain='安全管理', v_unit='次', v_data_source='HSE系统', v_base_value=0.5;
                WHEN 7 THEN SET v_metric_code='crude_processed', v_metric_name='原油加工量', v_business_domain='生产管理', v_unit='吨', v_data_source='MES系统', v_base_value=15000;
                WHEN 8 THEN SET v_metric_code='commodity_rate', v_metric_name='综合商品率', v_business_domain='生产管理', v_unit='%', v_data_source='MES系统', v_base_value=95.5;
                WHEN 9 THEN SET v_metric_code='process_loss_rate', v_metric_name='加工损失率', v_business_domain='生产管理', v_unit='%', v_data_source='MES系统', v_base_value=1.2;
                WHEN 10 THEN SET v_metric_code='gasoline_output', v_metric_name='汽油产量', v_business_domain='生产管理', v_unit='吨', v_data_source='MES系统', v_base_value=5000;
                WHEN 11 THEN SET v_metric_code='diesel_output', v_metric_name='柴油产量', v_business_domain='生产管理', v_unit='吨', v_data_source='MES系统', v_base_value=4200;
                WHEN 12 THEN SET v_metric_code='jet_fuel_output', v_metric_name='航煤产量', v_business_domain='生产管理', v_unit='吨', v_data_source='MES系统', v_base_value=2800;
                WHEN 13 THEN SET v_metric_code='unit_energy', v_metric_name='单位能耗', v_business_domain='设备管理', v_unit='kWh/吨', v_data_source='SCADA系统', v_base_value=3.75;
                WHEN 14 THEN SET v_metric_code='profit_margin', v_metric_name='利润率', v_business_domain='财务', v_unit='%', v_data_source='ERP系统', v_base_value=18.5;
            END CASE;

            SET region_idx = 0;
            WHILE region_idx < 3 DO
                CASE region_idx
                    WHEN 0 THEN SET v_region = '华东区';
                    WHEN 1 THEN SET v_region = '华北区';
                    WHEN 2 THEN SET v_region = '华南区';
                END CASE;

                SET product_idx = 0;
                WHILE product_idx < 3 DO
                    CASE product_idx
                        WHEN 0 THEN SET v_product = '汽油';
                        WHEN 1 THEN SET v_product = '柴油';
                        WHEN 2 THEN SET v_product = '航煤';
                    END CASE;

                    IF metric_idx IN (2, 5, 6, 13) THEN
                        SET v_product = NULL;
                        SET product_idx = 3;
                    ELSEIF metric_idx = 4 THEN
                        SET v_product = NULL;
                        SET product_idx = 3;
                    END IF;

                    SET v_value = v_base_value * (0.7 + RAND() * 0.6);

                    IF metric_idx = 0 AND day_offset = 5 AND region_idx = 0 THEN
                        SET v_value = v_base_value * 0.6;
                    END IF;
                    IF metric_idx = 3 AND day_offset = 8 AND region_idx = 1 THEN
                        SET v_value = v_base_value * 0.85;
                    END IF;
                    IF metric_idx = 6 AND day_offset = 12 THEN
                        SET v_value = v_base_value * 8;
                    END IF;
                    IF metric_idx = 2 AND day_offset = 3 AND region_idx = 2 THEN
                        SET v_value = v_base_value * 1.4;
                    END IF;

                    IF v_value < 0 THEN SET v_value = 0; END IF;

                    INSERT IGNORE INTO metric_data (metric_code, metric_name, business_domain, data_date, organization, region, product_type, metric_value, unit, data_source)
                    VALUES (v_metric_code, v_metric_name, v_business_domain, v_date, '华能集团', v_region, v_product, ROUND(v_value, 4), v_unit, v_data_source);

                    SET product_idx = product_idx + 1;
                END WHILE;

                SET region_idx = region_idx + 1;
            END WHILE;

            SET metric_idx = metric_idx + 1;
        END WHILE;

        SET day_offset = day_offset - 1;
    END WHILE;
END$$
DELIMITER ;

CALL generate_metric_data();
DROP PROCEDURE IF EXISTS generate_metric_data;

-- 4. metric_value_daily - 日聚合表（使用存储过程生成30天数据）
DROP PROCEDURE IF EXISTS generate_daily_values;
DELIMITER $$
CREATE PROCEDURE generate_daily_values()
BEGIN
    DECLARE day_offset INT;
    DECLARE v_date DATE;
    DECLARE v_total DECIMAL(20,4);
    DECLARE v_prev_total DECIMAL(20,4);
    DECLARE v_mom DECIMAL(10,4);

    SET day_offset = 29;
    WHILE day_offset >= 0 DO
        SET v_date = DATE_SUB(CURDATE(), INTERVAL day_offset DAY);

        INSERT IGNORE INTO metric_value_daily (metric_code, metric_name, business_domain, stat_date, dimension_type, dimension_value, metric_value, mom_change, yoy_change, unit)
        SELECT
            md.metric_code,
            md.metric_name,
            md.business_domain,
            md.data_date,
            'total',
            '全部',
            SUM(md.metric_value),
            NULL,
            NULL,
            md.unit
        FROM metric_data md
        WHERE md.data_date = v_date
        GROUP BY md.metric_code, md.metric_name, md.business_domain, md.unit;

        INSERT IGNORE INTO metric_value_daily (metric_code, metric_name, business_domain, stat_date, dimension_type, dimension_value, metric_value, mom_change, yoy_change, unit)
        SELECT
            md.metric_code,
            md.metric_name,
            md.business_domain,
            md.data_date,
            'region',
            md.region,
            SUM(md.metric_value),
            NULL,
            NULL,
            md.unit
        FROM metric_data md
        WHERE md.data_date = v_date AND md.region IS NOT NULL
        GROUP BY md.metric_code, md.metric_name, md.business_domain, md.region, md.unit;

        INSERT IGNORE INTO metric_value_daily (metric_code, metric_name, business_domain, stat_date, dimension_type, dimension_value, metric_value, mom_change, yoy_change, unit)
        SELECT
            md.metric_code,
            md.metric_name,
            md.business_domain,
            md.data_date,
            'product_type',
            md.product_type,
            SUM(md.metric_value),
            NULL,
            NULL,
            md.unit
        FROM metric_data md
        WHERE md.data_date = v_date AND md.product_type IS NOT NULL
        GROUP BY md.metric_code, md.metric_name, md.business_domain, md.product_type, md.unit;

        SET day_offset = day_offset - 1;
    END WHILE;

    UPDATE metric_value_daily mvd
    JOIN (
        SELECT
            curr.id,
            CASE
                WHEN prev.metric_value IS NOT NULL AND prev.metric_value != 0
                THEN ROUND((curr.metric_value - prev.metric_value) / prev.metric_value * 100, 4)
                ELSE NULL
            END AS mom
        FROM metric_value_daily curr
        LEFT JOIN metric_value_daily prev
            ON curr.metric_code = prev.metric_code
            AND curr.dimension_type = prev.dimension_type
            AND curr.dimension_value = prev.dimension_value
            AND prev.stat_date = DATE_SUB(curr.stat_date, INTERVAL 1 DAY)
    ) calc ON mvd.id = calc.id
    SET mvd.mom_change = calc.mom;

END$$
DELIMITER ;

CALL generate_daily_values();
DROP PROCEDURE IF EXISTS generate_daily_values;

-- 5. metric_apply - 指标申请记录
INSERT IGNORE INTO metric_apply (id, metric_id, applicant_id, applicant_name, apply_reason, status, approver_comment, reject_reason, created_at, updated_at) VALUES
(1, 101, 2, '张三', '业务部门需要新增销售收入指标用于日常经营分析', 'approved', '同意，指标定义清晰', NULL, DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_SUB(CURDATE(), INTERVAL 24 DAY)),
(2, 105, 2, '张三', '库存管理需要库存周转率指标监控库存健康度', 'approved', '同意发布', NULL, DATE_SUB(CURDATE(), INTERVAL 20 DAY), DATE_SUB(CURDATE(), INTERVAL 19 DAY)),
(3, 109, 3, '李四', '生产部门需要综合商品率指标评估生产效率', 'approved', '指标口径已确认，同意', NULL, DATE_SUB(CURDATE(), INTERVAL 15 DAY), DATE_SUB(CURDATE(), INTERVAL 14 DAY)),
(4, 114, 3, '李四', '需要单位能耗指标进行能耗对标分析', 'pending', NULL, NULL, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_SUB(CURDATE(), INTERVAL 3 DAY)),
(5, 115, 2, '张三', '财务部门申请利润率指标用于经营决策', 'pending', NULL, NULL, DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
(6, 107, 3, '李四', '安全部门申请安全事件数指标用于安全监控', 'rejected', NULL, '指标口径不明确，请重新定义统计范围', DATE_SUB(CURDATE(), INTERVAL 18 DAY), DATE_SUB(CURDATE(), INTERVAL 17 DAY)),
(7, 110, 2, '张三', '需要加工损失率指标监控生产损耗', 'approved', '同意，注意与综合商品率保持口径一致', NULL, DATE_SUB(CURDATE(), INTERVAL 12 DAY), DATE_SUB(CURDATE(), INTERVAL 11 DAY)),
(8, 106, 3, '李四', '设备部门申请设备利用率指标用于设备管理', 'pending', NULL, NULL, DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY));

-- 6. diagnosis_record - 诊断记录
INSERT IGNORE INTO diagnosis_record (id, metric_code, metric_name, anomaly_date, anomaly_type, change_rate, significance, top_dimension, top_combo, matched_pattern, feedback, feedback_comment, feedback_at, created_at) VALUES
(1, 'revenue', '销售收入', DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'sharp_decline', -22.35, 95.6, 'region=华东区', 'region=华东区 & product_type=汽油', 'regional_decline', 'helpful', '准确定位了华东区汽油收入下降问题', DATE_SUB(CURDATE(), INTERVAL 4 DAY), DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
(2, 'quality_rate', '质量合格率', DATE_SUB(CURDATE(), INTERVAL 8 DAY), 'below_threshold', -12.80, 88.3, 'region=华北区', 'region=华北区', 'quality_anomaly', 'helpful', '发现华北区质检流程异常', DATE_SUB(CURDATE(), INTERVAL 7 DAY), DATE_SUB(CURDATE(), INTERVAL 8 DAY)),
(3, 'safety_incidents', '安全事件数', DATE_SUB(CURDATE(), INTERVAL 12 DAY), 'spike', 650.00, 99.1, 'region=华南区', 'region=华南区', 'safety_spike', 'helpful', '及时发现了华南区安全隐患', DATE_SUB(CURDATE(), INTERVAL 11 DAY), DATE_SUB(CURDATE(), INTERVAL 12 DAY)),
(4, 'energy_consumption', '能耗', DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'sharp_increase', 38.50, 91.2, 'region=华南区', 'region=华南区', 'energy_anomaly', 'unhelpful', '根因定位不够精确，需要更细粒度数据', DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_SUB(CURDATE(), INTERVAL 3 DAY)),
(5, 'prod_output', '生产产量', DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'gradual_decline', -8.60, 72.4, 'product_type=航煤', 'region=华东区 & product_type=航煤', 'product_decline', NULL, NULL, NULL, DATE_SUB(CURDATE(), INTERVAL 10 DAY));

-- 7. schedule_task - 调度任务
INSERT IGNORE INTO schedule_task (id, task_name, task_type, cron_expression, metric_id, config, status, last_run_time, next_run_time, creator, created_at, updated_at) VALUES
(1, '质量检测-每日全量', 'quality_check', '0 2 * * *', NULL, '{"ruleIds":[1,2,3,4],"scope":"all","notifyOnFail":true}', 'running', DATE_SUB(CURDATE(), INTERVAL 0 DAY), CURDATE(), 'admin', DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(2, '告警检测-实时监控', 'custom', '0 */10 * * *', NULL, '{"checkMom":true,"checkYoy":true,"alertLevels":["critical","warning"]}', 'running', DATE_SUB(CURDATE(), INTERVAL 0 DAY), CURDATE(), 'admin', DATE_SUB(CURDATE(), INTERVAL 28 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(3, '日报自动生成', 'report_generate', '0 8 * * *', NULL, '{"reportType":"daily","metrics":["revenue","prod_output","quality_rate"],"pushMethods":["dingtalk"]}', 'running', DATE_SUB(CURDATE(), INTERVAL 1 DAY), CURDATE(), 'admin', DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
(4, '指标数据同步', 'data_sync', '0 1 * * *', NULL, '{"sources":["ERP系统","MES系统","SCADA系统"],"target":"metric_data","mode":"incremental"}', 'stopped', DATE_SUB(CURDATE(), INTERVAL 5 DAY), NULL, 'admin', DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 5 DAY));

-- 8. schedule_log - 执行日志
INSERT IGNORE INTO schedule_log (id, task_id, status, start_time, end_time, duration_ms, log_content, created_at) VALUES
(1, 1, 'success', DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY), 12500, '执行质量检测规则4条，检测指标45个，通过42个，异常3个', DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(2, 1, 'success', DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_SUB(CURDATE(), INTERVAL 2 DAY), 11800, '执行质量检测规则4条，检测指标45个，通过44个，异常1个', DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
(3, 1, 'failed', DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_SUB(CURDATE(), INTERVAL 3 DAY), 3200, '连接QMS系统超时，检测中断。错误: Connection timeout after 3000ms', DATE_SUB(CURDATE(), INTERVAL 3 DAY)),
(4, 2, 'success', DATE_SUB(CURDATE(), INTERVAL 0 DAY), DATE_SUB(CURDATE(), INTERVAL 0 DAY), 5600, '检测15个指标告警规则，触发告警2条：销售收入环比下降22.35%，质量合格率低于阈值', DATE_SUB(CURDATE(), INTERVAL 0 DAY)),
(5, 2, 'success', DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY), 4800, '检测15个指标告警规则，触发告警0条', DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(6, 2, 'success', DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_SUB(CURDATE(), INTERVAL 2 DAY), 5100, '检测15个指标告警规则，触发告警1条：安全事件数异常升高', DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
(7, 3, 'success', DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY), 28900, '日报生成成功，已推送至钉钉群。包含3个核心指标数据及趋势分析', DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(8, 3, 'success', DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_SUB(CURDATE(), INTERVAL 2 DAY), 26500, '日报生成成功，已推送至钉钉群', DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
(9, 3, 'failed', DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_SUB(CURDATE(), INTERVAL 5 DAY), 15000, '日报生成失败：指标数据同步未完成，缺少当日数据', DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
(10, 4, 'success', DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_SUB(CURDATE(), INTERVAL 5 DAY), 45000, '同步3个数据源，新增数据4050条，更新数据0条', DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
(11, 4, 'success', DATE_SUB(CURDATE(), INTERVAL 6 DAY), DATE_SUB(CURDATE(), INTERVAL 6 DAY), 42300, '同步3个数据源，新增数据4050条，更新数据120条', DATE_SUB(CURDATE(), INTERVAL 6 DAY));

-- 9. alert_rule - 告警规则
INSERT IGNORE INTO alert_rule (id, rule_name, metric_id, metric_name, condition_type, operator, threshold, level, notify_method, notify_users, status, created_at, updated_at) VALUES
(1, '销售收入环比下降超10%', 101, '销售收入', 'mom', '<', -10.0000, 'critical', 'dingtalk,email', '1,2', 'active', DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_SUB(CURDATE(), INTERVAL 25 DAY)),
(2, '质量合格率低于95%', 104, '质量合格率', 'absolute', '<', 95.0000, 'critical', 'dingtalk,email', '1,3', 'active', DATE_SUB(CURDATE(), INTERVAL 22 DAY), DATE_SUB(CURDATE(), INTERVAL 22 DAY)),
(3, '安全事件数同比异常', 107, '安全事件数', 'yoy', '>', 200.0000, 'critical', 'dingtalk,email,wecom', '1,2,3', 'active', DATE_SUB(CURDATE(), INTERVAL 20 DAY), DATE_SUB(CURDATE(), INTERVAL 20 DAY)),
(4, '能耗环比上升超15%', 103, '能耗', 'mom', '>', 15.0000, 'warning', 'dingtalk', '1', 'active', DATE_SUB(CURDATE(), INTERVAL 18 DAY), DATE_SUB(CURDATE(), INTERVAL 18 DAY)),
(5, '设备利用率低于85%', 106, '设备利用率', 'absolute', '<', 85.0000, 'warning', 'dingtalk', '1', 'active', DATE_SUB(CURDATE(), INTERVAL 15 DAY), DATE_SUB(CURDATE(), INTERVAL 15 DAY));

-- 10. alert_history - 告警记录
INSERT IGNORE INTO alert_history (id, rule_id, rule_name, metric_name, alert_value, threshold, level, status, handler, handle_note, alert_time, handle_time) VALUES
(1, 1, '销售收入环比下降超10%', '销售收入', -22.3500, -10.0000, 'critical', 'confirmed', '张三', '华东区汽油销量下降导致，已安排销售团队跟进', DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_SUB(CURDATE(), INTERVAL 4 DAY)),
(2, 2, '质量合格率低于95%', '质量合格率', 87.2000, 95.0000, 'critical', 'fixing', '李四', '华北区质检流程异常，正在排查原因', DATE_SUB(CURDATE(), INTERVAL 8 DAY), DATE_SUB(CURDATE(), INTERVAL 7 DAY)),
(3, 3, '安全事件数同比异常', '安全事件数', 750.0000, 200.0000, 'critical', 'closed', '黄磊', '华南区设备检修期间安全事件增多，已完成整改', DATE_SUB(CURDATE(), INTERVAL 12 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(4, 4, '能耗环比上升超15%', '能耗', 38.5000, 15.0000, 'warning', 'unhandled', NULL, NULL, DATE_SUB(CURDATE(), INTERVAL 3 DAY), NULL),
(5, 5, '设备利用率低于85%', '设备利用率', 78.6000, 85.0000, 'warning', 'rechecking', '张伟', '设备检修导致利用率下降，已恢复运行，待复核', DATE_SUB(CURDATE(), INTERVAL 6 DAY), DATE_SUB(CURDATE(), INTERVAL 5 DAY));

-- 11. quality_rule - 质量规则
INSERT IGNORE INTO quality_rule (id, rule_name, metric_id, metric_name, rule_type, frequency, status, config, created_at, updated_at) VALUES
(1, '指标数据完整性检测', NULL, NULL, '完整性', '每天', 'active', '{"checkNull":true,"checkMissing":true,"tolerance":0.05,"description":"检测指标数据是否存在空值或缺失"}', DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(2, '指标数据一致性检测', NULL, NULL, '一致性', '每天', 'active', '{"crossSourceCheck":true,"toleranceDiff":0.02,"description":"检测不同数据源同一指标数据是否一致"}', DATE_SUB(CURDATE(), INTERVAL 28 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(3, '指标数据及时性检测', NULL, NULL, '时效性', '每天', 'active', '{"maxDelayHours":4,"checkTime":"06:00","description":"检测指标数据是否按时入库"}', DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(4, '指标数据准确性检测', NULL, NULL, '范围', '每天', 'active', '{"checkRange":true,"checkOutlier":true,"zscoreThreshold":3,"description":"检测指标数据是否在合理范围内，识别异常值"}', DATE_SUB(CURDATE(), INTERVAL 22 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY));

-- 12. quality_detection - 质量检测结果
INSERT IGNORE INTO quality_detection (id, rule_id, metric_name, rule_name, result, detail, detect_time) VALUES
(1, 1, '销售收入', '指标数据完整性检测', '通过', '{"nullCount":0,"totalCount":135,"completenessRate":1.0}', DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(2, 1, '能耗', '指标数据完整性检测', '异常', '{"nullCount":3,"totalCount":90,"completenessRate":0.967,"missingDates":["2026-05-10","2026-05-11","2026-05-12"],"detail":"华南区能耗数据缺失3天"}', DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(3, 2, '生产产量', '指标数据一致性检测', '通过', '{"sourceCount":2,"diffRate":0.005,"tolerance":0.02}', DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(4, 2, '质量合格率', '指标数据一致性检测', '警告', '{"sourceCount":2,"diffRate":0.018,"tolerance":0.02,"detail":"QMS与MES数据差异接近阈值"}', DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(5, 3, NULL, '指标数据及时性检测', '通过', '{"checkedMetrics":15,"onTimeMetrics":15,"maxDelayMinutes":45}', DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(6, 3, NULL, '指标数据及时性检测', '异常', '{"checkedMetrics":15,"onTimeMetrics":12,"delayedMetrics":["energy_consumption","safety_incidents","equipment_utilization"],"maxDelayMinutes":360,"detail":"SCADA系统数据延迟6小时"}', DATE_SUB(CURDATE(), INTERVAL 3 DAY)),
(7, 4, '安全事件数', '指标数据准确性检测', '异常', '{"value":4.0,"zscore":4.2,"threshold":3,"detail":"安全事件数超出3倍标准差范围"}', DATE_SUB(CURDATE(), INTERVAL 12 DAY)),
(8, 4, '销售收入', '指标数据准确性检测', '通过', '{"valueRange":[5100,12000],"currentValue":5100,"inRange":true}', DATE_SUB(CURDATE(), INTERVAL 5 DAY));

-- 13. my_dashboard - 看板
INSERT IGNORE INTO my_dashboard (id, name, user_id, layout, cards, filters, created_at, updated_at) VALUES
(1, '生产运营监控看板', 1,
'[{"cardId":"card_1","x":0,"y":0,"w":6,"h":4},{"cardId":"card_2","x":6,"y":0,"w":6,"h":4},{"cardId":"card_3","x":0,"y":4,"w":4,"h":4},{"cardId":"card_4","x":4,"y":4,"w":4,"h":4},{"cardId":"card_5","x":8,"y":4,"w":4,"h":4}]',
'[{"metricCode":"revenue","chartType":"line","title":"销售收入趋势"},{"metricCode":"prod_output","chartType":"bar","title":"生产产量对比"},{"metricCode":"quality_rate","chartType":"gauge","title":"质量合格率"},{"metricCode":"energy_consumption","chartType":"line","title":"能耗趋势"},{"metricCode":"equipment_utilization","chartType":"gauge","title":"设备利用率"}]',
'{"dateRange":"last_30_days","region":"all","productType":"all"}',
DATE_SUB(CURDATE(), INTERVAL 20 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(2, '安全与质量看板', 2,
'[{"cardId":"card_1","x":0,"y":0,"w":6,"h":4},{"cardId":"card_2","x":6,"y":0,"w":6,"h":4},{"cardId":"card_3","x":0,"y":4,"w":12,"h":4}]',
'[{"metricCode":"safety_incidents","chartType":"bar","title":"安全事件趋势"},{"metricCode":"quality_rate","chartType":"line","title":"质量合格率趋势"},{"metricCode":"process_loss_rate","chartType":"line","title":"加工损失率趋势"}]',
'{"dateRange":"last_30_days","region":"all"}',
DATE_SUB(CURDATE(), INTERVAL 15 DAY), DATE_SUB(CURDATE(), INTERVAL 2 DAY));

-- 14. model_registry - 模型注册
INSERT IGNORE INTO model_registry (id, model_name, model_type, version, status, accuracy, description, metric_bindings, creator, created_at, updated_at) VALUES
(1, 'NLP语义解析模型', 'nlp', '2.1.0', 'online', 95.60, '基于Transformer的语义解析模型，支持自然语言转SQL查询', '[{"metricId":101,"bindingType":"query","createdAt":"2026-04-15"},{"metricId":102,"bindingType":"query","createdAt":"2026-04-15"},{"metricId":104,"bindingType":"query","createdAt":"2026-04-16"}]', 'admin', DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
(2, '异常检测模型', 'regression', '1.3.0', 'online', 92.30, '基于Isolation Forest的指标异常检测模型', '[{"metricId":101,"bindingType":"anomaly_detection","createdAt":"2026-04-20"},{"metricId":103,"bindingType":"anomaly_detection","createdAt":"2026-04-20"},{"metricId":107,"bindingType":"anomaly_detection","createdAt":"2026-04-21"}]', 'admin', DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_SUB(CURDATE(), INTERVAL 3 DAY));

-- 15. metric_version - 版本记录
INSERT IGNORE INTO metric_version (id, metric_id, version_number, version_desc, snapshot_data, creator, created_at) VALUES
(1, 101, 1, '初始版本：定义销售收入指标', '{"metric_code":"revenue","metric_name":"销售收入","unit":"万元","sql_query":"SELECT SUM(sale_amount) FROM sales","lifecycle":"planning"}', 'admin', DATE_SUB(CURDATE(), INTERVAL 25 DAY)),
(2, 101, 2, '增加区域和产品维度拆分', '{"metric_code":"revenue","metric_name":"销售收入","unit":"万元","sql_query":"SELECT SUM(sale_amount) FROM sales WHERE status=''completed''","lifecycle":"testing","dimensions":["region","product_type"]}', 'admin', DATE_SUB(CURDATE(), INTERVAL 20 DAY)),
(3, 101, 3, '正式发布运行版本', '{"metric_code":"revenue","metric_name":"销售收入","unit":"万元","sql_query":"SELECT SUM(sale_amount) FROM sales WHERE status=''completed'' AND data_date=#{date}","lifecycle":"running","dimensions":["region","product_type"]}', 'admin', DATE_SUB(CURDATE(), INTERVAL 15 DAY)),
(4, 104, 1, '初始版本：定义质量合格率指标', '{"metric_code":"quality_rate","metric_name":"质量合格率","unit":"%","lifecycle":"planning"}', 'admin', DATE_SUB(CURDATE(), INTERVAL 22 DAY)),
(5, 104, 2, '增加检测标准说明和计算口径', '{"metric_code":"quality_rate","metric_name":"质量合格率","unit":"%","lifecycle":"published","caliber":"按国标GB/T检测"}', 'admin', DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(6, 109, 1, '初始版本：定义综合商品率', '{"metric_code":"commodity_rate","metric_name":"综合商品率","unit":"%","lifecycle":"planning"}', 'admin', DATE_SUB(CURDATE(), INTERVAL 18 DAY)),
(7, 109, 2, '发布版本：明确计算公式', '{"metric_code":"commodity_rate","metric_name":"综合商品率","unit":"%","lifecycle":"published","formula":"SUM(product_output)/SUM(crude_input)*100"}', 'admin', DATE_SUB(CURDATE(), INTERVAL 14 DAY)),
(8, 109, 3, '修正计算口径，排除自用部分', '{"metric_code":"commodity_rate","metric_name":"综合商品率","unit":"%","lifecycle":"published","formula":"SUM(product_output)/SUM(crude_input)*100","note":"排除自用燃料油部分"}', 'admin', DATE_SUB(CURDATE(), INTERVAL 7 DAY));

-- 16. data_source - 数据源
INSERT IGNORE INTO data_source (id, source_name, source_type, host, port, database_name, username, password, extra_config, status, description, last_test_time, created_at, updated_at) VALUES
(1, 'MySQL主库', 'mysql', '192.168.1.100', 3306, 'metric_platform', 'metric_user', 'AES:encrypted_password_1', '{"connectionPoolSize":20,"connectionTimeout":30000,"autoReconnect":true,"useSSL":false}', 'connected', '指标中台主数据库，存储指标定义、组织架构等元数据', DATE_SUB(CURDATE(), INTERVAL 0 DAY), DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 0 DAY)),
(2, 'Doris OLAP', 'doris', '192.168.1.200', 9030, 'metric_olap', 'doris_user', 'AES:encrypted_password_2', '{"queryTimeout":60000,"feNodes":"192.168.1.200:9030","beNodes":"192.168.1.201:9060,192.168.1.202:9060"}', 'connected', 'Apache Doris OLAP引擎，用于指标数据的高速查询和聚合分析', DATE_SUB(CURDATE(), INTERVAL 0 DAY), DATE_SUB(CURDATE(), INTERVAL 28 DAY), DATE_SUB(CURDATE(), INTERVAL 0 DAY)),
(3, 'PostgreSQL(SuperSonic)', 'postgresql', '192.168.1.150', 5432, 'supersonic_meta', 'supersonic_user', 'AES:encrypted_password_3', '{"schema":"public","sslMode":"prefer","connectionPoolSize":10}', 'connected', 'SuperSonic语义层元数据库，存储模型、维度等语义信息', DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY));

-- 17. approval_request - 审批记录
INSERT IGNORE INTO approval_request (id, title, type, status, metric_id, metric_code, metric_name, content, reason, applicant_id, applicant_name, approver_id, approver_name, approve_comment, approved_at, created_at, updated_at) VALUES
(1, '新建指标：销售收入', 'create', 'approved', 101, 'revenue', '销售收入', '{"metric_code":"revenue","metric_name":"销售收入","unit":"万元","business_domain":"销售管理"}', '业务部门需要新增销售收入指标用于日常经营分析', 2, '张三', 1, 'admin', '指标定义清晰，同意创建', DATE_SUB(CURDATE(), INTERVAL 24 DAY), DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_SUB(CURDATE(), INTERVAL 24 DAY)),
(2, '发布指标：综合商品率', 'publish', 'approved', 109, 'commodity_rate', '综合商品率', '{"metric_id":109,"lifecycle":"published"}', '指标已通过测试验证，申请发布', 3, '李四', 1, 'admin', '测试通过，同意发布', DATE_SUB(CURDATE(), INTERVAL 14 DAY), DATE_SUB(CURDATE(), INTERVAL 15 DAY), DATE_SUB(CURDATE(), INTERVAL 14 DAY)),
(3, '修改指标：质量合格率口径', 'update', 'approved', 104, 'quality_rate', '质量合格率', '{"metric_id":104,"changes":{"caliber":"按国标GB/T检测"}}', '需要统一质量合格率的检测标准', 3, '李四', 1, 'admin', '口径统一有利于数据一致性', DATE_SUB(CURDATE(), INTERVAL 10 DAY), DATE_SUB(CURDATE(), INTERVAL 11 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(4, '删除指标：旧版缺陷率', 'delete', 'rejected', NULL, 'DEFECT_RATE_OLD', '旧版缺陷率', '{"metric_code":"DEFECT_RATE_OLD"}', '该指标已不再使用，申请删除', 2, '张三', 1, 'admin', '该指标仍有历史数据引用，暂不删除', DATE_SUB(CURDATE(), INTERVAL 8 DAY), DATE_SUB(CURDATE(), INTERVAL 9 DAY), DATE_SUB(CURDATE(), INTERVAL 8 DAY)),
(5, '发布指标：单位能耗', 'publish', 'pending', 114, 'unit_energy', '单位能耗', '{"metric_id":114,"lifecycle":"published"}', '单位能耗指标已完成开发和测试，申请发布上线', 3, '李四', NULL, NULL, NULL, NULL, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_SUB(CURDATE(), INTERVAL 3 DAY));

-- 18. system_config - 系统配置（补充能源企业相关配置）
INSERT IGNORE INTO system_config (config_key, config_value, config_type, category, description, encrypted, sort_order) VALUES
('supersonic_base_url', 'http://192.168.1.150:9080', 'string', 'ai', 'SuperSonic服务地址', 0, 9),
('supersonic_agent_id', '2', 'number', 'ai', 'SuperSonic智能助理ID（华能集团专用）', 0, 10),
('supersonic_username', 'metric_admin', 'string', 'ai', 'SuperSonic登录用户名', 0, 11),
('supersonic_password', 'hn_metric_2026', 'string', 'ai', 'SuperSonic登录密码', 1, 12),
('dolphinscheduler_base_url', 'http://192.168.1.180:12345/dolphinscheduler', 'string', 'server', 'DolphinScheduler服务地址', 0, 6),
('dolphinscheduler_token', 'AES:encrypted_ds_token', 'string', 'server', 'DolphinScheduler API Token', 1, 7),
('dingtalk_webhook', 'https://oapi.dingtalk.com/robot/send?access_token=hn_test_token_2026', 'string', 'notification', '钉钉机器人Webhook地址', 1, 9),
('wecom_webhook', 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=hn_test_key_2026', 'string', 'notification', '企业微信机器人Webhook地址', 1, 10),
('ai_api_key', 'sk-hn-ai-api-key-2026', 'string', 'ai', 'AI API Key（华能集团专用）', 1, 1),
('ai_api_base_url', 'https://api.openai.com/v1', 'string', 'ai', 'AI API Base URL', 0, 2),
('ai_model', 'gpt-4', 'string', 'ai', '默认模型', 0, 3),
('company_name', '华能集团', 'string', 'basic', '公司名称', 0, 3),
('site_name', '华能集团指标中台', 'string', 'basic', '站点名称', 0, 1),
('site_description', '华能集团一站式能源指标管理与分析平台', 'string', 'basic', '站点描述', 0, 2);
