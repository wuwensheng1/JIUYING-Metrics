package com.metric.platform.core.permission.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.permission.service.PermissionSyncService;
import com.metric.platform.core.system.service.UserMappingService;
import com.metric.platform.infra.persistence.entity.DataPermissionPolicy;
import com.metric.platform.infra.persistence.entity.UserMapping;
import com.metric.platform.infra.persistence.mapper.DataPermissionPolicyMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.*;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class PermissionSyncServiceImpl implements PermissionSyncService {

    private static final Set<String> ALLOWED_FILTER_FIELDS = Set.of(
            "business_domain", "dimension_type", "dimension_value",
            "metric_code", "metric_name", "stat_date", "org_id", "dept_id", "region");

    private final DataPermissionPolicyMapper permissionMapper;
    private final SuperSonicProxyService superSonicProxy;
    private final UserMappingService userMappingService;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public int syncPermissionsToSuperSonic() {
        List<DataPermissionPolicy> policies = permissionMapper.selectList(
                new LambdaQueryWrapper<DataPermissionPolicy>()
                        .eq(DataPermissionPolicy::getStatus, "active")
                        .eq(DataPermissionPolicy::getDeleted, 0));

        int synced = 0;
        for (DataPermissionPolicy policy : policies) {
            try {
                synced += syncPermissionToSuperSonic(policy);
            } catch (Exception e) {
                log.warn("Failed to sync permission {}: {}", policy.getName(), e.getMessage());
            }
        }
        return synced;
    }

    @Override
    public int syncPermissionToSuperSonic(DataPermissionPolicy policy) {
        if (!superSonicProxy.isEnabled()) return 0;

        int synced = 0;
        String policyType = policy.getPolicyType();

        switch (policyType) {
            case "dataset":
                synced += syncDataSetPermission(policy);
                break;
            case "column":
                synced += syncColumnPermission(policy);
                break;
            case "row":
                synced += syncRowPermission(policy);
                break;
            default:
                log.warn("Unknown permission type: {}", policyType);
        }

        return synced;
    }

    @Override
    public int syncAllActivePermissions() {
        return syncPermissionsToSuperSonic();
    }

    @Override
    public List<DataPermissionPolicy> getUnsyncedPermissions() {
        return permissionMapper.selectList(
                new LambdaQueryWrapper<DataPermissionPolicy>()
                        .eq(DataPermissionPolicy::getStatus, "active")
                        .eq(DataPermissionPolicy::getDeleted, 0));
    }

    @Override
    public void assignDataSetAdmin(Long dataSetId, Long superSonicUserId) {
        updateDataSetAccess(dataSetId, superSonicUserId, "admins");
    }

    @Override
    public void assignDataSetViewer(Long dataSetId, Long superSonicUserId) {
        updateDataSetAccess(dataSetId, superSonicUserId, "viewers");
    }

    @Override
    public void removeDataSetAccess(Long dataSetId, Long superSonicUserId) {
        try {
            JsonNode dataSetList = superSonicProxy.callApi(
                    "/api/semantic/dataSet/getDataSetList?domainId=5", null, "GET");
            JsonNode data = dataSetList.has("data") ? dataSetList.get("data") : dataSetList;

            if (data.isArray()) {
                for (JsonNode ds : data) {
                    if (ds.path("id").asLong() == dataSetId) {
                        Map<String, Object> updateConfig = objectMapper.convertValue(ds, Map.class);

                        removeUserIdFromList(updateConfig, "admins", superSonicUserId);
                        removeUserIdFromList(updateConfig, "viewers", superSonicUserId);

                        superSonicProxy.callApi(
                                "/api/semantic/dataSet/createOrUpdateDataSet",
                                objectMapper.writeValueAsString(updateConfig));
                        break;
                    }
                }
            }
        } catch (Exception e) {
            log.error("Failed to remove DataSet access", e);
        }
    }

    private int syncDataSetPermission(DataPermissionPolicy policy) {
        Long ssUserId = resolveSuperSonicUserId(policy.getRoleId());
        if (ssUserId == null) {
            log.warn("Cannot resolve SuperSonic user for roleId={}", policy.getRoleId());
            return 0;
        }

        Long dataSetId = resolveDataSetId(policy);
        if (dataSetId == null) {
            log.warn("Cannot resolve DataSet for metricId={}", policy.getMetricId());
            return 0;
        }

        String accessLevel = "viewers";
        if ("admin".equalsIgnoreCase(policy.getFilterValue())
                || "管理员".equals(policy.getFilterValue())
                || "full".equalsIgnoreCase(policy.getFilterValue())) {
            accessLevel = "admins";
        }

        updateDataSetAccess(dataSetId, ssUserId, accessLevel);
        return 1;
    }

    private int syncColumnPermission(DataPermissionPolicy policy) {
        log.info("Column-level permission sync for field={}, rule={} - applied via query-time masking",
                policy.getFieldName(), policy.getMaskRule());
        return 1;
    }

    private int syncRowPermission(DataPermissionPolicy policy) {
        if (!StringUtils.hasText(policy.getFilterField())
                || !StringUtils.hasText(policy.getFilterValue())) {
            return 0;
        }

        try {
            Long dataSetId = resolveDataSetId(policy);
            if (dataSetId == null) return 0;

            JsonNode dataSetList = superSonicProxy.callApi(
                    "/api/semantic/dataSet/getDataSetList?domainId=5", null, "GET");
            JsonNode data = dataSetList.has("data") ? dataSetList.get("data") : dataSetList;

            if (data.isArray()) {
                for (JsonNode ds : data) {
                    if (ds.path("id").asLong() == dataSetId) {
                        Map<String, Object> updateConfig = objectMapper.convertValue(ds, Map.class);

                        String filterField = policy.getFilterField();
                        if (!ALLOWED_FILTER_FIELDS.contains(filterField)) {
                            log.warn("Invalid filterField '{}' in policy {}, skipping", filterField, policy.getId());
                            return 0;
                        }
                        String filterValue = policy.getFilterValue().replace("'", "''");
                        String filterSql = filterField + " = '" + filterValue + "'";
                        updateConfig.put("filterSql", filterSql);

                        superSonicProxy.callApi(
                                "/api/semantic/dataSet/createOrUpdateDataSet",
                                objectMapper.writeValueAsString(updateConfig));
                        return 1;
                    }
                }
            }
        } catch (Exception e) {
            log.error("Failed to sync row permission: {}", e.getMessage());
        }
        return 0;
    }

    private void updateDataSetAccess(Long dataSetId, Long superSonicUserId, String accessField) {
        try {
            JsonNode dataSetList = superSonicProxy.callApi(
                    "/api/semantic/dataSet/getDataSetList?domainId=5", null, "GET");
            JsonNode data = dataSetList.has("data") ? dataSetList.get("data") : dataSetList;

            if (data.isArray()) {
                for (JsonNode ds : data) {
                    if (ds.path("id").asLong() == dataSetId) {
                        Map<String, Object> updateConfig = objectMapper.convertValue(ds, Map.class);

                        List<Long> accessList = (List<Long>) updateConfig.getOrDefault(accessField, new ArrayList<>());
                        if (accessList == null) accessList = new ArrayList<>();
                        if (!accessList.contains(superSonicUserId)) {
                            accessList.add(superSonicUserId);
                        }
                        updateConfig.put(accessField, accessList);

                        superSonicProxy.callApi(
                                "/api/semantic/dataSet/createOrUpdateDataSet",
                                objectMapper.writeValueAsString(updateConfig));
                        break;
                    }
                }
            }
        } catch (Exception e) {
            log.error("Failed to update DataSet access: {}", e.getMessage());
        }
    }

    private void removeUserIdFromList(Map<String, Object> config, String field, Long userId) {
        Object listObj = config.get(field);
        if (listObj instanceof List) {
            List<Long> list = (List<Long>) listObj;
            list.remove(userId);
            config.put(field, list);
        }
    }

    private Long resolveSuperSonicUserId(Long roleId) {
        List<UserMapping> mappings = userMappingService.listAll();
        for (UserMapping m : mappings) {
            if ("synced".equals(m.getSyncStatus()) && m.getSupersonicUserId() != null) {
                return m.getSupersonicUserId();
            }
        }
        return null;
    }

    private Long resolveDataSetId(DataPermissionPolicy policy) {
        Long metricId = policy.getMetricId();
        if (metricId == null) {
            log.warn("Policy {} has no metricId, cannot resolve dataSetId", policy.getId());
            return null;
        }

        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic未启用, 无法解析dataSetId");
            return null;
        }

        try {
            JsonNode metricResp = superSonicProxy.callApi(
                    "/api/semantic/metric/getMetric?id=" + metricId, null, "GET");
            JsonNode metricData = metricResp.has("data") ? metricResp.get("data") : metricResp;

            if (metricData.has("dataSetId") && metricData.get("dataSetId").asLong() > 0) {
                return metricData.get("dataSetId").asLong();
            }

            long domainId = metricData.path("domainId").asLong();
            if (domainId > 0) {
                JsonNode dataSetList = superSonicProxy.callApi(
                        "/api/semantic/dataSet/getDataSetList?domainId=" + domainId, null, "GET");
                JsonNode data = dataSetList.has("data") ? dataSetList.get("data") : dataSetList;

                if (data.isArray()) {
                    for (JsonNode ds : data) {
                        JsonNode metricsNode = ds.path("metrics");
                        if (metricsNode.isArray()) {
                            for (JsonNode m : metricsNode) {
                                if (m.path("id").asLong() == metricId) {
                                    return ds.path("id").asLong();
                                }
                            }
                        }
                        JsonNode metricIdsNode = ds.path("metricIds");
                        if (metricIdsNode.isArray()) {
                            for (JsonNode mid : metricIdsNode) {
                                if (mid.asLong() == metricId) {
                                    return ds.path("id").asLong();
                                }
                            }
                        }
                    }
                }
            }

            log.warn("Cannot find dataSet for metricId={}", metricId);
            return null;
        } catch (Exception e) {
            log.error("Failed to resolve dataSetId for metricId={}", metricId, e);
            return null;
        }
    }
}
