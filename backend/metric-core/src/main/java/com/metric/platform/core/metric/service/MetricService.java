package com.metric.platform.core.metric.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.metric.dto.MetricBriefDTO;
import com.metric.platform.core.metric.dto.MetricDTO;
import com.metric.platform.core.metric.dto.MetricRatingDTO;

import java.util.List;

public interface MetricService {
    PageResult<MetricDTO> listMetrics(MetricDTO.QueryRequest request);
    MetricDTO getMetricById(Long id);
    void createMetric(MetricDTO.CreateRequest request);
    void updateMetric(Long id, MetricDTO.UpdateRequest request);
    void deleteMetric(Long id);
    void batchClassify(MetricDTO.BatchClassifyRequest request);
    void batchTag(MetricDTO.BatchTagRequest request);
    void batchDelete(List<Long> ids);
    void updateLifecycle(Long id, MetricDTO.LifecycleRequest request);
    void incrementViewCount(Long id);
    void incrementSubscribeCount(Long id);
    List<MetricBriefDTO> getHotMetrics(int topN);
    MetricRatingDTO submitRating(Long metricId, Long userId, String username, MetricRatingDTO.SubmitRequest request);
    List<MetricRatingDTO> getMyRatings(Long userId);
}
