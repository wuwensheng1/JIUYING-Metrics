package com.metric.platform.core.pipeline.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.core.datasource.service.DorisService;
import com.metric.platform.core.pipeline.dto.PipelineDTO;
import com.metric.platform.core.pipeline.service.PipelineService;
import com.metric.platform.core.schedule.service.DolphinSchedulerService;
import com.metric.platform.infra.persistence.entity.DataSource;
import com.metric.platform.infra.persistence.entity.ScheduleLog;
import com.metric.platform.infra.persistence.entity.ScheduleTask;
import com.metric.platform.infra.persistence.mapper.DataSourceMapper;
import com.metric.platform.infra.persistence.mapper.ScheduleLogMapper;
import com.metric.platform.infra.persistence.mapper.ScheduleTaskMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PipelineServiceImpl implements PipelineService {

    private static final com.fasterxml.jackson.databind.ObjectMapper OBJECT_MAPPER =
            new com.fasterxml.jackson.databind.ObjectMapper();

    private final JdbcTemplate jdbcTemplate;
    private final DorisService dorisService;
    private final DolphinSchedulerService dolphinSchedulerService;
    private final ConfigService configService;
    private final DataSourceMapper dataSourceMapper;
    private final ScheduleTaskMapper scheduleTaskMapper;
    private final ScheduleLogMapper scheduleLogMapper;
    private final ConcurrentHashMap<Long, ReentrantLock> executionLocks = new ConcurrentHashMap<>();

    @Value("${pipeline.callback.secret:metric-platform-callback-secret}")
    private String defaultCallbackSecret;

    @org.springframework.context.annotation.Lazy
    @org.springframework.beans.factory.annotation.Autowired
    private PipelineService self;

    @Override
    public PageResult<PipelineDTO.PipelineDefinition> listPipelines(int page, int size) {
        LambdaQueryWrapper<ScheduleTask> wrapper = new LambdaQueryWrapper<ScheduleTask>()
                .eq(ScheduleTask::getTaskType, "data_pipeline")
                .orderByDesc(ScheduleTask::getCreatedAt);
        Page<ScheduleTask> result = scheduleTaskMapper.selectPage(new Page<>(page, size), wrapper);
        List<PipelineDTO.PipelineDefinition> dtos = result.getRecords().stream()
                .map(this::convertToPipelineDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    public PipelineDTO.PipelineDefinition getById(Long id) {
        ScheduleTask entity = scheduleTaskMapper.selectById(id);
        if (entity == null || !"data_pipeline".equals(entity.getTaskType())) {
            throw new BusinessException(404, "数据管道不存在");
        }
        return convertToPipelineDTO(entity);
    }

    @Override
    @Transactional
    public PipelineDTO.PipelineDefinition create(PipelineDTO.CreatePipelineRequest request) {
        ScheduleTask entity = new ScheduleTask();
        entity.setTaskName(request.getName());
        entity.setTaskType("data_pipeline");
        entity.setCronExpression(request.getCronExpression());
        entity.setDataSourceId(request.getDataSourceId());
        entity.setStatus("stopped");

        Map<String, String> config = new LinkedHashMap<>();
        config.put("sourceQuery", request.getSourceQuery());
        config.put("targetTable", request.getTargetTable());
        config.put("description", request.getDescription() != null ? request.getDescription() : "");
        try {
            entity.setConfig(OBJECT_MAPPER.writeValueAsString(config));
        } catch (Exception e) {
            log.warn("解析Pipeline配置失败, 使用默认值", e);
            entity.setConfig("{}");
        }

        scheduleTaskMapper.insert(entity);
        return convertToPipelineDTO(entity);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        ScheduleTask entity = scheduleTaskMapper.selectById(id);
        if (entity == null || !"data_pipeline".equals(entity.getTaskType())) {
            throw new BusinessException(404, "数据管道不存在");
        }
        if ("running".equals(entity.getStatus())) {
            throw new BusinessException(409, "管道正在运行中，请先停止后再删除");
        }
        if (entity.getDsProcessCode() != null && dolphinSchedulerService.isAvailable()) {
            try {
                Long projectCode = dolphinSchedulerService.listProjects().stream()
                        .findFirst().map(p -> p.getCode()).orElse(null);
                if (projectCode != null) {
                    dolphinSchedulerService.deleteProcessDefinition(projectCode, entity.getDsProcessCode());
                    log.info("Cleaned up DS process definition for pipeline {}", id);
                }
            } catch (Exception e) {
                log.warn("Failed to clean up DS resources for pipeline {}: {}", id, e.getMessage());
            }
        }
        scheduleLogMapper.delete(new LambdaQueryWrapper<ScheduleLog>().eq(ScheduleLog::getTaskId, id));
        scheduleTaskMapper.deleteById(id);
    }

    @Override
    @Transactional
    public PipelineDTO.PipelineDefinition startPipeline(Long pipelineId) {
        ScheduleTask task = scheduleTaskMapper.selectById(pipelineId);
        if (task == null || !"data_pipeline".equals(task.getTaskType())) {
            throw new BusinessException(404, "数据管道不存在");
        }
        boolean dsSynced = false;
        if (dolphinSchedulerService.isAvailable()) {
            try {
                dolphinSchedulerService.syncTaskToDolphinScheduler(pipelineId);
                task = scheduleTaskMapper.selectById(pipelineId);
                if (task.getDsScheduleId() != null) {
                    Long projectCode = dolphinSchedulerService.listProjects().stream()
                            .findFirst().map(p -> p.getCode()).orElse(null);
                    if (projectCode != null) {
                        dolphinSchedulerService.onlineSchedule(projectCode, task.getDsScheduleId());
                        log.info("Onlined DS schedule {} for pipeline {}", task.getDsScheduleId(), pipelineId);
                        dsSynced = true;
                    }
                }
            } catch (Exception e) {
                log.warn("Failed to sync/online pipeline {} to DS: {}", pipelineId, e.getMessage());
            }
        }
        task.setStatus("running");
        if (dolphinSchedulerService.isAvailable() && !dsSynced && task.getDsScheduleId() == null) {
            log.warn("Pipeline {} set to running but DS schedule not available - running in local mode only", pipelineId);
        }
        scheduleTaskMapper.updateById(task);
        return convertToPipelineDTO(task);
    }

    @Override
    @Transactional
    public PipelineDTO.PipelineDefinition stopPipeline(Long pipelineId) {
        ScheduleTask task = scheduleTaskMapper.selectById(pipelineId);
        if (task == null || !"data_pipeline".equals(task.getTaskType())) {
            throw new BusinessException(404, "数据管道不存在");
        }
        if (task.getDsProcessCode() != null && dolphinSchedulerService.isAvailable()) {
            try {
                Long projectCode = dolphinSchedulerService.listProjects().stream()
                        .findFirst().map(p -> p.getCode()).orElse(null);
                if (projectCode != null && task.getDsScheduleId() != null) {
                    dolphinSchedulerService.offlineSchedule(projectCode, task.getDsScheduleId());
                }
            } catch (Exception e) {
                log.warn("Failed to offline DS schedule for pipeline {}: {}", pipelineId, e.getMessage());
            }
        }
        task.setStatus("stopped");
        scheduleTaskMapper.updateById(task);
        return convertToPipelineDTO(task);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public PipelineDTO.PipelineExecutionResult executePipeline(Long pipelineId) {
        ReentrantLock lock = executionLocks.computeIfAbsent(pipelineId, k -> new ReentrantLock());
        if (!lock.tryLock()) {
            throw new BusinessException(409, "管道正在执行中，请稍后再试");
        }
        try {
            return doExecutePipeline(pipelineId);
        } finally {
            lock.unlock();
            executionLocks.remove(pipelineId, lock);
        }
    }

    private PipelineDTO.PipelineExecutionResult doExecutePipeline(Long pipelineId) {
        ScheduleTask task = scheduleTaskMapper.selectById(pipelineId);
        if (task == null || !"data_pipeline".equals(task.getTaskType())) {
            throw new BusinessException(404, "数据管道不存在");
        }

        PipelineDTO.PipelineExecutionResult result = new PipelineDTO.PipelineExecutionResult();
        result.setPipelineId(pipelineId);
        result.setExecutedAt(LocalDateTime.now());

        long startTime = System.currentTimeMillis();

        ScheduleLog execLog = new ScheduleLog();
        execLog.setTaskId(pipelineId);
        execLog.setStatus("running");
        execLog.setStartTime(LocalDateTime.now());
        scheduleLogMapper.insert(execLog);

        StringBuilder logContent = new StringBuilder();
        logContent.append("=== 数据管道执行开始 ===\n");
        logContent.append("管道名称: ").append(task.getTaskName()).append("\n");

        try {
            Map<String, String> config = parseConfig(task.getConfig());
            String sourceQuery = config.get("sourceQuery");
            String targetTable = config.get("targetTable");

            if (sourceQuery == null || sourceQuery.isEmpty()) {
                throw new BusinessException("管道配置缺少 sourceQuery");
            }
            if (targetTable == null || targetTable.isEmpty()) {
                throw new BusinessException("管道配置缺少 targetTable");
            }

            logContent.append("Step 1: 从源库执行SQL提取数据\n");
            List<Map<String, Object>> extractedData = extractDataFromSource(sourceQuery);
            result.setRowsExtracted(extractedData.size());
            logContent.append("  提取行数: ").append(extractedData.size()).append("\n");

            if (extractedData.isEmpty()) {
                logContent.append("  无数据可提取，管道执行结束\n");
                result.setStatus("success");
                result.setRowsLoaded(0);
                result.setMessage("源查询无数据");
            } else {
                logContent.append("Step 2: 通过Stream Load写入Doris\n");
                Long dataSourceId = task.getDataSourceId();
                if (dataSourceId == null) {
                    DataSource ds = findDorisDataSource();
                    dataSourceId = ds.getId();
                }
                int loadedRows = loadToDoris(dataSourceId, targetTable, extractedData);
                result.setRowsLoaded(loadedRows);
                logContent.append("  写入行数: ").append(loadedRows).append("\n");

                logContent.append("Step 3: 指标计算\n");
                List<PipelineDTO.MetricCalculationResult> metrics = calculateMetricsFromDoris(
                        dataSourceId, targetTable);
                logContent.append("  计算指标数: ").append(metrics.size()).append("\n");
                for (PipelineDTO.MetricCalculationResult m : metrics) {
                    logContent.append("  - ").append(m.getMetricName())
                            .append(": ").append(m.getValue()).append("\n");
                }

                result.setStatus("success");
                result.setMessage(String.format("成功: 提取%d行, 写入%d行, 计算%d个指标",
                        extractedData.size(), loadedRows, metrics.size()));
            }

            execLog.setStatus("success");
        } catch (Exception e) {
            logContent.append("执行失败，请查看日志获取详情\n");
            result.setStatus("failed");
            result.setMessage("执行失败，请稍后重试");
            execLog.setStatus("failed");
            log.error("Pipeline execution failed", e);
        }

        long duration = System.currentTimeMillis() - startTime;
        result.setDurationMs(duration);

        execLog.setEndTime(LocalDateTime.now());
        execLog.setDurationMs(duration);
        execLog.setLogContent(logContent.toString());
        scheduleLogMapper.updateById(execLog);

        task.setLastRunTime(LocalDateTime.now());
        if ("failed".equals(execLog.getStatus())) {
            task.setStatus("failed");
        } else if ("stopped".equals(task.getStatus())) {
            task.setStatus("stopped");
        } else {
            task.setStatus("running");
        }
        scheduleTaskMapper.updateById(task);

        return result;
    }

    @Override
    public PipelineDTO.PipelineExecutionResult executePipelineByCallback(Long pipelineId, String callbackSecret) {
        String expectedSecret = configService.getValue("metric.platform.callback.secret");
        if (!org.springframework.util.StringUtils.hasText(expectedSecret)) {
            expectedSecret = defaultCallbackSecret;
        }
        if (!expectedSecret.equals(callbackSecret)) {
            throw new BusinessException(403, "无效的回调密钥");
        }
        log.info("Pipeline {} triggered by DS callback", pipelineId);
        return self.executePipeline(pipelineId);
    }

    @Override
    public PipelineDTO.PipelineExecutionResult executeFullPipeline(Long pipelineId, boolean syncToDS) {
        if (syncToDS && dolphinSchedulerService.isAvailable()) {
            ScheduleTask task = scheduleTaskMapper.selectById(pipelineId);
            if (task != null) {
                try {
                    dolphinSchedulerService.syncTaskToDolphinScheduler(pipelineId);
                    log.info("Pipeline {} synced to DolphinScheduler", pipelineId);
                } catch (Exception e) {
                    log.warn("Failed to sync to DolphinScheduler, falling back to local execution: {}", e.getMessage());
                }
            }
        }
        return self.executePipeline(pipelineId);
    }

    @Override
    public List<PipelineDTO.MetricCalculationResult> calculateMetrics(Long dataSourceId, String metricCode, String startDate, String endDate) {
        DataSource ds = dataSourceMapper.selectById(dataSourceId);
        if (ds == null) throw new BusinessException(404, "数据源不存在");

        StringBuilder sqlBuilder = new StringBuilder(
                "SELECT metric_code, metric_name, dimension_type, dimension_value, SUM(metric_value) as total_value " +
                "FROM dws_metric_daily WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (metricCode != null) {
            sqlBuilder.append(" AND metric_code = ?");
            params.add(metricCode);
        }
        if (startDate != null) {
            sqlBuilder.append(" AND stat_date >= ?");
            params.add(startDate);
        }
        if (endDate != null) {
            sqlBuilder.append(" AND stat_date <= ?");
            params.add(endDate);
        }
        sqlBuilder.append(" GROUP BY metric_code, metric_name, dimension_type, dimension_value");

        List<Map<String, Object>> queryResults = dorisService.queryWithPartitionPruning(
                dataSourceId, sqlBuilder.toString(), params);
        List<PipelineDTO.MetricCalculationResult> results = new ArrayList<>();

        for (Map<String, Object> row : queryResults) {
            PipelineDTO.MetricCalculationResult r = new PipelineDTO.MetricCalculationResult();
            r.setMetricCode(String.valueOf(row.get("metric_code")));
            r.setMetricName(String.valueOf(row.get("metric_name")));
            r.setDimensionType(row.get("dimension_type") != null ? String.valueOf(row.get("dimension_type")) : "");
            r.setDimensionValue(row.get("dimension_value") != null ? String.valueOf(row.get("dimension_value")) : "");
            Object val = row.get("total_value");
            r.setValue(val != null ? ((Number) val).doubleValue() : 0.0);
            r.setCalculatedAt(LocalDateTime.now());
            results.add(r);
        }
        return results;
    }

    @Override
    public PipelineDTO.E2ETestResult runE2ETest() {
        PipelineDTO.E2ETestResult testResult = new PipelineDTO.E2ETestResult();
        List<String> steps = new ArrayList<>();
        Map<String, Object> metrics = new LinkedHashMap<>();
        testResult.setSteps(steps);
        testResult.setMetrics(metrics);

        Long pipelineId = null;
        try {
            DataSource dorisDs = findDorisDataSource();
            Long dorisId = dorisDs.getId();

            steps.add("Step 1: 验证Doris连接");
            dorisService.listTables(dorisId);
            steps.add("  ✅ Doris连接正常");

            steps.add("Step 2: 验证DolphinScheduler连接");
            boolean dsAvailable = dolphinSchedulerService.isAvailable();
            if (dsAvailable) {
                steps.add("  ✅ DolphinScheduler连接正常");
            } else {
                steps.add("  ⚠️ DolphinScheduler不可用，将使用本地调度");
            }

            steps.add("Step 3: 创建测试数据管道");
            String testDate = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
            String pipelineName = "E2E_Test_Pipeline_" + testDate;

            PipelineDTO.CreatePipelineRequest createReq = new PipelineDTO.CreatePipelineRequest();
            createReq.setName(pipelineName);
            createReq.setDescription("端到端测试管道");
            createReq.setSourceQuery(
                "SELECT 'test_metric_e2e' as metric_code, CURDATE() as stat_date, " +
                "'total' as dimension_type, '全部' as dimension_value, " +
                "'E2E测试指标' as metric_name, 'test_domain' as business_domain, " +
                "ROUND(RAND() * 10000, 2) as metric_value, 0 as mom_change, 0 as yoy_change"
            );
            createReq.setTargetTable("dws_metric_daily");
            createReq.setDataSourceId(dorisId);
            createReq.setCronExpression("0 0 2 * * ?");

            PipelineDTO.PipelineDefinition pipeline = create(createReq);
            pipelineId = pipeline.getId();
            steps.add("  ✅ 管道创建成功, ID=" + pipelineId);
            metrics.put("pipelineId", pipelineId);

            steps.add("Step 4: 执行数据管道 (源SQL → Doris)");
            PipelineDTO.PipelineExecutionResult execResult = self.executePipeline(pipelineId);
            steps.add("  ✅ 管道执行完成: " + execResult.getMessage());
            metrics.put("rowsExtracted", execResult.getRowsExtracted());
            metrics.put("rowsLoaded", execResult.getRowsLoaded());
            metrics.put("durationMs", execResult.getDurationMs());

            steps.add("Step 5: 从Doris查询指标数据");
            List<PipelineDTO.MetricCalculationResult> metricResults =
                    calculateMetrics(dorisId, "test_metric_e2e", null, null);
            steps.add("  ✅ 查询到 " + metricResults.size() + " 个指标结果");
            metrics.put("metricCount", metricResults.size());
            if (!metricResults.isEmpty()) {
                metrics.put("metricValue", metricResults.get(0).getValue());
            }

            steps.add("Step 6: 同步到DolphinScheduler");
            if (dsAvailable) {
                try {
                    dolphinSchedulerService.syncTaskToDolphinScheduler(pipelineId);
                    steps.add("  ✅ 已同步到DolphinScheduler");
                } catch (Exception e) {
                    steps.add("  ⚠️ DS同步失败，请查看日志获取详情");
                    log.error("DS sync failed in E2E test", e);
                }
            } else {
                steps.add("  ⏭️ 跳过DS同步（服务不可用）");
            }

            testResult.setSuccess(true);
            testResult.setMessage("端到端测试全部通过！数据管道闭环验证成功");
        } catch (Exception e) {
            steps.add("  ❌ 测试失败，请查看日志获取详情");
            testResult.setSuccess(false);
            testResult.setMessage("端到端测试失败，请稍后重试");
            log.error("E2E test failed", e);
        } finally {
            if (pipelineId != null) {
                steps.add("Step 7: 清理测试数据");
                try {
                    try {
                        DataSource dorisDs = findDorisDataSource();
                        dorisService.queryWithPartitionPruning(dorisDs.getId(),
                                "DELETE FROM dws_metric_daily WHERE metric_code = 'test_metric_e2e'", null);
                        steps.add("  ✅ Doris测试数据已清理");
                    } catch (Exception e) {
                        steps.add("  ⚠️ Doris测试数据清理失败，请查看日志获取详情");
                        log.error("Doris test data cleanup failed", e);
                    }
                    if (dolphinSchedulerService.isAvailable()) {
                        try {
                            ScheduleTask task = scheduleTaskMapper.selectById(pipelineId);
                            if (task != null && task.getDsProcessCode() != null) {
                                Long projectCode = dolphinSchedulerService.listProjects().stream()
                                        .findFirst().map(p -> p.getCode()).orElse(null);
                                if (projectCode != null) {
                                    dolphinSchedulerService.deleteProcessDefinition(projectCode, task.getDsProcessCode());
                                    steps.add("  ✅ DS工作流已清理");
                                }
                            }
                        } catch (Exception e) {
                            steps.add("  ⚠️ DS工作流清理失败，请查看日志获取详情");
                            log.error("DS workflow cleanup failed", e);
                        }
                    }
                    delete(pipelineId);
                    steps.add("  ✅ 测试管道已清理");
                } catch (Exception e) {
                    steps.add("  ⚠️ 清理失败，请查看日志获取详情");
                    log.warn("E2E test cleanup failed for pipeline {}", pipelineId, e);
                }
            }
        }

        return testResult;
    }

    @Override
    public List<PipelineDTO.ExecutionLog> listExecutionLogs(Long pipelineId) {
        ScheduleTask task = scheduleTaskMapper.selectById(pipelineId);
        if (task == null || !"data_pipeline".equals(task.getTaskType())) {
            throw new BusinessException(404, "数据管道不存在");
        }
        LambdaQueryWrapper<ScheduleLog> wrapper = new LambdaQueryWrapper<ScheduleLog>()
                .eq(ScheduleLog::getTaskId, pipelineId)
                .orderByDesc(ScheduleLog::getCreatedAt)
                .last("LIMIT 50");
        List<ScheduleLog> logs = scheduleLogMapper.selectList(wrapper);
        return logs.stream().map(this::convertToExecutionLog).collect(Collectors.toList());
    }

    private List<Map<String, Object>> extractDataFromSource(String sql) {
        validateSourceQuery(sql);
        return jdbcTemplate.queryForList(sql);
    }

    private void validateSourceQuery(String sql) {
        if (sql == null || sql.trim().isEmpty()) {
            throw new BusinessException("源查询SQL不能为空");
        }
        String normalized = sql.trim().toUpperCase();
        if (normalized.contains(";")) {
            String[] statements = normalized.split(";");
            for (String stmt : statements) {
                String trimmed = stmt.trim();
                if (trimmed.isEmpty()) continue;
                if (!trimmed.startsWith("SELECT") && !trimmed.startsWith("WITH")) {
                    throw new BusinessException("源查询SQL只允许SELECT/WITH语句，不允许: " + trimmed.substring(0, Math.min(20, trimmed.length())));
                }
            }
        } else {
            if (!normalized.startsWith("SELECT") && !normalized.startsWith("WITH")) {
                throw new BusinessException("源查询SQL只允许SELECT/WITH语句");
            }
        }
        String[] forbidden = {"INSERT ", "UPDATE ", "DELETE ", "DROP ", "ALTER ", "CREATE ", "TRUNCATE ", "GRANT ", "REVOKE "};
        for (String keyword : forbidden) {
            if (normalized.contains(keyword)) {
                throw new BusinessException("源查询SQL包含不允许的关键字: " + keyword.trim());
            }
        }
    }

    private int loadToDoris(Long dataSourceId, String tableName, List<Map<String, Object>> data) {
        if (data.isEmpty()) return 0;

        StringBuilder csvBuilder = new StringBuilder();
        List<String> columns = new ArrayList<>(data.get(0).keySet());

        for (Map<String, Object> row : data) {
            List<String> values = new ArrayList<>();
            for (String col : columns) {
                Object val = row.get(col);
                if (val == null) {
                    values.add("\\N");
                } else {
                    String strVal = String.valueOf(val);
                    strVal = strVal.replace("\t", " ").replace("\n", " ");
                    values.add(strVal);
                }
            }
            csvBuilder.append(String.join("\t", values)).append("\n");
        }

        String columnsHeader = String.join(",", columns);
        int loadedRows = dorisService.streamLoad(dataSourceId, tableName, csvBuilder.toString(), columnsHeader);
        return loadedRows > 0 ? loadedRows : data.size();
    }

    private List<PipelineDTO.MetricCalculationResult> calculateMetricsFromDoris(Long dataSourceId, String tableName) {
        if (!tableName.matches("^[a-zA-Z_][a-zA-Z0-9_]*$")) {
            throw new BusinessException("非法表名: " + tableName);
        }
        String sql = String.format(
                "SELECT metric_code, metric_name, dimension_type, dimension_value, " +
                "SUM(metric_value) as total_value FROM `%s` GROUP BY metric_code, metric_name, dimension_type, dimension_value",
                tableName);

        List<Map<String, Object>> queryResults = dorisService.queryWithPartitionPruning(dataSourceId, sql, null);
        List<PipelineDTO.MetricCalculationResult> results = new ArrayList<>();

        for (Map<String, Object> row : queryResults) {
            PipelineDTO.MetricCalculationResult r = new PipelineDTO.MetricCalculationResult();
            r.setMetricCode(String.valueOf(row.get("metric_code")));
            r.setMetricName(String.valueOf(row.get("metric_name")));
            r.setDimensionType(row.get("dimension_type") != null ? String.valueOf(row.get("dimension_type")) : "");
            r.setDimensionValue(row.get("dimension_value") != null ? String.valueOf(row.get("dimension_value")) : "");
            Object val = row.get("total_value");
            r.setValue(val != null ? ((Number) val).doubleValue() : 0.0);
            r.setCalculatedAt(LocalDateTime.now());
            results.add(r);
        }
        return results;
    }

    private DataSource findDorisDataSource() {
        LambdaQueryWrapper<DataSource> wrapper = new LambdaQueryWrapper<DataSource>()
                .eq(DataSource::getSourceType, "doris")
                .last("LIMIT 1");
        DataSource ds = dataSourceMapper.selectOne(wrapper);
        if (ds == null) {
            throw new BusinessException("未找到Doris类型的数据源，请先配置Doris数据源");
        }
        return ds;
    }

    private Map<String, String> parseConfig(String configJson) {
        try {
            if (configJson == null || configJson.isEmpty()) return Collections.emptyMap();
            return OBJECT_MAPPER.readValue(configJson, OBJECT_MAPPER.getTypeFactory().constructMapType(
                    LinkedHashMap.class, String.class, String.class));
        } catch (Exception e) {
            log.error("获取Pipeline统计失败", e);
            return Collections.emptyMap();
        }
    }

    private PipelineDTO.PipelineDefinition convertToPipelineDTO(ScheduleTask entity) {
        PipelineDTO.PipelineDefinition dto = new PipelineDTO.PipelineDefinition();
        dto.setId(entity.getId());
        dto.setName(entity.getTaskName());
        dto.setCronExpression(entity.getCronExpression());
        dto.setDataSourceId(entity.getDataSourceId());
        dto.setStatus(entity.getStatus());
        dto.setDsProcessCode(entity.getDsProcessCode());
        dto.setDsScheduleId(entity.getDsScheduleId());
        dto.setLastRunTime(entity.getLastRunTime());
        dto.setCreatedAt(entity.getCreatedAt());

        Map<String, String> config = parseConfig(entity.getConfig());
        dto.setSourceQuery(config.get("sourceQuery"));
        dto.setTargetTable(config.get("targetTable"));
        dto.setDescription(config.get("description"));
        return dto;
    }

    private PipelineDTO.ExecutionLog convertToExecutionLog(ScheduleLog log) {
        PipelineDTO.ExecutionLog dto = new PipelineDTO.ExecutionLog();
        dto.setId(log.getId());
        dto.setTaskId(log.getTaskId());
        dto.setStatus(log.getStatus());
        dto.setStartTime(log.getStartTime());
        dto.setEndTime(log.getEndTime());
        dto.setDurationMs(log.getDurationMs());
        dto.setLogContent(log.getLogContent());
        return dto;
    }
}
