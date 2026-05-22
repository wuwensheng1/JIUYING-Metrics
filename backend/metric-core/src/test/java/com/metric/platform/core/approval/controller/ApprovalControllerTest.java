package com.metric.platform.core.approval.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.config.JwtAuthenticationFilter;
import com.metric.platform.common.config.RateLimitFilter;
import com.metric.platform.common.config.SecurityConfig;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.service.RedisService;
import com.metric.platform.core.approval.dto.ApprovalDTO;
import com.metric.platform.core.approval.service.ApprovalService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
    controllers = ApprovalController.class,
    excludeAutoConfiguration = SecurityAutoConfiguration.class,
    excludeFilters = @ComponentScan.Filter(
        type = FilterType.ASSIGNABLE_TYPE,
        classes = {SecurityConfig.class, JwtAuthenticationFilter.class, RateLimitFilter.class}
    )
)
@AutoConfigureMockMvc(addFilters = false)
class ApprovalControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ApprovalService approvalService;

    @MockBean
    private RedisService redisService;

    @Autowired
    private ObjectMapper objectMapper;

    private void setupSecurityContext() {
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
            "testuser", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
        auth.setDetails(1L);
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    private void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void listPending_returnsPaginatedResults() throws Exception {
        ApprovalDTO dto = new ApprovalDTO();
        dto.setId(1L);
        dto.setTitle("指标审批");
        dto.setStatus("PENDING");

        PageResult<ApprovalDTO> pageResult = new PageResult<>(
            Collections.singletonList(dto), 1L, 1, 20);

        when(approvalService.listPending(1, 20)).thenReturn(pageResult);

        mockMvc.perform(get("/approvals/pending")
                .param("page", "1")
                .param("size", "20"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.records").isArray())
            .andExpect(jsonPath("$.data.records[0].id").value(1));
    }

    @Test
    void listMyApplications_returnsPaginatedResults() throws Exception {
        setupSecurityContext();
        try {
            ApprovalDTO dto = new ApprovalDTO();
            dto.setId(1L);
            dto.setTitle("我的申请");
            dto.setStatus("PENDING");

            PageResult<ApprovalDTO> pageResult = new PageResult<>(
                Collections.singletonList(dto), 1L, 1, 20);

            when(approvalService.listByApplicant(1L, 1, 20)).thenReturn(pageResult);

            mockMvc.perform(get("/approvals/my")
                    .param("page", "1")
                    .param("size", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.records").isArray());
        } finally {
            clearSecurityContext();
        }
    }

    @Test
    void get_existingId_returnsApproval() throws Exception {
        ApprovalDTO dto = new ApprovalDTO();
        dto.setId(1L);
        dto.setTitle("指标审批");
        dto.setStatus("PENDING");

        when(approvalService.getById(1L)).thenReturn(dto);

        mockMvc.perform(get("/approvals/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.id").value(1))
            .andExpect(jsonPath("$.data.title").value("指标审批"));
    }

    @Test
    void create_validData_returns200() throws Exception {
        setupSecurityContext();
        try {
            doNothing().when(approvalService).create(any(ApprovalDTO.CreateRequest.class), anyLong(), anyString());

            ApprovalDTO.CreateRequest request = new ApprovalDTO.CreateRequest();
            request.setTitle("新审批申请");
            request.setType("METRIC_CREATE");
            request.setMetricId(10L);
            request.setContent("申请内容");

            mockMvc.perform(post("/approvals")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
        } finally {
            clearSecurityContext();
        }
    }

    @Test
    void approve_validData_returns200() throws Exception {
        setupSecurityContext();
        try {
            doNothing().when(approvalService).approve(anyLong(), anyLong(), anyString(), any(ApprovalDTO.ApproveRequest.class));

            ApprovalDTO.ApproveRequest request = new ApprovalDTO.ApproveRequest();
            request.setApproved(true);
            request.setComment("同意");

            mockMvc.perform(put("/approvals/1/approve")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
        } finally {
            clearSecurityContext();
        }
    }

    @Test
    void cancel_existingId_returns200() throws Exception {
        setupSecurityContext();
        try {
            doNothing().when(approvalService).cancel(1L, 1L);

            mockMvc.perform(put("/approvals/1/cancel"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
        } finally {
            clearSecurityContext();
        }
    }

    @Test
    void listToApprove_returnsPaginatedResults() throws Exception {
        setupSecurityContext();
        try {
            ApprovalDTO dto = new ApprovalDTO();
            dto.setId(1L);
            dto.setTitle("待我审批");

            PageResult<ApprovalDTO> pageResult = new PageResult<>(
                Collections.singletonList(dto), 1L, 1, 20);

            when(approvalService.listByApprover(1L, 1, 20)).thenReturn(pageResult);

            mockMvc.perform(get("/approvals/to-approve")
                    .param("page", "1")
                    .param("size", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.records").isArray());
        } finally {
            clearSecurityContext();
        }
    }

    @Test
    void getApprovalFlow_existingId_returnsFlow() throws Exception {
        ApprovalDTO.ApprovalFlow flow = new ApprovalDTO.ApprovalFlow();
        flow.setApprovalId(1L);
        flow.setCurrentLevel(1);
        flow.setTotalLevels(3);
        flow.setStatus("PENDING");

        when(approvalService.getApprovalFlow(1L)).thenReturn(flow);

        mockMvc.perform(get("/approvals/1/flow"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.approvalId").value(1))
            .andExpect(jsonPath("$.data.totalLevels").value(3));
    }

    @Test
    void escalate_validData_returns200() throws Exception {
        setupSecurityContext();
        try {
            doNothing().when(approvalService).escalate(anyLong(), anyLong(), any(ApprovalDTO.EscalateRequest.class));

            ApprovalDTO.EscalateRequest request = new ApprovalDTO.EscalateRequest();
            request.setReason("需要更高级别审批");
            request.setEscalateToUserId(5L);

            mockMvc.perform(put("/approvals/1/escalate")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
        } finally {
            clearSecurityContext();
        }
    }

    @Test
    void getStatistics_returnsStats() throws Exception {
        Map<String, Object> stats = new HashMap<>();
        stats.put("total", 100);
        stats.put("pendingCount", 20);
        stats.put("approvedCount", 70);
        stats.put("rejectedCount", 10);

        when(approvalService.getApprovalStatistics()).thenReturn(stats);

        mockMvc.perform(get("/approvals/statistics"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.total").value(100))
            .andExpect(jsonPath("$.data.pendingCount").value(20));
    }
}
