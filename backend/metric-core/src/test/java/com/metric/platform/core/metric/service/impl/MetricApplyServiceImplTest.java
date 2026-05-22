package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.approval.service.ApprovalService;
import com.metric.platform.core.metric.dto.MetricApplyDTO;
import com.metric.platform.infra.persistence.entity.ApprovalRequest;
import com.metric.platform.infra.persistence.entity.MetricApply;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.mapper.ApprovalRequestMapper;
import com.metric.platform.infra.persistence.mapper.MetricApplyMapper;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class MetricApplyServiceImplTest {

    @Mock
    private MetricApplyMapper metricApplyMapper;

    @Mock
    private MetricDefinitionMapper metricDefinitionMapper;

    @Mock
    private ApprovalRequestMapper approvalRequestMapper;

    @Mock
    private ApprovalService approvalService;

    @InjectMocks
    private MetricApplyServiceImpl metricApplyService;

    @Test
    void submitApply_success_returnsApplyId() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("total_revenue");
        metric.setMetricName("总收入");

        MetricApplyDTO.ApplyRequest request = new MetricApplyDTO.ApplyRequest();
        request.setMetricId(1L);
        request.setApplyReason("需要使用该指标");

        Mockito.when(metricDefinitionMapper.selectById(1L)).thenReturn(metric);
        Mockito.when(metricApplyMapper.insert(Mockito.any(MetricApply.class))).thenReturn(1);
        Mockito.when(approvalRequestMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        Long result = metricApplyService.submitApply(request, 10L, "testuser");

        Mockito.verify(metricApplyMapper).insert(Mockito.any(MetricApply.class));
        Mockito.verify(approvalService).create(Mockito.any(), Mockito.eq(10L), Mockito.eq("testuser"));
    }

    @Test
    void submitApply_metricNotFound_throws404() {
        MetricApplyDTO.ApplyRequest request = new MetricApplyDTO.ApplyRequest();
        request.setMetricId(999L);

        Mockito.when(metricDefinitionMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> metricApplyService.submitApply(request, 10L, "testuser"));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void listMyApplies_returnsPageResult() {
        MetricApply apply = new MetricApply();
        apply.setId(1L);
        apply.setMetricId(1L);
        apply.setApplicantId(10L);
        apply.setApplicantName("testuser");
        apply.setStatus("pending");
        apply.setApplyReason("需要使用");

        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("total_revenue");
        metric.setMetricName("总收入");

        Page<MetricApply> page = new Page<>(1, 10);
        page.setRecords(List.of(apply));
        page.setTotal(1);

        Mockito.when(metricApplyMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);
        Mockito.when(metricDefinitionMapper.selectById(1L)).thenReturn(metric);

        PageResult<MetricApplyDTO> result = metricApplyService.listMyApplies(10L, 1, 10);

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals("pending", result.getRecords().get(0).getStatus());
    }

    @Test
    void approve_success_updatesStatus() {
        MetricApply apply = new MetricApply();
        apply.setId(1L);
        apply.setStatus("pending");

        MetricApplyDTO.ApproveRequest request = new MetricApplyDTO.ApproveRequest();
        request.setApproverComment("同意");

        Mockito.when(metricApplyMapper.selectById(1L)).thenReturn(apply);
        Mockito.when(metricApplyMapper.updateById(Mockito.any(MetricApply.class))).thenReturn(1);

        metricApplyService.approve(1L, request, 100L, "approver");

        Mockito.verify(metricApplyMapper).updateById(Mockito.any(MetricApply.class));
    }

    @Test
    void approve_alreadyProcessed_throwsBusinessException() {
        MetricApply apply = new MetricApply();
        apply.setId(1L);
        apply.setStatus("approved");

        MetricApplyDTO.ApproveRequest request = new MetricApplyDTO.ApproveRequest();
        request.setApproverComment("同意");

        Mockito.when(metricApplyMapper.selectById(1L)).thenReturn(apply);

        Assertions.assertThrows(BusinessException.class,
                () -> metricApplyService.approve(1L, request, 100L, "approver"));
    }

    @Test
    void reject_success_updatesStatus() {
        MetricApply apply = new MetricApply();
        apply.setId(1L);
        apply.setStatus("pending");

        MetricApplyDTO.RejectRequest request = new MetricApplyDTO.RejectRequest();
        request.setRejectReason("不符合要求");

        Mockito.when(metricApplyMapper.selectById(1L)).thenReturn(apply);
        Mockito.when(metricApplyMapper.updateById(Mockito.any(MetricApply.class))).thenReturn(1);

        metricApplyService.reject(1L, request, 100L, "approver");

        Mockito.verify(metricApplyMapper).updateById(Mockito.any(MetricApply.class));
    }

    @Test
    void getById_notFound_throws404() {
        Mockito.when(metricApplyMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> metricApplyService.getById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }
}
