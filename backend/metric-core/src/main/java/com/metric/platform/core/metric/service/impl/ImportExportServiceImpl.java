package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.core.metric.service.ImportExportService;
import com.metric.platform.infra.persistence.entity.MetricOrganization;
import com.metric.platform.infra.persistence.mapper.MetricOrganizationMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ImportExportServiceImpl implements ImportExportService {

    private final MetricOrganizationMapper organizationMapper;

    @Override
    public String exportOrganization() {
        List<MetricOrganization> organizations = organizationMapper.selectList(
                new LambdaQueryWrapper<MetricOrganization>()
                        .orderByAsc(MetricOrganization::getOrgLevel)
                        .orderByAsc(MetricOrganization::getSortOrder)
        );

        StringBuilder csv = new StringBuilder();
        csv.append("id,org_code,org_name,parent_id,org_level,sort_order\n");

        for (MetricOrganization org : organizations) {
            csv.append(org.getId()).append(",");
            csv.append(escapeCsv(org.getOrgCode())).append(",");
            csv.append(escapeCsv(org.getOrgName())).append(",");
            csv.append(org.getParentId()).append(",");
            csv.append(org.getOrgLevel()).append(",");
            csv.append(org.getSortOrder()).append("\n");
        }

        return csv.toString();
    }

    @Override
    @Transactional
    public Map<String, Object> importOrganization(String csvContent) {
        Map<String, Object> result = new HashMap<>();
        int successCount = 0;
        int updateCount = 0;
        int failCount = 0;
        List<String> errors = new ArrayList<>();

        String[] lines = csvContent.split("\n");
        if (lines.length <= 1) {
            result.put("successCount", 0);
            result.put("updateCount", 0);
            result.put("failCount", 0);
            result.put("errors", List.of("CSV文件为空或只有表头"));
            return result;
        }

        for (int i = 1; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.isEmpty()) continue;

            try {
                String[] fields = parseCsvLine(line);
                if (fields.length < 3) {
                    failCount++;
                    errors.add("行 " + (i + 1) + ": 字段数不足，至少需要 org_code, org_name, parent_id");
                    continue;
                }

                String orgCode = fields[1].trim();
                String orgName = fields[2].trim();
                Long parentId = 0L;
                Integer orgLevel = 1;
                Integer sortOrder = i;

                if (fields.length > 3 && !fields[3].trim().isEmpty()) {
                    parentId = Long.parseLong(fields[3].trim());
                }
                if (fields.length > 4 && !fields[4].trim().isEmpty()) {
                    orgLevel = Integer.parseInt(fields[4].trim());
                }
                if (fields.length > 5 && !fields[5].trim().isEmpty()) {
                    sortOrder = Integer.parseInt(fields[5].trim());
                }

                MetricOrganization existing = organizationMapper.selectOne(
                        new LambdaQueryWrapper<MetricOrganization>()
                                .eq(MetricOrganization::getOrgCode, orgCode)
                                .last("LIMIT 1")
                );

                if (existing != null) {
                    existing.setOrgName(orgName);
                    existing.setParentId(parentId);
                    existing.setOrgLevel(orgLevel);
                    existing.setSortOrder(sortOrder);
                    organizationMapper.updateById(existing);
                    updateCount++;
                } else {
                    MetricOrganization newOrg = new MetricOrganization();
                    newOrg.setOrgCode(orgCode);
                    newOrg.setOrgName(orgName);
                    newOrg.setParentId(parentId);
                    newOrg.setOrgLevel(orgLevel);
                    newOrg.setSortOrder(sortOrder);
                    organizationMapper.insert(newOrg);
                    successCount++;
                }
            } catch (NumberFormatException e) {
                failCount++;
                errors.add("行 " + (i + 1) + ": 数字格式错误");
                log.error("Import organization line {} number format error", i + 1, e);
            } catch (Exception e) {
                failCount++;
                errors.add("行 " + (i + 1) + ": 导入失败");
                log.error("Import organization line {} failed", i + 1, e);
            }
        }

        result.put("successCount", successCount);
        result.put("updateCount", updateCount);
        result.put("failCount", failCount);
        result.put("errors", errors);
        return result;
    }

    private String escapeCsv(String value) {
        if (value == null) return "";
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }

    private String[] parseCsvLine(String line) {
        List<String> fields = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;

        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);

            if (c == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (c == ',' && !inQuotes) {
                fields.add(current.toString());
                current = new StringBuilder();
            } else {
                current.append(c);
            }
        }
        fields.add(current.toString());

        return fields.toArray(new String[0]);
    }
}
