package com.metric.platform.core.ai.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.core.config.service.ConfigService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Field;

@ExtendWith(MockitoExtension.class)
class SuperSonicProxyServiceImplTest {

    @Mock
    private ConfigService configService;

    private SuperSonicProxyServiceImpl superSonicProxyService;

    @BeforeEach
    void setUp() throws Exception {
        superSonicProxyService = new SuperSonicProxyServiceImpl(configService, new ObjectMapper());
        Field defaultAgentIdField = SuperSonicProxyServiceImpl.class.getDeclaredField("defaultAgentId");
        defaultAgentIdField.setAccessible(true);
        defaultAgentIdField.set(superSonicProxyService, 1L);
    }

    @Test
    void isEnabled_whenBaseUrlConfigured_returnsTrue() {
        Mockito.when(configService.getValue("supersonic_base_url")).thenReturn("http://localhost:9080");

        boolean result = superSonicProxyService.isEnabled();

        Assertions.assertTrue(result);
    }

    @Test
    void isEnabled_whenBaseUrlNotConfigured_returnsFalse() {
        Mockito.when(configService.getValue("supersonic_base_url")).thenReturn(null);

        boolean result = superSonicProxyService.isEnabled();

        Assertions.assertFalse(result);
    }

    @Test
    void getBaseUrl_whenConfigured_returnsConfiguredUrl() {
        Mockito.when(configService.getValue("supersonic_base_url")).thenReturn("http://custom-host:9080");

        String result = superSonicProxyService.getBaseUrl();

        Assertions.assertEquals("http://custom-host:9080", result);
    }

    @Test
    void getAgentId_whenConfigured_returnsConfiguredId() {
        Mockito.when(configService.getValue("supersonic_agent_id")).thenReturn("5");

        Long result = superSonicProxyService.getAgentId();

        Assertions.assertEquals(5L, result);
    }

    @Test
    void getAgentId_whenNotConfigured_returnsDefault() {
        Mockito.when(configService.getValue("supersonic_agent_id")).thenReturn(null);

        Long result = superSonicProxyService.getAgentId();

        Assertions.assertEquals(1L, result);
    }
}
