package com.metric.platform.core.datasource.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.util.AESUtil;
import com.metric.platform.core.datasource.dto.DataSourceDTO;
import com.metric.platform.core.datasource.service.DynamicDataSourceService;
import com.metric.platform.infra.persistence.entity.DataSource;
import com.metric.platform.infra.persistence.mapper.DataSourceMapper;
import com.zaxxer.hikari.HikariDataSource;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class DynamicDataSourceServiceImpl implements DynamicDataSourceService {

    private final DataSourceMapper dataSourceMapper;
    private final AESUtil aesUtil;
    private final Map<String, JdbcTemplate> jdbcTemplateCache = new ConcurrentHashMap<>();
    private final Map<String, HikariDataSource> dataSourceCache = new ConcurrentHashMap<>();

    @Value("${datasource.hikari.maximum-pool-size:5}")
    private int maximumPoolSize;

    @Value("${datasource.hikari.minimum-idle:1}")
    private int minimumIdle;

    @Value("${datasource.hikari.connection-timeout:10000}")
    private long connectionTimeout;

    @Override
    public List<Map<String, Object>> query(String dataSourceCode, String sql) {
        validateReadOnlyQuery(sql);
        JdbcTemplate jdbcTemplate = getOrCreateJdbcTemplate(dataSourceCode);
        if (jdbcTemplate == null) {
            throw new BusinessException("数据源不存在: " + dataSourceCode);
        }
        return jdbcTemplate.queryForList(sql);
    }

    private void validateReadOnlyQuery(String sql) {
        if (sql == null || sql.trim().isEmpty()) {
            throw new BusinessException("SQL不能为空");
        }
        String normalized = sql.trim().toUpperCase();
        if (!normalized.startsWith("SELECT") && !normalized.startsWith("WITH")) {
            throw new BusinessException("只允许执行SELECT查询");
        }
        String[] forbidden = {"INSERT ", "UPDATE ", "DELETE ", "DROP ", "ALTER ", "CREATE ", "TRUNCATE ", "GRANT ", "REVOKE "};
        for (String keyword : forbidden) {
            if (normalized.contains(keyword)) {
                throw new BusinessException("SQL包含不允许的关键字: " + keyword.trim());
            }
        }
    }

    @Override
    public boolean testConnection(DataSourceDTO.CreateRequest request) {
        String jdbcUrl = buildJdbcUrl(request);
        try (Connection conn = java.sql.DriverManager.getConnection(
                jdbcUrl, request.getUsername(), request.getPassword())) {
            return conn.isValid(5);
        } catch (SQLException e) {
            log.error("Connection test failed for {}", jdbcUrl, e);
            return false;
        }
    }

    @Override
    public List<Map<String, Object>> listDataSources() {
        List<DataSource> dataSources = dataSourceMapper.selectList(
                new LambdaQueryWrapper<DataSource>().eq(DataSource::getDeleted, 0));
        List<Map<String, Object>> result = new ArrayList<>();
        for (DataSource ds : dataSources) {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", ds.getId());
            map.put("code", ds.getSourceName());
            map.put("name", ds.getSourceName());
            map.put("type", ds.getSourceType());
            map.put("host", ds.getHost());
            map.put("port", ds.getPort());
            map.put("database", ds.getDatabaseName());
            map.put("status", dataSourceCache.containsKey(ds.getSourceName()) ? "connected" : "disconnected");
            result.add(map);
        }
        return result;
    }

    @Override
    @Transactional
    public void registerDataSource(DataSourceDTO.CreateRequest request) {
        DataSource ds = new DataSource();
        ds.setSourceName(request.getSourceName());
        ds.setSourceType(request.getSourceType());
        ds.setHost(request.getHost());
        ds.setPort(request.getPort());
        ds.setDatabaseName(request.getDatabaseName());
        ds.setUsername(request.getUsername());
        ds.setPassword(request.getPassword() != null ? aesUtil.encrypt(request.getPassword()) : null);
        dataSourceMapper.insert(ds);

        createJdbcTemplate(ds);
        log.info("Registered data source: {} ({})", request.getSourceName(), request.getSourceType());
    }

    @Override
    public void removeDataSource(String code) {
        HikariDataSource hikari = dataSourceCache.remove(code);
        if (hikari != null && !hikari.isClosed()) {
            hikari.close();
        }
        jdbcTemplateCache.remove(code);
    }

    @Override
    public Map<String, Object> getDataSourceStatus(String code) {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("code", code);
        status.put("connected", jdbcTemplateCache.containsKey(code));

        JdbcTemplate jt = jdbcTemplateCache.get(code);
        if (jt != null) {
            try {
                jt.queryForObject("SELECT 1", Integer.class);
                status.put("healthy", true);
                status.put("status", "connected");
            } catch (Exception e) {
                status.put("healthy", false);
                status.put("status", "error");
                status.put("error", "数据源连接异常");
                log.error("Data source {} health check failed", code, e);
            }
        } else {
            status.put("healthy", false);
            status.put("status", "unknown");
        }
        return status;
    }

    private JdbcTemplate getOrCreateJdbcTemplate(String dataSourceCode) {
        return jdbcTemplateCache.computeIfAbsent(dataSourceCode, code -> {
            DataSource ds = dataSourceMapper.selectOne(
                    new LambdaQueryWrapper<DataSource>()
                            .eq(DataSource::getSourceName, code)
                            .eq(DataSource::getDeleted, 0)
                            .last("LIMIT 1"));
            if (ds == null) return null;
            return createJdbcTemplate(ds);
        });
    }

    private JdbcTemplate createJdbcTemplate(DataSource ds) {
        reEncryptPasswordIfNeeded(ds);
        HikariDataSource hikari = new HikariDataSource();
        hikari.setJdbcUrl(buildJdbcUrlFromEntity(ds));
        hikari.setUsername(ds.getUsername());
        hikari.setPassword(ds.getPassword() != null ? aesUtil.decrypt(ds.getPassword()) : null);
        hikari.setPoolName("ds-" + ds.getSourceName());
        hikari.setMaximumPoolSize(maximumPoolSize);
        hikari.setMinimumIdle(minimumIdle);
        hikari.setConnectionTimeout(connectionTimeout);

        dataSourceCache.put(ds.getSourceName(), hikari);
        JdbcTemplate jt = new JdbcTemplate(hikari);
        jdbcTemplateCache.put(ds.getSourceName(), jt);
        return jt;
    }

    private String buildJdbcUrl(DataSourceDTO.CreateRequest request) {
        return buildUrl(request.getSourceType(), request.getHost(), request.getPort(), request.getDatabaseName());
    }

    private String buildJdbcUrlFromEntity(DataSource ds) {
        return buildUrl(ds.getSourceType(), ds.getHost(), ds.getPort(), ds.getDatabaseName());
    }

    private String buildUrl(String type, String host, Integer port, String database) {
        String dbType = type != null ? type.toLowerCase() : "mysql";
        int effectivePort = port != null ? port : getDefaultPort(dbType);

        return switch (dbType) {
            case "doris" -> String.format("jdbc:mysql://%s:%d/%s?useUnicode=true&characterEncoding=UTF-8", host, effectivePort, database);
            case "clickhouse" -> String.format("jdbc:clickhouse://%s:%d/%s", host, effectivePort, database);
            case "postgresql", "postgres" -> String.format("jdbc:postgresql://%s:%d/%s", host, effectivePort, database);
            default -> String.format("jdbc:mysql://%s:%d/%s?useUnicode=true&characterEncoding=UTF-8&useSSL=false", host, effectivePort, database);
        };
    }

    private int getDefaultPort(String dbType) {
        return switch (dbType) {
            case "clickhouse" -> 8123;
            case "postgresql", "postgres" -> 5432;
            case "doris" -> 9030;
            default -> 3306;
        };
    }

    private void reEncryptPasswordIfNeeded(DataSource ds) {
        if (ds.getPassword() != null && aesUtil.isLegacyEncrypted(ds.getPassword())) {
            ds.setPassword(aesUtil.reEncryptIfNeeded(ds.getPassword()));
            dataSourceMapper.updateById(ds);
            log.info("Re-encrypted legacy password to GCM for dataSource id={}", ds.getId());
        }
    }
}
