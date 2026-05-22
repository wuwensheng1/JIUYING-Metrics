package com.metric.platform.core.dashboard.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.config.JwtAuthenticationFilter;
import com.metric.platform.common.config.RateLimitFilter;
import com.metric.platform.common.config.SecurityConfig;
import com.metric.platform.common.service.RedisService;
import com.metric.platform.core.dashboard.dto.DashboardDTO;
import com.metric.platform.core.dashboard.service.DashboardService;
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

import java.util.Arrays;
import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
    controllers = DashboardController.class,
    excludeAutoConfiguration = SecurityAutoConfiguration.class,
    excludeFilters = @ComponentScan.Filter(
        type = FilterType.ASSIGNABLE_TYPE,
        classes = {SecurityConfig.class, JwtAuthenticationFilter.class, RateLimitFilter.class}
    )
)
@AutoConfigureMockMvc(addFilters = false)
class DashboardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private DashboardService dashboardService;

    @MockBean
    private RedisService redisService;

    @Autowired
    private ObjectMapper objectMapper;

    private void setupSecurityContext() {
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
            "testuser", null, java.util.List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
        auth.setDetails(1L);
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    private void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void listByUser_returnsDashboardList() throws Exception {
        setupSecurityContext();
        try {
            DashboardDTO dto1 = new DashboardDTO();
            dto1.setId(1L);
            dto1.setName("质量看板");
            dto1.setUserId(1L);

            DashboardDTO dto2 = new DashboardDTO();
            dto2.setId(2L);
            dto2.setName("运营看板");
            dto2.setUserId(1L);

            when(dashboardService.listByUser(1L)).thenReturn(Arrays.asList(dto1, dto2));

            mockMvc.perform(get("/dashboard/list"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].name").value("质量看板"));
        } finally {
            clearSecurityContext();
        }
    }

    @Test
    void getById_existingId_returnsDashboard() throws Exception {
        DashboardDTO dto = new DashboardDTO();
        dto.setId(1L);
        dto.setName("质量看板");
        dto.setLayout("{\"columns\":2}");

        when(dashboardService.getById(1L)).thenReturn(dto);

        mockMvc.perform(get("/dashboard/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.id").value(1))
            .andExpect(jsonPath("$.data.name").value("质量看板"));
    }

    @Test
    void create_validData_returnsId() throws Exception {
        when(dashboardService.create(any(DashboardDTO.DashboardRequest.class))).thenReturn(1L);

        DashboardDTO.DashboardRequest request = new DashboardDTO.DashboardRequest();
        request.setName("新看板");
        request.setLayout("{\"columns\":3}");

        mockMvc.perform(post("/dashboard")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data").value(1));
    }

    @Test
    void updateLayout_validData_returns200() throws Exception {
        doNothing().when(dashboardService).updateLayout(1L, "{\"columns\":4}");

        mockMvc.perform(put("/dashboard/1/layout")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"columns\":4}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void updateCards_validData_returns200() throws Exception {
        doNothing().when(dashboardService).updateCards(1L, "[{\"cardId\":\"c1\"}]");

        mockMvc.perform(put("/dashboard/1/cards")
                .contentType(MediaType.APPLICATION_JSON)
                .content("[{\"cardId\":\"c1\"}]"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void delete_existingId_returns200() throws Exception {
        doNothing().when(dashboardService).delete(1L);

        mockMvc.perform(delete("/dashboard/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }
}
