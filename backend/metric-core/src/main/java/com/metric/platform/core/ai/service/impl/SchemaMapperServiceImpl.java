package com.metric.platform.core.ai.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.core.ai.service.SchemaMapperService;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class SchemaMapperServiceImpl implements SchemaMapperService {

    private final MetricDefinitionMapper metricDefinitionMapper;

    private final Map<String, MappingEntry> termMappings = new ConcurrentHashMap<>();
    private volatile long lastRefreshTime = 0;
    private static final long REFRESH_INTERVAL_MS = 300000;

    private static final Map<String, String> BUILTIN_ALIASES = Map.ofEntries(
            Map.entry("日活", "DAU"),
            Map.entry("日活跃用户", "DAU"),
            Map.entry("月活", "MAU"),
            Map.entry("月活跃用户", "MAU"),
            Map.entry("销售额", "sales_revenue"),
            Map.entry("营收", "sales_revenue"),
            Map.entry("收入", "sales_revenue"),
            Map.entry("产量", "prod_output"),
            Map.entry("生产量", "prod_output"),
            Map.entry("能耗", "energy_consumption"),
            Map.entry("合格率", "quality_rate"),
            Map.entry("质量率", "quality_rate"),
            Map.entry("库存", "inventory_level"),
            Map.entry("库存量", "inventory_level"),
            Map.entry("环比", "MOM_CHANGE"),
            Map.entry("同比", "YOY_CHANGE"),
            Map.entry("转化率", "CONVERSION_RATE"),
            Map.entry("客单价", "ARPU"),
            Map.entry("留存", "RETENTION_D7"),
            Map.entry("缺陷率", "DEFECT_RATE"),
            Map.entry("GMV", "GMV_TOTAL"),
            Map.entry("成交额", "GMV_TOTAL"),
            Map.entry("订单数", "ORDER_COUNT"),
            Map.entry("增长率", "REVENUE_GROWTH")
    );

    @Override
    public String rewriteQuery(String originalQuery) {
        ensureMappingsRefreshed();

        String rewritten = originalQuery;
        for (Map.Entry<String, MappingEntry> entry : termMappings.entrySet()) {
            String alias = entry.getKey();
            MappingEntry mapping = entry.getValue();

            Pattern pattern = Pattern.compile(alias, Pattern.CASE_INSENSITIVE);
            Matcher matcher = pattern.matcher(rewritten);
            if (matcher.find()) {
                if (!alias.equalsIgnoreCase(mapping.standardName)) {
                    rewritten = matcher.replaceAll(mapping.standardName);
                    log.debug("Schema mapping: '{}' -> '{}' in query", alias, mapping.standardName);
                }
            }
        }

        return rewritten;
    }

    @Override
    public Map<String, Object> mapMetricTerm(String term) {
        ensureMappingsRefreshed();

        MappingEntry entry = termMappings.get(term.toLowerCase());
        if (entry != null) {
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("alias", term);
            result.put("standardName", entry.standardName);
            result.put("metricCode", entry.metricCode);
            return result;
        }

        for (Map.Entry<String, MappingEntry> e : termMappings.entrySet()) {
            if (term.toLowerCase().contains(e.getKey())) {
                Map<String, Object> result = new LinkedHashMap<>();
                result.put("alias", term);
                result.put("standardName", e.getValue().standardName);
                result.put("metricCode", e.getValue().metricCode);
                return result;
            }
        }

        return Map.of("alias", term, "standardName", term, "metricCode", "");
    }

    private static int idCounter = 0;

    @Override
    public List<Map<String, Object>> getMetricTermMappings() {
        ensureMappingsRefreshed();

        List<Map<String, Object>> result = new ArrayList<>();
        for (Map.Entry<String, MappingEntry> entry : termMappings.entrySet()) {
            Map<String, Object> mapping = new LinkedHashMap<>();
            mapping.put("id", ++idCounter);
            mapping.put("term", entry.getKey());
            mapping.put("standardTerm", entry.getValue().standardName);
            mapping.put("category", entry.getValue().metricCode != null && !entry.getValue().metricCode.isEmpty() ? "metric" : "dimension");
            mapping.put("metricCode", entry.getValue().metricCode);
            result.add(mapping);
        }
        idCounter = 0;
        return result;
    }

    @Override
    public void addMetricTermMapping(String alias, String standardName, String metricCode) {
        termMappings.put(alias.toLowerCase(), new MappingEntry(standardName, metricCode));
    }

    @Override
    public void updateMetricTermMapping(String alias, String standardName, String metricCode) {
        String key = alias.toLowerCase();
        if (termMappings.containsKey(key)) {
            termMappings.put(key, new MappingEntry(standardName, metricCode));
        } else {
            termMappings.put(key, new MappingEntry(standardName, metricCode));
        }
    }

    @Override
    public void deleteMetricTermMapping(String alias) {
        termMappings.remove(alias.toLowerCase());
    }

    @Override
    public Map<String, Object> rewriteQueryWithDetails(String originalQuery) {
        ensureMappingsRefreshed();

        String rewritten = originalQuery;
        List<Map<String, Object>> appliedMappings = new ArrayList<>();
        int idSeq = 0;

        for (Map.Entry<String, MappingEntry> entry : termMappings.entrySet()) {
            String alias = entry.getKey();
            MappingEntry mapping = entry.getValue();

            Pattern pattern = Pattern.compile(alias, Pattern.CASE_INSENSITIVE);
            Matcher matcher = pattern.matcher(rewritten);
            if (matcher.find()) {
                if (!alias.equalsIgnoreCase(mapping.standardName)) {
                    rewritten = matcher.replaceAll(mapping.standardName);
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", ++idSeq);
                    m.put("term", alias);
                    m.put("standardTerm", mapping.standardName);
                    m.put("category", "metric");
                    appliedMappings.add(m);
                }
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("originalQuery", originalQuery);
        result.put("rewrittenQuery", rewritten);
        result.put("mappings", appliedMappings);
        return result;
    }

    @Override
    public void refreshMappings() {
        termMappings.clear();

        for (Map.Entry<String, String> builtin : BUILTIN_ALIASES.entrySet()) {
            termMappings.put(builtin.getKey().toLowerCase(),
                    new MappingEntry(builtin.getValue(), builtin.getValue()));
        }

        List<MetricDefinition> metrics = metricDefinitionMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getDeleted, 0));

        for (MetricDefinition metric : metrics) {
            String code = metric.getMetricCode();
            String name = metric.getMetricName();

            termMappings.put(code.toLowerCase(), new MappingEntry(name, code));
            termMappings.put(name.toLowerCase(), new MappingEntry(name, code));

            if (metric.getAliasName() != null && !metric.getAliasName().isEmpty()) {
                for (String alias : metric.getAliasName().split("[,，、]")) {
                    String trimmed = alias.trim();
                    if (!trimmed.isEmpty()) {
                        termMappings.put(trimmed.toLowerCase(), new MappingEntry(name, code));
                    }
                }
            }
        }

        lastRefreshTime = System.currentTimeMillis();
        log.info("Schema mappings refreshed: {} entries", termMappings.size());
    }

    private void ensureMappingsRefreshed() {
        if (termMappings.isEmpty() || System.currentTimeMillis() - lastRefreshTime > REFRESH_INTERVAL_MS) {
            refreshMappings();
        }
    }

    private static class MappingEntry {
        final String standardName;
        final String metricCode;

        MappingEntry(String standardName, String metricCode) {
            this.standardName = standardName;
            this.metricCode = metricCode;
        }
    }
}
