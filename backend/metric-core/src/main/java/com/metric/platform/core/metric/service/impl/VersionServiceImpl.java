package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.metric.service.VersionService;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.entity.MetricVersion;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import com.metric.platform.infra.persistence.mapper.MetricVersionMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class VersionServiceImpl implements VersionService {

    private final MetricVersionMapper metricVersionMapper;
    private final MetricDefinitionMapper metricDefinitionMapper;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public void rollback(Long metricId, Long versionId) {
        MetricDefinition current = metricDefinitionMapper.selectById(metricId);
        if (current == null) {
            throw new BusinessException(404, "指标不存在");
        }

        MetricVersion targetVersion = metricVersionMapper.selectById(versionId);
        if (targetVersion == null) {
            throw new BusinessException(404, "版本不存在");
        }

        if (!targetVersion.getMetricId().equals(metricId)) {
            throw new BusinessException(400, "版本与指标不匹配");
        }

        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> snapshotData = objectMapper.readValue(
                    targetVersion.getSnapshotData(), Map.class);

            if (snapshotData.containsKey("metricName")) {
                current.setMetricName((String) snapshotData.get("metricName"));
            }
            if (snapshotData.containsKey("aliasName")) {
                current.setAliasName((String) snapshotData.get("aliasName"));
            }
            if (snapshotData.containsKey("description")) {
                current.setDescription((String) snapshotData.get("description"));
            }
            if (snapshotData.containsKey("sqlQuery")) {
                current.setSqlQuery((String) snapshotData.get("sqlQuery"));
            }
            if (snapshotData.containsKey("sqlCalculate")) {
                current.setSqlCalculate((String) snapshotData.get("sqlCalculate"));
            }
            if (snapshotData.containsKey("businessDomain")) {
                current.setBusinessDomain((String) snapshotData.get("businessDomain"));
            }
            if (snapshotData.containsKey("category")) {
                current.setCategory((String) snapshotData.get("category"));
            }
            if (snapshotData.containsKey("unit")) {
                current.setUnit((String) snapshotData.get("unit"));
            }

            String oldVersion = current.getCurrentVersion();
            current.setCurrentVersion(targetVersion.getVersionNumber() + ".0");
            current.setUpdatedAt(LocalDateTime.now());
            metricDefinitionMapper.updateById(current);

            createVersionSnapshot(current, "回滚到版本 " + targetVersion.getVersionNumber());

            log.info("Metric rolled back: metricId={}, from={}, to={}",
                    metricId, oldVersion, current.getCurrentVersion());

        } catch (Exception e) {
            log.error("Failed to rollback metric {} to version {}", metricId, versionId, e);
            throw new BusinessException(500, "回滚失败: " + e.getMessage(), e);
        }
    }

    @Override
    public Map<String, Object> getVersions(Long metricId) {
        LambdaQueryWrapper<MetricVersion> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(MetricVersion::getMetricId, metricId)
               .orderByDesc(MetricVersion::getVersionNumber);

        List<MetricVersion> versions = metricVersionMapper.selectList(wrapper);

        MetricDefinition metric = metricDefinitionMapper.selectById(metricId);
        String currentVersion = metric != null ? metric.getCurrentVersion() : "1.0";

        List<Map<String, Object>> versionList = versions.stream()
                .map(v -> {
                    Map<String, Object> item = new HashMap<>();
                    item.put("id", v.getId());
                    item.put("versionNumber", v.getVersionNumber());
                    item.put("changeDescription", v.getChangeDescription());
                    item.put("createdBy", v.getCreatedByName());
                    item.put("createdAt", v.getCreatedAt());
                    item.put("isCurrent", v.getVersionNumber().equals(currentVersion));
                    return item;
                })
                .collect(Collectors.toList());

        Map<String, Object> result = new HashMap<>();
        result.put("metricId", metricId);
        result.put("currentVersion", currentVersion);
        result.put("versions", versionList);
        return result;
    }

    private void createVersionSnapshot(MetricDefinition metric, String changeDescription) {
        try {
            Map<String, Object> snapshot = new HashMap<>();
            snapshot.put("metricName", metric.getMetricName());
            snapshot.put("aliasName", metric.getAliasName());
            snapshot.put("description", metric.getDescription());
            snapshot.put("sqlQuery", metric.getSqlQuery());
            snapshot.put("sqlCalculate", metric.getSqlCalculate());
            snapshot.put("businessDomain", metric.getBusinessDomain());
            snapshot.put("category", metric.getCategory());
            snapshot.put("unit", metric.getUnit());

            String[] versionParts = metric.getCurrentVersion().split("\\.");
            int nextVersion = Integer.parseInt(versionParts[0]) + 1;

            MetricVersion version = new MetricVersion();
            version.setMetricId(metric.getId());
            version.setMetricCode(metric.getMetricCode());
            version.setMetricName(metric.getMetricName());
            version.setVersionNumber(nextVersion + ".0");
            version.setChangeDescription(changeDescription);
            version.setSnapshotData(objectMapper.writeValueAsString(snapshot));
            version.setCreatedBy(getCurrentUserId());
            version.setCreatedByName("System");
            version.setCreatedAt(LocalDateTime.now());

            metricVersionMapper.insert(version);

        } catch (Exception e) {
            log.warn("Failed to create version snapshot for metric {}: {}", metric.getId(), e.getMessage());
        }
    }

    private Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getDetails() instanceof Long) {
            return (Long) authentication.getDetails();
        }
        return 1L;
    }
}
