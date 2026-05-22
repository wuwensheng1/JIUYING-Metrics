package com.metric.platform.core.ai.diagnosis;

import com.metric.platform.core.ai.dto.AiDTO;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
public class HotspotSearcher {

    private final JdbcTemplate jdbcTemplate;

    private static final double PS_THRESHOLD = 0.3;
    private static final int MCTS_MAX_ITERATIONS = 500;
    private static final int MCTS_CONVERGENCE_WINDOW = 20;

    public AiDTO.RootCauseDetail search(String metricCode, LocalDate date) {
        Map<String, List<String>> dimensions = discoverDimensions(metricCode);
        List<DimNode> nodes = queryDimComboData(metricCode, date, dimensions);

        if (nodes.isEmpty() || dimensions.isEmpty()) {
            return buildNoDimensionResult(metricCode, date);
        }

        String metricType = determineMetricType(metricCode);
        double totalDelta = nodes.stream()
                .filter(n -> n.isLeaf).mapToDouble(n -> n.delta).sum();

        List<AiDTO.DimContribution> singleDims = buildSingleDimensionContributions(nodes, dimensions, totalDelta);
        List<AiDTO.DimComboContribution> crossDims = buildCrossDimensionContributions(nodes, totalDelta);

        int comboCount = calculateComboCount(dimensions);
        List<AiDTO.RootCauseCandidate> candidates;
        AiDTO.MctsStats mctsStats = null;

        if (comboCount <= 15) {
            candidates = exhaustiveSearch(nodes, metricType, totalDelta);
        } else {
            MctsResult mr = mctsSearch(nodes, dimensions, metricType, totalDelta);
            candidates = mr.candidates;
            mctsStats = mr.stats;
        }

        AiDTO.RootCauseCandidate topCandidate = candidates.isEmpty()
                ? null : candidates.get(0);

        AiDTO.RootCauseDetail detail = new AiDTO.RootCauseDetail();
        detail.setRootCause(topCandidate != null ? topCandidate.getCombo() : "未定位到显著根因");
        detail.setPs(topCandidate != null ? topCandidate.getPs() : 0);
        detail.setMetricType(metricType);
        detail.setDataSufficiency(nodes.isEmpty() ? "none" : (dimensions.size() >= 2 ? "full" : "partial"));
        detail.setStrategy(comboCount <= 15 ? "exhaustive" : "mcts");
        detail.setWarning(nodes.isEmpty() ? "该指标无维度拆解数据" : null);
        detail.setSingleDimensions(singleDims);
        detail.setCrossDimensions(crossDims);
        detail.setCandidates(candidates);
        detail.setMctsStats(mctsStats);
        return detail;
    }

    private Map<String, List<String>> discoverDimensions(String metricCode) {
        Map<String, List<String>> dimensions = new LinkedHashMap<>();
        String[] dimColumns = {"region", "product_type", "organization"};

        for (String col : dimColumns) {
            try {
                List<String> values = jdbcTemplate.queryForList(
                        "SELECT DISTINCT " + col + " FROM metric_data " +
                                "WHERE metric_code = ? AND " + col + " IS NOT NULL " +
                                "AND " + col + " != ''",
                        String.class, metricCode);
                if (values.size() > 1) {
                    dimensions.put(col, values);
                }
            } catch (Exception e) {
                log.debug("维度列 {} 不存在或查询失败: {}", col, e.getMessage());
            }
        }
        return dimensions;
    }

    private List<DimNode> queryDimComboData(String metricCode, LocalDate date,
                                             Map<String, List<String>> dimensions) {
        LocalDate prevDate = date.minusDays(1);
        List<String> dimCols = new ArrayList<>(dimensions.keySet());
        String dimSelect = dimCols.isEmpty() ? "" : ", " + String.join(", ", dimCols);
        String dimGroup = dimCols.isEmpty() ? "" : ", " + String.join(", ", dimCols);

        String sql = "SELECT " + dimSelect.substring(2)
                + ", SUM(CASE WHEN data_date = ? THEN metric_value ELSE 0 END) AS current_val, "
                + "SUM(CASE WHEN data_date = ? THEN metric_value ELSE 0 END) AS prev_val "
                + "FROM metric_data WHERE metric_code = ? AND data_date IN (?, ?) "
                + "GROUP BY " + (dimCols.isEmpty() ? "metric_code" : dimGroup.substring(2));

        List<Map<String, Object>> rows = jdbcTemplate.queryForList(sql,
                date, prevDate, metricCode, prevDate, date);

        List<DimNode> nodes = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            DimNode node = new DimNode();
            node.currentVal = ((Number) row.get("current_val")).doubleValue();
            node.prevVal = ((Number) row.get("prev_val")).doubleValue();
            node.delta = node.currentVal - node.prevVal;
            node.dimensions = new LinkedHashMap<>();
            for (String col : dimCols) {
                Object val = row.get(col);
                if (val != null) {
                    node.dimensions.put(col, val.toString());
                }
            }
            node.isLeaf = true;
            node.comboKey = node.dimensions.values().stream()
                    .collect(Collectors.joining("×"));
            nodes.add(node);
        }
        return nodes;
    }

    private List<AiDTO.RootCauseCandidate> exhaustiveSearch(List<DimNode> nodes,
                                                              String metricType,
                                                              double totalDelta) {
        if (totalDelta == 0) return Collections.emptyList();

        List<AiDTO.RootCauseCandidate> candidates = new ArrayList<>();
        for (DimNode node : nodes) {
            double ps = metricType.equals("ratio")
                    ? calculateGPS(nodes, Set.of(node))
                    : calculatePS(nodes, Set.of(node));

            if (ps >= PS_THRESHOLD) {
                AiDTO.RootCauseCandidate c = new AiDTO.RootCauseCandidate();
                c.setCombo(node.comboKey);
                c.setPs(Math.round(ps * 1000.0) / 1000.0);
                c.setDelta(node.delta);
                c.setContribution(totalDelta != 0 ? Math.round(node.delta / totalDelta * 1000.0) / 1000.0 : 0);
                candidates.add(c);
            }
        }

        for (int i = 0; i < nodes.size(); i++) {
            for (int j = i + 1; j < nodes.size(); j++) {
                Set<DimNode> combo = Set.of(nodes.get(i), nodes.get(j));
                double ps = metricType.equals("ratio")
                        ? calculateGPS(nodes, combo)
                        : calculatePS(nodes, combo);
                if (ps >= PS_THRESHOLD) {
                    String comboKey = combo.stream().map(n -> n.comboKey)
                            .collect(Collectors.joining(" + "));
                    double comboDelta = combo.stream().mapToDouble(n -> n.delta).sum();
                    AiDTO.RootCauseCandidate c = new AiDTO.RootCauseCandidate();
                    c.setCombo(comboKey);
                    c.setPs(Math.round(ps * 1000.0) / 1000.0);
                    c.setDelta(comboDelta);
                    c.setContribution(totalDelta != 0 ? Math.round(comboDelta / totalDelta * 1000.0) / 1000.0 : 0);
                    candidates.add(c);
                }
            }
        }

        candidates.sort((a, b) -> Double.compare(b.getPs(), a.getPs()));
        return candidates.stream().limit(10).collect(Collectors.toList());
    }

    private MctsResult mctsSearch(List<DimNode> nodes, Map<String, List<String>> dimensions,
                                   String metricType, double totalDelta) {
        List<AiDTO.RootCauseCandidate> allCandidates = new ArrayList<>();
        AiDTO.RootCauseCandidate lastTop = null;
        int convergenceCount = 0;
        int evaluated = 0;
        boolean converged = false;

        Random rng = new Random(42);

        for (int iter = 0; iter < MCTS_MAX_ITERATIONS; iter++) {
            int subsetSize = 1 + rng.nextInt(Math.min(nodes.size(), 5));
            List<DimNode> shuffled = new ArrayList<>(nodes);
            Collections.shuffle(shuffled, rng);
            Set<DimNode> candidate = new HashSet<>(shuffled.subList(0, subsetSize));

            double ps = metricType.equals("ratio")
                    ? calculateGPS(nodes, candidate)
                    : calculatePS(nodes, candidate);
            evaluated++;

            if (ps >= PS_THRESHOLD) {
                String comboKey = candidate.stream().map(n -> n.comboKey)
                        .collect(Collectors.joining(" + "));
                double comboDelta = candidate.stream().mapToDouble(n -> n.delta).sum();
                AiDTO.RootCauseCandidate c = new AiDTO.RootCauseCandidate();
                c.setCombo(comboKey);
                c.setPs(Math.round(ps * 1000.0) / 1000.0);
                c.setDelta(comboDelta);
                c.setContribution(totalDelta != 0 ? Math.round(comboDelta / totalDelta * 1000.0) / 1000.0 : 0);
                allCandidates.add(c);
            }

            if (!allCandidates.isEmpty()) {
                allCandidates.sort((a, b) -> Double.compare(b.getPs(), a.getPs()));
                AiDTO.RootCauseCandidate currentTop = allCandidates.get(0);
                if (lastTop != null && Math.abs(currentTop.getPs() - lastTop.getPs()) < 0.001
                        && currentTop.getCombo().equals(lastTop.getCombo())) {
                    convergenceCount++;
                    if (convergenceCount >= MCTS_CONVERGENCE_WINDOW) {
                        converged = true;
                        break;
                    }
                } else {
                    convergenceCount = 0;
                    lastTop = currentTop;
                }
            }
        }

        allCandidates.sort((a, b) -> Double.compare(b.getPs(), a.getPs()));
        List<AiDTO.RootCauseCandidate> topCandidates = allCandidates.stream()
                .limit(10).collect(Collectors.toList());

        AiDTO.MctsStats stats = new AiDTO.MctsStats();
        stats.setIterations(evaluated);
        stats.setCandidatesEvaluated(evaluated);
        stats.setConverged(converged);

        MctsResult result = new MctsResult();
        result.candidates = topCandidates;
        result.stats = stats;
        return result;
    }

    double calculatePS(List<DimNode> nodes, Set<DimNode> rootCauseSet) {
        if (nodes.size() <= 1) return 0;

        double[] actual = new double[nodes.size()];
        double[] forecast = new double[nodes.size()];
        double[] estimated = new double[nodes.size()];

        double rootDelta = rootCauseSet.stream().mapToDouble(r -> r.delta).sum();
        double rootForecast = rootCauseSet.stream().mapToDouble(r -> r.prevVal).sum();

        for (int i = 0; i < nodes.size(); i++) {
            DimNode n = nodes.get(i);
            actual[i] = n.currentVal;
            forecast[i] = n.prevVal;

            if (rootCauseSet.contains(n)) {
                estimated[i] = forecast[i];
            } else {
                if (rootForecast != 0) {
                    estimated[i] = forecast[i] - rootDelta * (forecast[i] / rootForecast);
                } else {
                    estimated[i] = forecast[i];
                }
            }
        }

        double dAE = euclideanDistance(actual, estimated);
        double dAF = euclideanDistance(actual, forecast);
        return dAF == 0 ? 0 : Math.max(1 - dAE / dAF, 0);
    }

    double calculateGPS(List<DimNode> nodes, Set<DimNode> rootCauseSet) {
        List<DimNode> r1 = new ArrayList<>();
        List<DimNode> r2 = new ArrayList<>();

        for (DimNode n : nodes) {
            if (isDescendantOf(n, rootCauseSet)) r1.add(n);
            else r2.add(n);
        }

        if (r1.isEmpty() || r2.isEmpty()) return 0;

        double[] eR1 = calcGeneralizedRipple(r1, rootCauseSet);
        double[] eR2 = calcGeneralizedRipple(r2, rootCauseSet);

        double num = avgAbsDiff(toArray(r1, true), eR1) + avgAbsDiff(toArray(r2, true), eR2);
        double den = avgAbsDiff(toArray(r1, true), toArray(r1, false))
                + avgAbsDiff(toArray(r2, true), toArray(r2, false));

        return den == 0 ? 0 : Math.max(1 - num / den, 0);
    }

    private double[] calcGeneralizedRipple(List<DimNode> subset, Set<DimNode> rootCauseSet) {
        double rootRatio = 0;
        double rootSum = rootCauseSet.stream().mapToDouble(r -> r.prevVal + r.currentVal).sum();
        double rootDelta = rootCauseSet.stream().mapToDouble(r -> r.prevVal - r.currentVal).sum();
        if (rootSum != 0) rootRatio = rootDelta / rootSum;

        double[] estimated = new double[subset.size()];
        for (int i = 0; i < subset.size(); i++) {
            DimNode n = subset.get(i);
            if (rootCauseSet.contains(n)) {
                estimated[i] = n.prevVal;
            } else {
                double sum = n.prevVal + n.currentVal;
                estimated[i] = sum != 0 ? n.prevVal - rootRatio * sum : n.prevVal;
            }
        }
        return estimated;
    }

    private boolean isDescendantOf(DimNode node, Set<DimNode> rootCauseSet) {
        for (DimNode rc : rootCauseSet) {
            boolean isDescendant = true;
            for (Map.Entry<String, String> entry : rc.dimensions.entrySet()) {
                String nodeVal = node.dimensions.get(entry.getKey());
                if (!entry.getValue().equals(nodeVal)) {
                    isDescendant = false;
                    break;
                }
            }
            if (isDescendant) return true;
        }
        return false;
    }

    private double euclideanDistance(double[] a, double[] b) {
        double sum = 0;
        for (int i = 0; i < a.length; i++) sum += Math.pow(a[i] - b[i], 2);
        return Math.sqrt(sum);
    }

    private double avgAbsDiff(double[] a, double[] b) {
        double sum = 0;
        for (int i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
        return a.length == 0 ? 0 : sum / a.length;
    }

    private double[] toArray(List<DimNode> nodes, boolean actual) {
        double[] arr = new double[nodes.size()];
        for (int i = 0; i < nodes.size(); i++) {
            arr[i] = actual ? nodes.get(i).currentVal : nodes.get(i).prevVal;
        }
        return arr;
    }

    private List<AiDTO.DimContribution> buildSingleDimensionContributions(
            List<DimNode> nodes, Map<String, List<String>> dimensions, double totalDelta) {
        List<AiDTO.DimContribution> result = new ArrayList<>();
        for (Map.Entry<String, List<String>> entry : dimensions.entrySet()) {
            String dimName = entry.getKey();
            AiDTO.DimContribution dc = new AiDTO.DimContribution();
            dc.setDimension(dimName);
            List<AiDTO.DimValueContribution> valList = new ArrayList<>();

            for (String dimVal : entry.getValue()) {
                double currentSum = 0, prevSum = 0;
                for (DimNode n : nodes) {
                    if (dimVal.equals(n.dimensions.get(dimName))) {
                        currentSum += n.currentVal;
                        prevSum += n.prevVal;
                    }
                }
                double delta = currentSum - prevSum;
                double contribution = totalDelta != 0 ? delta / totalDelta : 0;
                double prevShare = prevSum / nodes.stream().mapToDouble(n -> n.prevVal).sum();
                double expectedDelta = prevShare * totalDelta;
                double excessContribution = totalDelta != 0 ? (delta - expectedDelta) / totalDelta : 0;

                AiDTO.DimValueContribution dvc = new AiDTO.DimValueContribution();
                dvc.setValue(dimVal);
                dvc.setCurrent(Math.round(currentSum * 100.0) / 100.0);
                dvc.setPrev(Math.round(prevSum * 100.0) / 100.0);
                dvc.setDelta(Math.round(delta * 100.0) / 100.0);
                dvc.setContribution(Math.round(contribution * 1000.0) / 1000.0);
                dvc.setExcessContribution(Math.round(excessContribution * 1000.0) / 1000.0);
                valList.add(dvc);
            }
            valList.sort((a, b) -> Double.compare(Math.abs(b.getExcessContribution()),
                    Math.abs(a.getExcessContribution())));
            dc.setValues(valList);
            result.add(dc);
        }
        return result;
    }

    private List<AiDTO.DimComboContribution> buildCrossDimensionContributions(
            List<DimNode> nodes, double totalDelta) {
        double totalPrev = nodes.stream().mapToDouble(n -> n.prevVal).sum();
        List<AiDTO.DimComboContribution> result = new ArrayList<>();

        for (DimNode n : nodes) {
            double contribution = totalDelta != 0 ? n.delta / totalDelta : 0;
            double prevShare = totalPrev != 0 ? n.prevVal / totalPrev : 0;
            double expectedDelta = prevShare * totalDelta;
            double excessContribution = totalDelta != 0 ? (n.delta - expectedDelta) / totalDelta : 0;

            AiDTO.DimComboContribution dcc = new AiDTO.DimComboContribution();
            dcc.setCombo(n.comboKey);
            dcc.setCurrent(Math.round(n.currentVal * 100.0) / 100.0);
            dcc.setPrev(Math.round(n.prevVal * 100.0) / 100.0);
            dcc.setDelta(Math.round(n.delta * 100.0) / 100.0);
            dcc.setContribution(Math.round(contribution * 1000.0) / 1000.0);
            dcc.setExcessContribution(Math.round(excessContribution * 1000.0) / 1000.0);
            result.add(dcc);
        }
        result.sort((a, b) -> Double.compare(Math.abs(b.getExcessContribution()),
                Math.abs(a.getExcessContribution())));
        return result;
    }

    private int calculateComboCount(Map<String, List<String>> dimensions) {
        int count = 1;
        for (List<String> vals : dimensions.values()) count *= vals.size();
        return count - 1;
    }

    private String determineMetricType(String metricCode) {
        try {
            String unit = jdbcTemplate.queryForObject(
                    "SELECT unit FROM metric_value_daily WHERE metric_code = ? LIMIT 1",
                    String.class, metricCode);
            if (unit != null && unit.contains("%")) return "ratio";
        } catch (Exception ignored) {
        }
        if (metricCode.contains("rate") || metricCode.contains("_rate")
                || metricCode.contains("ratio")) return "ratio";
        return "additive";
    }

    private AiDTO.RootCauseDetail buildNoDimensionResult(String metricCode, LocalDate date) {
        AiDTO.RootCauseDetail detail = new AiDTO.RootCauseDetail();
        detail.setRootCause("全部");
        detail.setPs(0);
        detail.setMetricType(determineMetricType(metricCode));
        detail.setDataSufficiency("none");
        detail.setStrategy("none");
        detail.setWarning("该指标无维度拆解数据, 无法定位到具体维度");
        detail.setSingleDimensions(Collections.emptyList());
        detail.setCrossDimensions(Collections.emptyList());
        detail.setCandidates(Collections.emptyList());
        return detail;
    }

    @Data
    static class DimNode {
        Map<String, String> dimensions;
        double currentVal;
        double prevVal;
        double delta;
        String comboKey;
        boolean isLeaf;
    }

    @Data
    static class MctsResult {
        List<AiDTO.RootCauseCandidate> candidates;
        AiDTO.MctsStats stats;
    }
}
