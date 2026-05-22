package com.metric.platform.core.datasource.service.impl;

import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.util.AESUtil;
import com.metric.platform.core.datasource.dto.DorisDTO;
import com.metric.platform.core.datasource.service.DorisService;
import com.metric.platform.infra.persistence.entity.DataSource;
import com.metric.platform.infra.persistence.mapper.DataSourceMapper;
import io.github.resilience4j.bulkhead.annotation.Bulkhead;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import com.zaxxer.hikari.HikariDataSource;
import jakarta.annotation.PreDestroy;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class DorisServiceImpl implements DorisService {

    private static final com.fasterxml.jackson.databind.ObjectMapper OBJECT_MAPPER =
            new com.fasterxml.jackson.databind.ObjectMapper();

    private final DataSourceMapper dataSourceMapper;
    private final AESUtil aesUtil;
    private final Map<Long, HikariDataSource> poolCache = new java.util.concurrent.ConcurrentHashMap<>();
    private final Map<Long, String> poolCredentialHash = new java.util.concurrent.ConcurrentHashMap<>();

    @PreDestroy
    public void cleanup() {
        poolCache.forEach((id, pool) -> {
            if (!pool.isClosed()) {
                pool.close();
                log.info("Closed HikariCP pool for Doris dataSource {}", id);
            }
        });
        poolCache.clear();
        poolCredentialHash.clear();
    }

    @Override
    public DorisDTO.TableInfo getTableInfo(Long dataSourceId, String tableName) {
        validateTableName(tableName);
        DataSource ds = getDataSource(dataSourceId);

        DorisDTO.TableInfo tableInfo = new DorisDTO.TableInfo();
        tableInfo.setTableName(tableName);

        try (Connection conn = getConnection(ds);
             Statement stmt = conn.createStatement()) {

            stmt.setQueryTimeout(30);

            ResultSet rs = stmt.executeQuery("DESC `" + tableName + "`");
            List<DorisDTO.ColumnDef> columns = new ArrayList<>();
            while (rs.next()) {
                DorisDTO.ColumnDef col = new DorisDTO.ColumnDef();
                col.setName(rs.getString("Field"));
                col.setType(rs.getString("Type"));
                col.setNullable("YES".equalsIgnoreCase(rs.getString("Null")));
                col.setKey("PRI".equalsIgnoreCase(rs.getString("Key")) || "UNI".equalsIgnoreCase(rs.getString("Key")));
                col.setComment("");
                columns.add(col);
            }
            tableInfo.setColumns(columns);

            try {
                ResultSet commentRs = stmt.executeQuery(
                        "SELECT COLUMN_NAME, COLUMN_COMMENT FROM information_schema.COLUMNS " +
                        "WHERE TABLE_SCHEMA = '" + escapeSqlString(ds.getDatabaseName()) + "' " +
                        "AND TABLE_NAME = '" + escapeSqlString(tableName) + "'");
                while (commentRs.next()) {
                    String colName = commentRs.getString("COLUMN_NAME");
                    String colComment = commentRs.getString("COLUMN_COMMENT");
                    if (colComment != null && !colComment.isEmpty()) {
                        columns.stream()
                                .filter(c -> c.getName().equals(colName))
                                .findFirst()
                                .ifPresent(c -> c.setComment(colComment));
                    }
                }
            } catch (Exception e) {
                log.debug("Failed to fetch column comments from information_schema: {}", e.getMessage());
            }

            try {
                Statement countStmt = conn.createStatement();
                countStmt.setQueryTimeout(10);
                ResultSet countRs = countStmt.executeQuery("SELECT COUNT(*) FROM `" + tableName + "`");
                if (countRs.next()) {
                    tableInfo.setRowCount(countRs.getLong(1));
                }
                countStmt.close();
            } catch (Exception e) {
                log.warn("Failed to get row count for table {}: {}", tableName, e.getMessage());
            }

            try {
                ResultSet showRs = stmt.executeQuery("SHOW CREATE TABLE `" + tableName + "`");
                if (showRs.next()) {
                    String createDdl = showRs.getString(2);
                    parseCreateDdl(createDdl, tableInfo);
                }
            } catch (Exception e) {
                log.warn("Failed to parse CREATE TABLE DDL: {}", e.getMessage());
            }

        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to get Doris table info for dataSourceId={}, table={}", dataSourceId, tableName, e);
            throw new BusinessException("获取Doris表信息失败: " + e.getMessage());
        }

        return tableInfo;
    }

    @Override
    public List<DorisDTO.TableInfo> listTables(Long dataSourceId) {
        DataSource ds = getDataSource(dataSourceId);

        List<DorisDTO.TableInfo> tables = new ArrayList<>();
        try (Connection conn = getConnection(ds);
             Statement stmt = conn.createStatement()) {

            stmt.setQueryTimeout(30);

            Map<String, Long> rowCountMap = new LinkedHashMap<>();
            try {
                ResultSet statusRs = stmt.executeQuery("SHOW TABLE STATUS");
                while (statusRs.next()) {
                    String tblName = statusRs.getString("Name");
                    long rows = statusRs.getLong("Rows");
                    if (tblName != null) {
                        rowCountMap.put(tblName, rows);
                    }
                }
            } catch (Exception e) {
                log.warn("Failed to get row counts from SHOW TABLE STATUS: {}", e.getMessage());
            }

            ResultSet rs = stmt.executeQuery("SHOW TABLES");
            while (rs.next()) {
                DorisDTO.TableInfo info = new DorisDTO.TableInfo();
                String tblName = rs.getString(1);
                info.setTableName(tblName);
                if (rowCountMap.containsKey(tblName)) {
                    info.setRowCount(rowCountMap.get(tblName));
                }
                tables.add(info);
            }
        } catch (Exception e) {
            log.error("Failed to list Doris tables for dataSourceId={}", dataSourceId, e);
            throw new BusinessException("获取Doris表列表失败: " + e.getMessage(), e);
        }

        return tables;
    }

    @Override
    public void createMetricTable(Long dataSourceId, DorisDTO.CreateTableRequest request) {
        validateTableName(request.getTableName());
        DataSource ds = getDataSource(dataSourceId);

        String ddl = buildCreateTableDDL(request);
        log.info("Creating Doris table: {}", request.getTableName());

        try (Connection conn = getConnection(ds);
             Statement stmt = conn.createStatement()) {
            stmt.execute(ddl);
        } catch (Exception e) {
            log.error("Failed to create Doris table {} for dataSourceId={}", request.getTableName(), dataSourceId, e);
            throw new BusinessException("创建Doris表失败: " + e.getMessage(), e);
        }
    }

    @CircuitBreaker(name = "doris", fallbackMethod = "dorisFallback")
    @Retry(name = "doris")
    @Bulkhead(name = "doris")
    @Override
    public int streamLoad(Long dataSourceId, String tableName, String csvData, String columns) {
        validateTableName(tableName);
        DataSource ds = getDataSource(dataSourceId);
        int httpPort = ds.getPort() != null ? (ds.getPort() - 9030 + 8040) : 8040;
        String loadUrl = String.format("http://%s:%d/api/%s/%s/_stream_load",
                ds.getHost(), httpPort, ds.getDatabaseName(), tableName);

        HttpURLConnection conn = null;
        try {
            reEncryptPasswordIfNeeded(ds);
            conn = (HttpURLConnection) URI.create(loadUrl).toURL().openConnection();
            conn.setRequestMethod("PUT");
            conn.setDoOutput(true);
            conn.setRequestProperty("label", "stream_load_" + UUID.randomUUID().toString().replace("-", ""));
            conn.setRequestProperty("column_separator", "\t");
            String auth = ds.getUsername() + ":" + (ds.getPassword() != null ? aesUtil.decrypt(ds.getPassword()) : "");
            conn.setRequestProperty("Authorization", "Basic " +
                    Base64.getEncoder().encodeToString(auth.getBytes()));
            conn.setRequestProperty("Expect", "100-continue");

            if (columns != null && !columns.isEmpty()) {
                conn.setRequestProperty("columns", columns);
            }

            byte[] dataBytes = csvData.getBytes();
            conn.setRequestProperty("Content-Length", String.valueOf(dataBytes.length));

            try (OutputStream os = conn.getOutputStream()) {
                os.write(dataBytes);
                os.flush();
            }

            int responseCode = conn.getResponseCode();
            if (responseCode != 200) {
                String errorMsg = readStream(conn.getErrorStream());
                log.error("Stream Load failed, HTTP status: {}, error: {}", responseCode, errorMsg);
                throw new BusinessException("Stream Load失败, HTTP状态码: " + responseCode);
            }

            String responseBody;
            try (java.io.BufferedReader reader = new java.io.BufferedReader(
                    new java.io.InputStreamReader(conn.getInputStream()))) {
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
                responseBody = sb.toString();
            }

            com.fasterxml.jackson.databind.ObjectMapper mapper = OBJECT_MAPPER;
            try {
                com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(responseBody);
                String status = root.has("Status") ? root.get("Status").asText() : "";
                if (!"Success".equalsIgnoreCase(status) && !"Publish Timeout".equalsIgnoreCase(status)) {
                    String msg = root.has("Message") ? root.get("Message").asText() : "";
                    log.error("Stream Load failed, response: {}", responseBody);
                    throw new BusinessException("Stream Load失败");
                }
                if (root.has("NumberLoadedRows")) {
                    return root.get("NumberLoadedRows").asInt();
                }
            } catch (BusinessException e) {
                throw e;
            } catch (Exception e) {
                log.warn("Failed to parse Stream Load response: {}", e.getMessage());
            }

            return -1;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Stream Load failed for table {} on dataSourceId={}", tableName, dataSourceId, e);
            throw new BusinessException("Stream Load执行失败: " + e.getMessage(), e);
        } finally {
            if (conn != null) {
                conn.disconnect();
            }
        }
    }

    private int dorisFallback(Long dataSourceId, String tableName, String csvData, String columns, Throwable t) {
        log.error("Doris circuit breaker fallback triggered for table {} on dataSourceId={}: {}", tableName, dataSourceId, t.getMessage());
        throw new BusinessException("Stream Load服务暂时不可用: " + t.getMessage(), t);
    }

    @Override
    public DorisDTO.QueryStats getQueryStats(Long dataSourceId) {
        DataSource ds = getDataSource(dataSourceId);

        DorisDTO.QueryStats stats = new DorisDTO.QueryStats();

        try (Connection conn = getConnection(ds);
             Statement stmt = conn.createStatement()) {

            try {
                ResultSet rs = stmt.executeQuery("SHOW RUNNING QUERIES");
                int activeCount = 0;
                while (rs.next()) {
                    activeCount++;
                }
                stats.setActiveQueries(activeCount);
            } catch (Exception e) {
                log.warn("SHOW RUNNING QUERIES not supported: {}", e.getMessage());
                stats.setActiveQueries(0);
            }

        } catch (Exception e) {
            log.error("获取Doris查询统计失败", e);
            throw new BusinessException("获取Doris查询统计失败: " + e.getMessage(), e);
        }

        return stats;
    }

    @Override
    public List<Map<String, Object>> queryWithPartitionPruning(Long dataSourceId, String sql, List<Object> params) {
        DataSource ds = getDataSource(dataSourceId);

        try (Connection conn = getConnection(ds);
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            if (params != null) {
                for (int i = 0; i < params.size(); i++) {
                    stmt.setObject(i + 1, params.get(i));
                }
            }

            ResultSet rs = stmt.executeQuery();
            List<Map<String, Object>> results = new ArrayList<>();
            int colCount = rs.getMetaData().getColumnCount();

            while (rs.next()) {
                Map<String, Object> row = new LinkedHashMap<>();
                for (int i = 1; i <= colCount; i++) {
                    row.put(rs.getMetaData().getColumnLabel(i), rs.getObject(i));
                }
                results.add(row);
            }

            return results;
        } catch (Exception e) {
            log.error("Doris query failed for dataSourceId={}", dataSourceId, e);
            throw new BusinessException("Doris查询失败: " + e.getMessage(), e);
        }
    }

    private DataSource getDataSource(Long dataSourceId) {
        DataSource ds = dataSourceMapper.selectById(dataSourceId);
        if (ds == null) {
            throw new BusinessException(404, "数据源不存在");
        }
        return ds;
    }

    private void validateTableName(String tableName) {
        if (tableName == null || !tableName.matches("^[a-zA-Z_][a-zA-Z0-9_]*$")) {
            throw new BusinessException("非法表名: " + tableName);
        }
    }

    private void validateColumnName(String columnName) {
        if (columnName == null || !columnName.matches("^[a-zA-Z_][a-zA-Z0-9_]*$")) {
            throw new BusinessException("非法列名: " + columnName);
        }
    }

    private String escapeSqlString(String value) {
        if (value == null) return "";
        return value.replace("'", "''").replace("\\", "\\\\");
    }

    private String readStream(java.io.InputStream inputStream) {
        if (inputStream == null) return "";
        try (java.io.BufferedReader reader = new java.io.BufferedReader(
                new java.io.InputStreamReader(inputStream))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            return sb.toString();
        } catch (Exception e) {
            log.error("Failed to execute Doris query", e);
            return "";
        }
    }

    private String buildJdbcUrl(DataSource ds) {
        int port = ds.getPort() != null ? ds.getPort() : 9030;
        return String.format("jdbc:mysql://%s:%d/%s?useSSL=false&serverTimezone=Asia/Shanghai",
                ds.getHost(), port, ds.getDatabaseName());
    }

    private Connection getConnection(DataSource ds) {
        if (ds.getPassword() != null && !ds.getPassword().isEmpty() && !aesUtil.isEncrypted(ds.getPassword())) {
            ds.setPassword(aesUtil.encrypt(ds.getPassword()));
            dataSourceMapper.updateById(ds);
            log.info("Migrated plaintext password to encrypted for Doris dataSource id={}", ds.getId());
        }
        reEncryptPasswordIfNeeded(ds);
        String currentHash = ds.getHost() + ":" + ds.getPort() + ":" + ds.getUsername() + ":" + ds.getPassword();
        String cachedHash = poolCredentialHash.get(ds.getId());
        if (cachedHash != null && !cachedHash.equals(currentHash)) {
            HikariDataSource oldPool = poolCache.remove(ds.getId());
            if (oldPool != null && !oldPool.isClosed()) {
                oldPool.close();
                log.info("Evicted HikariCP pool for Doris dataSource {} due to credential change", ds.getId());
            }
            poolCredentialHash.remove(ds.getId());
        }

        HikariDataSource pool = poolCache.computeIfAbsent(ds.getId(), id -> {
            HikariDataSource hds = new HikariDataSource();
            hds.setJdbcUrl(buildJdbcUrl(ds));
            hds.setUsername(ds.getUsername());
            hds.setPassword(aesUtil.decrypt(ds.getPassword()));
            hds.setMaximumPoolSize(5);
            hds.setMinimumIdle(1);
            hds.setIdleTimeout(300000);
            hds.setMaxLifetime(600000);
            hds.setConnectionTimeout(10000);
            hds.setPoolName("doris-pool-" + id);
            poolCredentialHash.put(id, currentHash);
            log.info("Created HikariCP pool for Doris dataSource {}", id);
            return hds;
        });
        try {
            return pool.getConnection();
        } catch (Exception e) {
            poolCache.remove(ds.getId());
            poolCredentialHash.remove(ds.getId());
            if (!pool.isClosed()) pool.close();
            log.error("Failed to get Doris connection for dataSourceId={}", ds.getId(), e);
            throw new BusinessException("获取Doris连接失败: " + e.getMessage(), e);
        }
    }

    private String buildCreateTableDDL(DorisDTO.CreateTableRequest request) {
        StringBuilder ddl = new StringBuilder();
        ddl.append("CREATE TABLE IF NOT EXISTS `").append(request.getTableName()).append("` (\n");

        List<String> keyColumns = new ArrayList<>();
        List<String> columnDefs = new ArrayList<>();
        for (DorisDTO.ColumnDef col : request.getColumns()) {
            validateColumnName(col.getName());
            StringBuilder colDef = new StringBuilder();
            colDef.append("  `").append(col.getName()).append("` ").append(col.getType());
            if (!col.isNullable()) {
                colDef.append(" NOT NULL");
            }
            if (col.getComment() != null && !col.getComment().isEmpty()) {
                colDef.append(" COMMENT '").append(escapeSqlString(col.getComment())).append("'");
            }
            columnDefs.add(colDef.toString());
            if (col.isKey()) {
                keyColumns.add("`" + col.getName() + "`");
            }
        }
        ddl.append(String.join(",\n", columnDefs));

        if (request.getComment() != null && !request.getComment().isEmpty()) {
            ddl.append(",\n  ").append("COMMENT '").append(escapeSqlString(request.getComment())).append("'");
        }

        ddl.append("\n) ENGINE=OLAP\n");

        if (!keyColumns.isEmpty()) {
            ddl.append("DUPLICATE KEY(").append(String.join(", ", keyColumns)).append(")\n");
        } else if (!request.getColumns().isEmpty()) {
            ddl.append("DUPLICATE KEY(`").append(request.getColumns().get(0).getName()).append("`)\n");
        }

        if (request.getPartitionType() != null && !"UNPARTITIONED".equalsIgnoreCase(request.getPartitionType())
                && request.getPartitionColumn() != null) {
            ddl.append("PARTITION BY RANGE(`").append(request.getPartitionColumn()).append("`)\n");
            ddl.append("()\n");
        }

        String distType = request.getDistributionType() != null ? request.getDistributionType() : "HASH";
        List<String> distCols = request.getDistributionColumns() != null ? request.getDistributionColumns()
                : request.getColumns().stream().filter(DorisDTO.ColumnDef::isKey).map(c -> c.getName())
                        .collect(Collectors.toList());
        if (distCols.isEmpty() && !request.getColumns().isEmpty()) {
            distCols = List.of(request.getColumns().get(0).getName());
        }

        int buckets = request.getBuckets() > 0 ? request.getBuckets() : 10;
        String replicationNum = request.getReplicationNum() != null ? request.getReplicationNum() : "1";

        if ("RANDOM".equalsIgnoreCase(distType)) {
            ddl.append("DISTRIBUTED BY RANDOM BUCKETS ").append(buckets).append("\n");
        } else {
            ddl.append("DISTRIBUTED BY HASH(")
                    .append(distCols.stream().map(c -> "`" + c + "`").collect(Collectors.joining(", ")))
                    .append(") BUCKETS ").append(buckets).append("\n");
        }

        ddl.append("PROPERTIES (\n  \"replication_num\" = \"").append(replicationNum).append("\"\n)");

        return ddl.toString();
    }

    private void parseCreateDdl(String ddl, DorisDTO.TableInfo tableInfo) {
        try {
            if (ddl.contains("PARTITION BY RANGE")) {
                DorisDTO.PartitionInfo partitionInfo = new DorisDTO.PartitionInfo();
                partitionInfo.setType("RANGE");
                partitionInfo.setPartitions(new ArrayList<>());

                int idx = ddl.indexOf("PARTITION BY RANGE(");
                int endIdx = ddl.indexOf(")", idx);
                if (idx > 0 && endIdx > idx) {
                    String col = ddl.substring(idx + "PARTITION BY RANGE(".length(), endIdx).replace("`", "").trim();
                    partitionInfo.setPartitionColumn(col);
                }
                tableInfo.setPartitionInfo(partitionInfo);
            } else {
                DorisDTO.PartitionInfo partitionInfo = new DorisDTO.PartitionInfo();
                partitionInfo.setType("UNPARTITIONED");
                tableInfo.setPartitionInfo(partitionInfo);
            }

            if (ddl.contains("DISTRIBUTED BY HASH")) {
                DorisDTO.DistributionInfo distInfo = new DorisDTO.DistributionInfo();
                distInfo.setType("HASH");
                int idx = ddl.indexOf("DISTRIBUTED BY HASH(");
                int endIdx = ddl.indexOf(")", idx);
                if (idx > 0 && endIdx > idx) {
                    String cols = ddl.substring(idx + "DISTRIBUTED BY HASH(".length(), endIdx)
                            .replace("`", "").trim();
                    distInfo.setBucketColumns(Arrays.asList(cols.split("\\s*,\\s*")));
                }
                int bucketIdx = ddl.indexOf("BUCKETS ", idx > 0 ? idx : 0);
                if (bucketIdx > 0) {
                    String sub = ddl.substring(bucketIdx + "BUCKETS ".length());
                    distInfo.setBuckets(Integer.parseInt(sub.trim().split("[\\s\\n]+")[0]));
                }
                tableInfo.setDistributionInfo(distInfo);
            } else if (ddl.contains("DISTRIBUTED BY RANDOM")) {
                DorisDTO.DistributionInfo distInfo = new DorisDTO.DistributionInfo();
                distInfo.setType("RANDOM");
                tableInfo.setDistributionInfo(distInfo);
            }
        } catch (Exception e) {
            log.warn("Failed to parse DDL for distribution/partition info: {}", e.getMessage());
        }
    }

    private void reEncryptPasswordIfNeeded(DataSource ds) {
        if (ds.getPassword() != null && aesUtil.isLegacyEncrypted(ds.getPassword())) {
            ds.setPassword(aesUtil.reEncryptIfNeeded(ds.getPassword()));
            dataSourceMapper.updateById(ds);
            log.info("Re-encrypted legacy password to GCM for Doris dataSource id={}", ds.getId());
        }
    }
}
