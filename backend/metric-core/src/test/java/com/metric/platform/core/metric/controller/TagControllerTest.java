package com.metric.platform.core.metric.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.config.JwtAuthenticationFilter;
import com.metric.platform.common.config.RateLimitFilter;
import com.metric.platform.common.config.SecurityConfig;
import com.metric.platform.common.service.RedisService;
import com.metric.platform.core.metric.dto.TagDTO;
import com.metric.platform.core.metric.service.TagService;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
    controllers = TagController.class,
    excludeAutoConfiguration = SecurityAutoConfiguration.class,
    excludeFilters = @ComponentScan.Filter(
        type = FilterType.ASSIGNABLE_TYPE,
        classes = {SecurityConfig.class, JwtAuthenticationFilter.class, RateLimitFilter.class}
    )
)
@AutoConfigureMockMvc(addFilters = false)
class TagControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private TagService tagService;

    @MockBean
    private RedisService redisService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void list_returnsAllTags() throws Exception {
        TagDTO tag1 = new TagDTO();
        tag1.setId(1L);
        tag1.setTagCode("TAG001");
        tag1.setTagName("核心指标");
        tag1.setMetricCount(10);

        TagDTO tag2 = new TagDTO();
        tag2.setId(2L);
        tag2.setTagCode("TAG002");
        tag2.setTagName("基础指标");
        tag2.setMetricCount(5);

        when(tagService.listAll()).thenReturn(Arrays.asList(tag1, tag2));

        mockMvc.perform(get("/tags"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data").isArray())
            .andExpect(jsonPath("$.data.length()").value(2))
            .andExpect(jsonPath("$.data[0].tagCode").value("TAG001"));
    }

    @Test
    void get_existingId_returnsTag() throws Exception {
        TagDTO dto = new TagDTO();
        dto.setId(1L);
        dto.setTagCode("TAG001");
        dto.setTagName("核心指标");
        dto.setMetricCount(10);

        when(tagService.getById(1L)).thenReturn(dto);

        mockMvc.perform(get("/tags/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.id").value(1))
            .andExpect(jsonPath("$.data.tagCode").value("TAG001"));
    }

    @Test
    void create_validData_returns200() throws Exception {
        doNothing().when(tagService).create(any(TagDTO.CreateRequest.class));

        TagDTO.CreateRequest request = new TagDTO.CreateRequest();
        request.setTagCode("TAG003");
        request.setTagName("新标签");
        request.setDescription("描述");

        mockMvc.perform(post("/tags")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void update_validData_returns200() throws Exception {
        doNothing().when(tagService).update(any(Long.class), any(TagDTO.UpdateRequest.class));

        TagDTO.UpdateRequest request = new TagDTO.UpdateRequest();
        request.setTagName("更新标签");
        request.setDescription("更新描述");

        mockMvc.perform(put("/tags/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void delete_existingId_returns200() throws Exception {
        doNothing().when(tagService).delete(1L);

        mockMvc.perform(delete("/tags/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }
}
