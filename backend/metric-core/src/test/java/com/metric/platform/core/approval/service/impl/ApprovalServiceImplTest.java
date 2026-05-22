package com.metric.platform.core.approval.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.approval.dto.ApprovalDTO;
import com.metric.platform.infra.persistence.entity.ApprovalRequest;
import com.metric.platform.infra.persistence.mapper.ApprovalRequestMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class ApprovalServiceImplTest {

    @Mock
    private ApprovalRequestMapper approvalMapper;

    @InjectMocks
    private ApprovalServiceImpl approvalService;

    @Test
    void listPending_returnsPendingApprovals() {
        ApprovalRequest request1 = new ApprovalRequest();
        request1.setId(1L);
        request1.setTitle("申请1");
        request1.setStatus("pending");
        request1.setApplicantId(10L);
        request1.setApplicantName("user1");

        ApprovalRequest request2 = new ApprovalRequest();
        request2.setId(2L);
        request2.setTitle("申请2");
        request2.setStatus("pending");
        request2.setApplicantId(11L);
        request2.setApplicantName("user2");

        Page<ApprovalRequest> page = new Page<>(1, 20);
        page.setRecords(List.of(request1, request2));
        page.setTotal(2);

        Mockito.when(approvalMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<ApprovalDTO> result = approvalService.listPending(1, 20);

        Assertions.assertEquals(2, result.getTotal());
        Assertions.assertEquals(2, result.getRecords().size());
        Assertions.assertEquals("pending", result.getRecords().get(0).getStatus());
    }

    @Test
    void approve_success_approvesRequest() {
        ApprovalRequest entity = new ApprovalRequest();
        entity.setId(1L);
        entity.setStatus("pending");

        ApprovalDTO.ApproveRequest request = new ApprovalDTO.ApproveRequest();
        request.setApproved(true);
        request.setComment("Approved");

        Mockito.when(approvalMapper.selectById(1L)).thenReturn(entity);
        Mockito.when(approvalMapper.updateById(Mockito.any(ApprovalRequest.class))).thenReturn(1);

        approvalService.approve(1L, 100L, "approver1", request);

        Mockito.verify(approvalMapper).updateById(Mockito.any(ApprovalRequest.class));
    }

    @Test
    void approve_success_rejectsRequest() {
        ApprovalRequest entity = new ApprovalRequest();
        entity.setId(1L);
        entity.setStatus("pending");

        ApprovalDTO.ApproveRequest request = new ApprovalDTO.ApproveRequest();
        request.setApproved(false);
        request.setComment("Rejected");

        Mockito.when(approvalMapper.selectById(1L)).thenReturn(entity);
        Mockito.when(approvalMapper.updateById(Mockito.any(ApprovalRequest.class))).thenReturn(1);

        approvalService.approve(1L, 100L, "approver1", request);

        Mockito.verify(approvalMapper).updateById(Mockito.any(ApprovalRequest.class));
    }

    @Test
    void approve_alreadyProcessed_throwsBusinessException() {
        ApprovalRequest entity = new ApprovalRequest();
        entity.setId(1L);
        entity.setStatus("approved");

        ApprovalDTO.ApproveRequest request = new ApprovalDTO.ApproveRequest();
        request.setApproved(true);
        request.setComment("OK");

        Mockito.when(approvalMapper.selectById(1L)).thenReturn(entity);

        Assertions.assertThrows(BusinessException.class,
                () -> approvalService.approve(1L, 100L, "approver1", request));
    }

    @Test
    void approve_notFound_throws404() {
        ApprovalDTO.ApproveRequest request = new ApprovalDTO.ApproveRequest();
        request.setApproved(true);
        request.setComment("OK");

        Mockito.when(approvalMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> approvalService.approve(999L, 100L, "approver1", request));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void cancel_success_cancelsRequest() {
        ApprovalRequest entity = new ApprovalRequest();
        entity.setId(1L);
        entity.setStatus("pending");
        entity.setApplicantId(10L);

        Mockito.when(approvalMapper.selectById(1L)).thenReturn(entity);
        Mockito.when(approvalMapper.updateById(Mockito.any(ApprovalRequest.class))).thenReturn(1);

        approvalService.cancel(1L, 10L);

        Mockito.verify(approvalMapper).updateById(Mockito.any(ApprovalRequest.class));
    }

    @Test
    void cancel_notOwnApplication_throwsBusinessException() {
        ApprovalRequest entity = new ApprovalRequest();
        entity.setId(1L);
        entity.setStatus("pending");
        entity.setApplicantId(10L);

        Mockito.when(approvalMapper.selectById(1L)).thenReturn(entity);

        Assertions.assertThrows(BusinessException.class,
                () -> approvalService.cancel(1L, 999L));
    }

    @Test
    void cancel_alreadyProcessed_throwsBusinessException() {
        ApprovalRequest entity = new ApprovalRequest();
        entity.setId(1L);
        entity.setStatus("approved");
        entity.setApplicantId(10L);

        Mockito.when(approvalMapper.selectById(1L)).thenReturn(entity);

        Assertions.assertThrows(BusinessException.class,
                () -> approvalService.cancel(1L, 10L));
    }

    @Test
    void create_success_insertsApprovalRequest() {
        ApprovalDTO.CreateRequest request = new ApprovalDTO.CreateRequest();
        request.setTitle("New Approval");
        request.setType("metric_create");
        request.setMetricId(5L);
        request.setContent("Please approve");
        request.setReason("Need access");

        Mockito.when(approvalMapper.insert(Mockito.any(ApprovalRequest.class))).thenReturn(1);

        approvalService.create(request, 10L, "applicant1");

        Mockito.verify(approvalMapper).insert(Mockito.any(ApprovalRequest.class));
    }
}
