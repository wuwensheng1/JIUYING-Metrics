package com.metric.platform.core.datasource.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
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

@ExtendWith(MockitoExtension.class)
class DataSourceServiceImplTest {

    @Mock
    private DataSourceMapper dataSourceMapper;

    private AESUtil aesUtil;

    private DataSourceServiceImpl dataSourceService;

    @BeforeEach
    void setUp() {
        aesUtil = new AESUtil("TestSecretKey12345678901234567890");
        dataSourceService = new DataSourceServiceImpl(dataSourceMapper, aesUtil);
    }

    @Test
    void list_withKeyword_returnsFilteredResults() {
        DataSource ds = new DataSource();
        ds.setId(1L);
        ds.setSourceName("test_ds");
        ds.setSourceType("mysql");
        ds.setHost("localhost");
        ds.setPort(3306);
        ds.setDatabaseName("testdb");
        ds.setUsername("root");
        ds.setStatus("connected");

        Page<DataSource> page = new Page<>(1, 20);
        page.setRecords(List.of(ds));
        page.setTotal(1);

        Mockito.when(dataSourceMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<DataSourceDTO> result = dataSourceService.list(1, 20, "test");

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals(1, result.getRecords().size());
        Assertions.assertEquals("test_ds", result.getRecords().get(0).getSourceName());
    }

    @Test
    void listAll_returnsAllDataSources() {
        DataSource ds1 = new DataSource();
        ds1.setId(1L);
        ds1.setSourceName("ds1");
        ds1.setSourceType("mysql");

        DataSource ds2 = new DataSource();
        ds2.setId(2L);
        ds2.setSourceName("ds2");
        ds2.setSourceType("postgresql");

        Mockito.when(dataSourceMapper.selectList(Mockito.any())).thenReturn(List.of(ds1, ds2));

        List<DataSourceDTO> result = dataSourceService.listAll();

        Assertions.assertEquals(2, result.size());
        Assertions.assertEquals("ds1", result.get(0).getSourceName());
        Assertions.assertEquals("ds2", result.get(1).getSourceName());
    }

    @Test
    void getById_success_returnsDataSourceDTO() {
        DataSource ds = new DataSource();
        ds.setId(1L);
        ds.setSourceName("test_ds");
        ds.setSourceType("mysql");
        ds.setHost("localhost");
        ds.setPort(3306);
        ds.setDatabaseName("testdb");
        ds.setUsername("root");
        ds.setStatus("connected");

        Mockito.when(dataSourceMapper.selectById(1L)).thenReturn(ds);

        DataSourceDTO result = dataSourceService.getById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("test_ds", result.getSourceName());
        Assertions.assertEquals("mysql", result.getSourceType());
    }

    @Test
    void getById_notFound_throws404() {
        Mockito.when(dataSourceMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dataSourceService.getById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void create_success_insertsDataSource() {
        DataSourceDTO.CreateRequest request = new DataSourceDTO.CreateRequest();
        request.setSourceName("new_ds");
        request.setSourceType("mysql");
        request.setHost("localhost");
        request.setPort(3306);
        request.setDatabaseName("testdb");
        request.setUsername("root");
        request.setPassword("secret");

        Mockito.when(dataSourceMapper.insert(Mockito.any(DataSource.class))).thenReturn(1);

        dataSourceService.create(request);

        Mockito.verify(dataSourceMapper).insert(Mockito.any(DataSource.class));
    }

    @Test
    void update_success_updatesDataSource() {
        DataSource ds = new DataSource();
        ds.setId(1L);
        ds.setSourceName("old_name");
        ds.setSourceType("mysql");
        ds.setHost("localhost");

        DataSourceDTO.UpdateRequest request = new DataSourceDTO.UpdateRequest();
        request.setSourceName("updated_name");
        request.setHost("newhost");

        Mockito.when(dataSourceMapper.selectById(1L)).thenReturn(ds);
        Mockito.when(dataSourceMapper.updateById(Mockito.any(DataSource.class))).thenReturn(1);

        dataSourceService.update(1L, request);

        Mockito.verify(dataSourceMapper).updateById(Mockito.any(DataSource.class));
    }

    @Test
    void update_notFound_throws404() {
        DataSourceDTO.UpdateRequest request = new DataSourceDTO.UpdateRequest();
        request.setSourceName("updated_name");

        Mockito.when(dataSourceMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dataSourceService.update(999L, request));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void delete_success_deletesDataSource() {
        Mockito.when(dataSourceMapper.deleteById(1L)).thenReturn(1);

        dataSourceService.delete(1L);

        Mockito.verify(dataSourceMapper).deleteById(1L);
    }
}
