package com.metric.platform.core.datasource.service.impl;

import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.util.AESUtil;
import com.metric.platform.infra.persistence.entity.DataSource;
import com.metric.platform.infra.persistence.mapper.DataSourceMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class DorisServiceImplTest {

    @Mock
    private DataSourceMapper dataSourceMapper;

    private AESUtil aesUtil;

    private DorisServiceImpl dorisService;

    @BeforeEach
    void setUp() {
        aesUtil = new AESUtil("TestSecretKey12345678901234567890");
        dorisService = new DorisServiceImpl(dataSourceMapper, aesUtil);
    }

    @Test
    void getTableInfo_dataSourceNotFound_throws404() {
        Mockito.when(dataSourceMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dorisService.getTableInfo(999L, "test_table"));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void getTableInfo_invalidTableName_throwsBusinessException() {
        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dorisService.getTableInfo(1L, "invalid-table-name"));
        Assertions.assertTrue(exception.getMessage().contains("非法表名"));
    }

    @Test
    void listTables_dataSourceNotFound_throws404() {
        Mockito.when(dataSourceMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dorisService.listTables(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void createMetricTable_invalidTableName_throwsBusinessException() {
        com.metric.platform.core.datasource.dto.DorisDTO.CreateTableRequest request =
                new com.metric.platform.core.datasource.dto.DorisDTO.CreateTableRequest();
        request.setTableName("bad table!");

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dorisService.createMetricTable(1L, request));
        Assertions.assertTrue(exception.getMessage().contains("非法表名"));
    }

    @Test
    void streamLoad_invalidTableName_throwsBusinessException() {
        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dorisService.streamLoad(1L, "bad table!", "data", null));
        Assertions.assertTrue(exception.getMessage().contains("非法表名"));
    }

    @Test
    void getQueryStats_dataSourceNotFound_throws404() {
        Mockito.when(dataSourceMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dorisService.getQueryStats(999L));
        Assertions.assertEquals(404, exception.getCode());
    }
}
