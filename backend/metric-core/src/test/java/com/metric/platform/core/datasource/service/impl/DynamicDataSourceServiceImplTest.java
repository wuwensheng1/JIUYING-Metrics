package com.metric.platform.core.datasource.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.util.AESUtil;
import com.metric.platform.core.datasource.dto.DataSourceDTO;
import com.metric.platform.infra.persistence.entity.DataSource;
import com.metric.platform.infra.persistence.mapper.DataSourceMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

@ExtendWith(MockitoExtension.class)
class DynamicDataSourceServiceImplTest {

    @Mock
    private DataSourceMapper dataSourceMapper;

    private AESUtil aesUtil;

    private DynamicDataSourceServiceImpl dynamicDataSourceService;

    @BeforeEach
    void setUp() {
        aesUtil = new AESUtil("TestSecretKey12345678901234567890");
        dynamicDataSourceService = new DynamicDataSourceServiceImpl(dataSourceMapper, aesUtil);
    }

    @Test
    void query_withNonSelectSql_throwsBusinessException() {
        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dynamicDataSourceService.query("test_ds", "DELETE FROM users"));
        Assertions.assertTrue(exception.getMessage().contains("SELECT"));
    }

    @Test
    void query_withEmptySql_throwsBusinessException() {
        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dynamicDataSourceService.query("test_ds", ""));
        Assertions.assertTrue(exception.getMessage().contains("不能为空"));
    }

    @Test
    void query_withInsertKeyword_throwsBusinessException() {
        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dynamicDataSourceService.query("test_ds", "SELECT * FROM users; INSERT INTO users VALUES(1)"));
        Assertions.assertTrue(exception.getMessage().contains("不允许"));
    }

    @Test
    void listDataSources_returnsDataSourcesWithStatus() {
        DataSource ds = new DataSource();
        ds.setId(1L);
        ds.setSourceName("test_ds");
        ds.setSourceType("mysql");
        ds.setHost("localhost");
        ds.setPort(3306);
        ds.setDatabaseName("testdb");
        ds.setDeleted(0);

        Mockito.when(dataSourceMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(ds));

        List<Map<String, Object>> result = dynamicDataSourceService.listDataSources();

        Assertions.assertEquals(1, result.size());
        Assertions.assertEquals("test_ds", result.get(0).get("code"));
        Assertions.assertEquals("disconnected", result.get(0).get("status"));
    }

    @Test
    void removeDataSource_success_removesFromCache() {
        dynamicDataSourceService.removeDataSource("nonexistent_ds");
    }

    @Test
    void getDataSourceStatus_notConnected_returnsUnknown() {
        Map<String, Object> status = dynamicDataSourceService.getDataSourceStatus("unknown_ds");

        Assertions.assertEquals("unknown_ds", status.get("code"));
        Assertions.assertEquals(false, status.get("connected"));
        Assertions.assertEquals("unknown", status.get("status"));
        Assertions.assertEquals(false, status.get("healthy"));
    }
}
