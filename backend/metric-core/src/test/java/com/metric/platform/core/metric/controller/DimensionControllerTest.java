package com.metric.platform.core.metric.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.config.JwtAuthenticationFilter;
import com.metric.platform.common.config.RateLimitFilter;
import com.metric.platform.common.config.SecurityConfig;
import com.metric.platform.common.service.RedisService;
import com.metric.platform.core.metric.dto.DimensionDTO;
import com.metric.platform.core.metric.service.DimensionService;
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
import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
    controllers = DimensionController.class,
    excludeAutoConfiguration = SecurityAutoConfiguration.class,
    excludeFilters = @ComponentScan.Filter(
        type = FilterType.ASSIGNABLE_TYPE,
        classes = {SecurityConfig.class, JwtAuthenticationFilter.class, RateLimitFilter.class}
    )
)
@AutoConfigureMockMvc(addFilters = false)
class DimensionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private DimensionService dimensionService;

    @MockBean
    private RedisService redisService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void tree_returnsTreeStructure() throws Exception {
        DimensionDTO parent = new DimensionDTO();
        parent.setId(1L);
        parent.setDimensionCode("DIM001");
        parent.setDimensionName("技术维度");

        DimensionDTO child = new DimensionDTO();
        child.setId(2L);
        child.setDimensionCode("DIM001_01");
        child.setDimensionName("数据质量");
        child.setParentId(1L);
        parent.setChildren(Collections.singletonList(child));

        when(dimensionService.listTree()).thenReturn(Collections.singletonList(parent));

        mockMvc.perform(get("/dimensions/tree"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data").isArray())
            .andExpect(jsonPath("$.data[0].dimensionCode").value("DIM001"))
            .andExpect(jsonPath("$.data[0].children").isArray())
            .andExpect(jsonPath("$.data[0].children[0].dimensionCode").value("DIM001_01"));
    }

    @Test
    void list_returnsAllDimensions() throws Exception {
        DimensionDTO dim1 = new DimensionDTO();
        dim1.setId(1L);
        dim1.setDimensionCode("DIM001");
        dim1.setDimensionName("技术维度");

        DimensionDTO dim2 = new DimensionDTO();
        dim2.setId(2L);
        dim2.setDimensionCode("DIM002");
        dim2.setDimensionName("业务维度");

        when(dimensionService.listAll()).thenReturn(Arrays.asList(dim1, dim2));

        mockMvc.perform(get("/dimensions"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data").isArray())
            .andExpect(jsonPath("$.data.length()").value(2))
            .andExpect(jsonPath("$.data[0].dimensionCode").value("DIM001"));
    }

    @Test
    void get_existingId_returnsDimension() throws Exception {
        DimensionDTO dto = new DimensionDTO();
        dto.setId(1L);
        dto.setDimensionCode("DIM001");
        dto.setDimensionName("技术维度");

        when(dimensionService.getById(1L)).thenReturn(dto);

        mockMvc.perform(get("/dimensions/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.id").value(1))
            .andExpect(jsonPath("$.data.dimensionCode").value("DIM001"));
    }

    @Test
    void create_validData_returns200() throws Exception {
        doNothing().when(dimensionService).create(any(DimensionDTO.CreateRequest.class));

        DimensionDTO.CreateRequest request = new DimensionDTO.CreateRequest();
        request.setDimensionCode("DIM003");
        request.setDimensionName("新维度");
        request.setDescription("描述");

        mockMvc.perform(post("/dimensions")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void update_validData_returns200() throws Exception {
        doNothing().when(dimensionService).update(any(Long.class), any(DimensionDTO.UpdateRequest.class));

        DimensionDTO.UpdateRequest request = new DimensionDTO.UpdateRequest();
        request.setDimensionName("更新维度");
        request.setDescription("更新描述");

        mockMvc.perform(put("/dimensions/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void delete_existingId_returns200() throws Exception {
        doNothing().when(dimensionService).delete(1L);

        mockMvc.perform(delete("/dimensions/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }
}
