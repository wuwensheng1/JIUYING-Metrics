package com.metric.platform.core.pipeline.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.pipeline.dto.PipelineDTO;

public interface PipelineService {
    PageResult<PipelineDTO.PipelineDefinition> listPipelines(int page, int size);
    PipelineDTO.PipelineDefinition getById(Long id);
    PipelineDTO.PipelineDefinition create(PipelineDTO.CreatePipelineRequest request);
    void delete(Long id);
    PipelineDTO.PipelineDefinition startPipeline(Long pipelineId);
    PipelineDTO.PipelineDefinition stopPipeline(Long pipelineId);
    PipelineDTO.PipelineExecutionResult executePipeline(Long pipelineId);
    PipelineDTO.PipelineExecutionResult executePipelineByCallback(Long pipelineId, String callbackSecret);
    PipelineDTO.PipelineExecutionResult executeFullPipeline(Long pipelineId, boolean syncToDS);
    java.util.List<PipelineDTO.MetricCalculationResult> calculateMetrics(Long dataSourceId, String metricCode, String startDate, String endDate);
    PipelineDTO.E2ETestResult runE2ETest();
    java.util.List<PipelineDTO.ExecutionLog> listExecutionLogs(Long pipelineId);
}
