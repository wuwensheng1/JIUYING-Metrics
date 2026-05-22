package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.metric.dto.LineageDTO;
import com.metric.platform.core.metric.service.LineageService;
import com.metric.platform.infra.persistence.entity.*;
import com.metric.platform.infra.persistence.mapper.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LineageServiceImpl implements LineageService {

    private final MetricDefinitionMapper metricDefinitionMapper;
    private final MetricDimensionRelationMapper dimensionRelationMapper;
    private final MetricDerivedRelationMapper derivedRelationMapper;
    private final MetricDimensionMapper dimensionMapper;

    @Override
    public LineageDTO getLineage(String metricCode) {
        MetricDefinition metric = findByCode(metricCode);
        List<LineageDTO.LineageNode> upstream = getUpstream(metricCode);
        List<LineageDTO.LineageNode> downstream = getDownstream(metricCode);

        LineageDTO dto = new LineageDTO();
        dto.setMetricCode(metric.getMetricCode());
        dto.setMetricName(metric.getMetricName());

        List<LineageDTO.LineageNode> allNodes = new ArrayList<>();
        LineageDTO.LineageNode currentNode = buildMetricNode(metric, "ADS");
        allNodes.add(currentNode);
        allNodes.addAll(upstream);
        allNodes.addAll(downstream);
        dto.setNodes(allNodes);

        List<LineageDTO.LineageEdge> edges = new ArrayList<>();
        for (LineageDTO.LineageNode up : upstream) {
            edges.add(buildEdge(up.getId(), currentNode.getId(), "upstream"));
        }
        for (LineageDTO.LineageNode down : downstream) {
            edges.add(buildEdge(currentNode.getId(), down.getId(), "downstream"));
        }
        dto.setEdges(edges);

        return dto;
    }

    @Override
    public List<LineageDTO.LineageNode> getUpstream(String metricCode) {
        MetricDefinition metric = findByCode(metricCode);
        List<LineageDTO.LineageNode> nodes = new ArrayList<>();

        List<MetricDimensionRelation> dimRels = dimensionRelationMapper.selectList(
                new LambdaQueryWrapper<MetricDimensionRelation>().eq(MetricDimensionRelation::getMetricId, metric.getId()));
        for (MetricDimensionRelation rel : dimRels) {
            MetricDimension dim = dimensionMapper.selectById(rel.getDimensionId());
            if (dim != null) {
                nodes.add(buildNode("dim_" + dim.getId(), dim.getDimensionCode(), dim.getDimensionName(),
                        "DWD", "table", dim.getDescription(), dim.getUpdatedAt()));
            }
        }

        List<MetricDerivedRelation> derivedRels = derivedRelationMapper.selectList(
                new LambdaQueryWrapper<MetricDerivedRelation>().eq(MetricDerivedRelation::getDerivedMetricId, metric.getId()));
        for (MetricDerivedRelation rel : derivedRels) {
            MetricDefinition atomic = metricDefinitionMapper.selectById(rel.getAtomicMetricId());
            if (atomic != null) {
                nodes.add(buildMetricNode(atomic, "DWS"));
            }
        }

        return nodes;
    }

    @Override
    public List<LineageDTO.LineageNode> getDownstream(String metricCode) {
        MetricDefinition metric = findByCode(metricCode);
        List<LineageDTO.LineageNode> nodes = new ArrayList<>();

        List<MetricDerivedRelation> derivedRels = derivedRelationMapper.selectList(
                new LambdaQueryWrapper<MetricDerivedRelation>().eq(MetricDerivedRelation::getAtomicMetricId, metric.getId()));
        for (MetricDerivedRelation rel : derivedRels) {
            MetricDefinition derived = metricDefinitionMapper.selectById(rel.getDerivedMetricId());
            if (derived != null) {
                nodes.add(buildMetricNode(derived, "ADS"));
            }
        }

        List<MetricDimensionRelation> dimRels = dimensionRelationMapper.selectList(
                new LambdaQueryWrapper<MetricDimensionRelation>().eq(MetricDimensionRelation::getDimensionId, getAnyDimensionId(metric.getId())));
        for (MetricDimensionRelation rel : dimRels) {
            if (!rel.getMetricId().equals(metric.getId())) {
                MetricDefinition sibling = metricDefinitionMapper.selectById(rel.getMetricId());
                if (sibling != null) {
                    nodes.add(buildMetricNode(sibling, "ADS"));
                }
            }
        }

        return nodes;
    }

    @Override
    public LineageDTO.ImpactAnalysisResult analyzeImpact(String metricCode) {
        MetricDefinition metric = findByCode(metricCode);
        List<LineageDTO.LineageNode> downstream = getDownstream(metricCode);
        List<LineageDTO.LineageNode> upstream = getUpstream(metricCode);

        int impactMetrics = (int) downstream.stream().filter(n -> "metric".equals(n.getType())).count();
        int impactReports = (int) downstream.stream().filter(n -> "report".equals(n.getType())).count();
        int impactTasks = (int) downstream.stream().filter(n -> "task".equals(n.getType())).count();
        int dataSources = (int) upstream.stream().filter(n -> "table".equals(n.getType())).count();
        int impactScore = impactMetrics * 10 + impactReports * 5 + impactTasks * 3 + dataSources * 2;

        List<LineageDTO.KeyPath> keyPaths = downstream.stream()
                .map(n -> {
                    LineageDTO.KeyPath kp = new LineageDTO.KeyPath();
                    kp.setCode(n.getCode());
                    kp.setName(n.getName());
                    return kp;
                })
                .collect(Collectors.toList());

        LineageDTO.ImpactAnalysisResult result = new LineageDTO.ImpactAnalysisResult();
        result.setMetricCode(metric.getMetricCode());
        result.setMetricName(metric.getMetricName());
        result.setImpactMetrics(impactMetrics);
        result.setImpactReports(impactReports);
        result.setImpactTasks(impactTasks);
        result.setDataSources(dataSources);
        result.setImpactScore(impactScore);
        result.setKeyPaths(keyPaths);
        result.setCriticalPaths(keyPaths);
        return result;
    }

    @Override
    public List<LineageDTO.MetricSearchResult> searchMetrics(String keyword) {
        LambdaQueryWrapper<MetricDefinition> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(keyword)) {
            wrapper.and(w -> w.like(MetricDefinition::getMetricCode, keyword)
                    .or().like(MetricDefinition::getMetricName, keyword));
        }
        wrapper.last("LIMIT 20");
        List<MetricDefinition> metrics = metricDefinitionMapper.selectList(wrapper);
        return metrics.stream().map(m -> {
            LineageDTO.MetricSearchResult r = new LineageDTO.MetricSearchResult();
            r.setCode(m.getMetricCode());
            r.setName(m.getMetricName());
            return r;
        }).collect(Collectors.toList());
    }

    private MetricDefinition findByCode(String metricCode) {
        MetricDefinition metric = metricDefinitionMapper.selectOne(
                new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getMetricCode, metricCode));
        if (metric == null) throw new BusinessException(404, "指标不存在: " + metricCode);
        return metric;
    }

    private Long getAnyDimensionId(Long metricId) {
        List<MetricDimensionRelation> rels = dimensionRelationMapper.selectList(
                new LambdaQueryWrapper<MetricDimensionRelation>().eq(MetricDimensionRelation::getMetricId, metricId));
        if (rels.isEmpty()) return -1L;
        return rels.get(0).getDimensionId();
    }

    private LineageDTO.LineageNode buildNode(String id, String code, String name, String level, String type, String description, Object updateTime) {
        LineageDTO.LineageNode node = new LineageDTO.LineageNode();
        node.setId(id);
        node.setCode(code);
        node.setName(name);
        node.setLevel(level);
        node.setType(type);
        node.setDescription(description);
        node.setUpdateTime(updateTime != null ? updateTime.toString() : null);
        return node;
    }

    private LineageDTO.LineageNode buildMetricNode(MetricDefinition metric, String level) {
        LineageDTO.LineageNode node = buildNode(
                "metric_" + metric.getId(), metric.getMetricCode(), metric.getMetricName(),
                level, "metric", metric.getDescription(), metric.getUpdatedAt());
        node.setDepartment(metric.getOrganization());
        node.setBusinessDomain(metric.getBusinessDomain());
        node.setOwner(metric.getBusinessOwner());
        return node;
    }

    private LineageDTO.LineageEdge buildEdge(String source, String target, String relationType) {
        LineageDTO.LineageEdge edge = new LineageDTO.LineageEdge();
        edge.setSource(source);
        edge.setTarget(target);
        edge.setRelationType(relationType);
        return edge;
    }
}
