package com.metric.platform.core.metric.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.config.JwtAuthenticationFilter;
import com.metric.platform.common.config.RateLimitFilter;
import com.metric.platform.common.config.SecurityConfig;
import com.metric.platform.common.service.RedisService;
import com.metric.platform.core.metric.dto.OrganizationDTO;
import com.metric.platform.core.metric.service.ImportExportService;
import com.metric.platform.core.metric.service.OrganizationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Arrays;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
    controllers = OrganizationController.class,
    excludeAutoConfiguration = SecurityAutoConfiguration.class,
    excludeFilters = @ComponentScan.Filter(
        type = FilterType.ASSIGNABLE_TYPE,
        classes = {SecurityConfig.class, JwtAuthenticationFilter.class, RateLimitFilter.class}
    )
)
@AutoConfigureMockMvc(addFilters = false)
class OrganizationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private OrganizationService organizationService;

    @MockBean
    private ImportExportService importExportService;

    @MockBean
    private RedisService redisService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void listOrganizations_returnsList() throws Exception {
        OrganizationDTO org1 = new OrganizationDTO();
        org1.setId(1L);
        org1.setOrgCode("ORG001");
        org1.setOrgName("总部");

        OrganizationDTO org2 = new OrganizationDTO();
        org2.setId(2L);
        org2.setOrgCode("ORG002");
        org2.setOrgName("分公司");

        when(organizationService.listOrganizations()).thenReturn(Arrays.asList(org1, org2));

        mockMvc.perform(get("/organization"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data").isArray())
            .andExpect(jsonPath("$.data.length()").value(2))
            .andExpect(jsonPath("$.data[0].orgCode").value("ORG001"));
    }

    @Test
    void createOrganization_validData_returns200() throws Exception {
        doNothing().when(organizationService).createOrganization(any(OrganizationDTO.CreateRequest.class));

        OrganizationDTO.CreateRequest request = new OrganizationDTO.CreateRequest();
        request.setOrgCode("ORG003");
        request.setOrgName("新组织");

        mockMvc.perform(post("/organization")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }
}
