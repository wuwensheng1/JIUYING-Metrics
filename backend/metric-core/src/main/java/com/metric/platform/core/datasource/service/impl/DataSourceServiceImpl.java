package com.metric.platform.core.datasource.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.util.AESUtil;
import com.metric.platform.core.datasource.dto.DataSourceDTO;
import com.metric.platform.core.datasource.service.DataSourceService;
import com.metric.platform.infra.persistence.entity.DataSource;
import com.metric.platform.infra.persistence.mapper.DataSourceMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.sql.Connection;
import java.sql.DriverManager;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class DataSourceServiceImpl implements DataSourceService {

    private final DataSourceMapper dataSourceMapper;
    private final AESUtil aesUtil;

    @Override
    public PageResult<DataSourceDTO> list(int page, int size, String keyword) {
        LambdaQueryWrapper<DataSource> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(keyword)) {
            wrapper.like(DataSource::getSourceName, keyword)
                    .or().like(DataSource::getHost, keyword);
        }
        wrapper.orderByDesc(DataSource::getCreatedAt);
        Page<DataSource> result = dataSourceMapper.selectPage(new Page<>(page, size), wrapper);
        List<DataSourceDTO> dtos = result.getRecords().stream().map(this::convertToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    public List<DataSourceDTO> listAll() {
        return dataSourceMapper.selectList(null).stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    @Override
    public DataSourceDTO getById(Long id) {
        DataSource ds = dataSourceMapper.selectById(id);
        if (ds == null) throw new BusinessException(404, "数据源不存在");
        return convertToDTO(ds);
    }

    @Override
    @Transactional
    public void create(DataSourceDTO.CreateRequest request) {
        DataSource ds = new DataSource();
        ds.setSourceName(request.getSourceName());
        ds.setSourceType(request.getSourceType());
        ds.setHost(request.getHost());
        ds.setPort(request.getPort());
        ds.setDatabaseName(request.getDatabaseName());
        ds.setUsername(request.getUsername());
        ds.setPassword(aesUtil.encrypt(request.getPassword()));
        ds.setExtraConfig(request.getExtraConfig());
        ds.setDescription(request.getDescription());
        ds.setStatus("disconnected");
        dataSourceMapper.insert(ds);
    }

    @Override
    @Transactional
    public void update(Long id, DataSourceDTO.UpdateRequest request) {
        DataSource ds = dataSourceMapper.selectById(id);
        if (ds == null) throw new BusinessException(404, "数据源不存在");
        if (request.getSourceName() != null) ds.setSourceName(request.getSourceName());
        if (request.getSourceType() != null) ds.setSourceType(request.getSourceType());
        if (request.getHost() != null) ds.setHost(request.getHost());
        if (request.getPort() != null) ds.setPort(request.getPort());
        if (request.getDatabaseName() != null) ds.setDatabaseName(request.getDatabaseName());
        if (request.getUsername() != null) ds.setUsername(request.getUsername());
        if (request.getPassword() != null) ds.setPassword(aesUtil.encrypt(request.getPassword()));
        if (request.getExtraConfig() != null) ds.setExtraConfig(request.getExtraConfig());
        if (request.getDescription() != null) ds.setDescription(request.getDescription());
        dataSourceMapper.updateById(ds);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        dataSourceMapper.deleteById(id);
    }

    @Override
    public DataSourceDTO.TestResult testConnection(Long id) {
        DataSource ds = dataSourceMapper.selectById(id);
        if (ds == null) throw new BusinessException(404, "数据源不存在");

        migratePlaintextPassword(ds);
        reEncryptPasswordIfNeeded(ds);

        DataSourceDTO.TestResult result = new DataSourceDTO.TestResult();
        long start = System.currentTimeMillis();

        try {
            String url = buildJdbcUrl(ds);
            Class.forName(getDriverClass(ds.getSourceType()));
            try (Connection conn = DriverManager.getConnection(url, ds.getUsername(), aesUtil.decrypt(ds.getPassword()))) {
                result.setSuccess(conn.isValid(5));
                result.setMessage("连接成功");
            }
        } catch (Exception e) {
            result.setSuccess(false);
            result.setMessage("连接失败，请检查配置");
            log.warn("DataSource connection test failed for id={}: {}", id, e.getMessage());
        }

        result.setResponseTimeMs(System.currentTimeMillis() - start);

        ds.setStatus(result.getSuccess() ? "connected" : "error");
        ds.setLastTestTime(LocalDateTime.now());
        dataSourceMapper.updateById(ds);

        return result;
    }

    private String buildJdbcUrl(DataSource ds) {
        return switch (ds.getSourceType()) {
            case "mysql" -> String.format("jdbc:mysql://%s:%d/%s?useSSL=false&serverTimezone=Asia/Shanghai", ds.getHost(), ds.getPort() != null ? ds.getPort() : 3306, ds.getDatabaseName());
            case "postgresql" -> String.format("jdbc:postgresql://%s:%d/%s", ds.getHost(), ds.getPort() != null ? ds.getPort() : 5432, ds.getDatabaseName());
            case "clickhouse" -> String.format("jdbc:clickhouse://%s:%d/%s", ds.getHost(), ds.getPort() != null ? ds.getPort() : 8123, ds.getDatabaseName());
            case "doris" -> String.format("jdbc:mysql://%s:%d/%s?useSSL=false&serverTimezone=Asia/Shanghai", ds.getHost(), ds.getPort() != null ? ds.getPort() : 9030, ds.getDatabaseName());
            default -> String.format("jdbc:%s://%s:%d/%s", ds.getSourceType(), ds.getHost(), ds.getPort() != null ? ds.getPort() : 3306, ds.getDatabaseName());
        };
    }

    private String getDriverClass(String type) {
        return switch (type) {
            case "mysql", "doris" -> "com.mysql.cj.jdbc.Driver";
            case "postgresql" -> "org.postgresql.Driver";
            case "clickhouse" -> "com.clickhouse.jdbc.ClickHouseDriver";
            default -> "com.mysql.cj.jdbc.Driver";
        };
    }

    private DataSourceDTO convertToDTO(DataSource ds) {
        DataSourceDTO dto = new DataSourceDTO();
        dto.setId(ds.getId());
        dto.setSourceName(ds.getSourceName());
        dto.setSourceType(ds.getSourceType());
        dto.setHost(ds.getHost());
        dto.setPort(ds.getPort());
        dto.setDatabaseName(ds.getDatabaseName());
        dto.setUsername(ds.getUsername());
        dto.setStatus(ds.getStatus());
        dto.setDescription(ds.getDescription());
        dto.setExtraConfig(ds.getExtraConfig());
        dto.setLastTestTime(ds.getLastTestTime());
        dto.setCreatedAt(ds.getCreatedAt());
        dto.setUpdatedAt(ds.getUpdatedAt());
        return dto;
    }

    private void migratePlaintextPassword(DataSource ds) {
        if (ds.getPassword() != null && !ds.getPassword().isEmpty() && !aesUtil.isEncrypted(ds.getPassword())) {
            ds.setPassword(aesUtil.encrypt(ds.getPassword()));
            dataSourceMapper.updateById(ds);
            log.info("Migrated plaintext password to encrypted for dataSource id={}", ds.getId());
        }
    }

    private void reEncryptPasswordIfNeeded(DataSource ds) {
        if (ds.getPassword() != null && aesUtil.isLegacyEncrypted(ds.getPassword())) {
            ds.setPassword(aesUtil.reEncryptIfNeeded(ds.getPassword()));
            dataSourceMapper.updateById(ds);
            log.info("Re-encrypted legacy password to GCM for dataSource id={}", ds.getId());
        }
    }
}
