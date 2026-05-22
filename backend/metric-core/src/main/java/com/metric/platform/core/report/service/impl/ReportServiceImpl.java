package com.metric.platform.core.report.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.report.dto.ReportDTO;
import com.metric.platform.core.report.service.ReportService;
import com.metric.platform.infra.persistence.entity.MetricReport;
import com.metric.platform.infra.persistence.mapper.MetricReportMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final MetricReportMapper reportMapper;

    @Override
    public PageResult<ReportDTO> list(int page, int size) {
        LambdaQueryWrapper<MetricReport> wrapper = new LambdaQueryWrapper<MetricReport>()
                .orderByDesc(MetricReport::getCreatedAt);
        Page<MetricReport> result = reportMapper.selectPage(new Page<>(page, size), wrapper);
        List<ReportDTO> dtos = result.getRecords().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    public ReportDTO getById(Long id) {
        MetricReport report = reportMapper.selectById(id);
        if (report == null) throw new BusinessException(404, "报告不存在");
        return convertToDTO(report);
    }

    @Override
    @Transactional
    public void create(ReportDTO.CreateRequest request) {
        MetricReport report = new MetricReport();
        report.setName(request.getName());
        report.setType(request.getType());
        report.setMetricIds(request.getMetricIds());
        report.setFrequency(request.getFrequency());
        report.setPushMethods(request.getPushMethods());
        report.setStatus(request.getStatus() != null ? request.getStatus() : "draft");
        reportMapper.insert(report);
    }

    @Override
    @Transactional
    public void update(Long id, ReportDTO.UpdateRequest request) {
        MetricReport report = reportMapper.selectById(id);
        if (report == null) throw new BusinessException(404, "报告不存在");

        if (request.getName() != null) report.setName(request.getName());
        if (request.getType() != null) report.setType(request.getType());
        if (request.getMetricIds() != null) report.setMetricIds(request.getMetricIds());
        if (request.getFrequency() != null) report.setFrequency(request.getFrequency());
        if (request.getPushMethods() != null) report.setPushMethods(request.getPushMethods());
        if (request.getStatus() != null) report.setStatus(request.getStatus());
        reportMapper.updateById(report);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        MetricReport report = reportMapper.selectById(id);
        if (report == null) throw new BusinessException(404, "报告不存在");
        report.setDeleted(1);
        reportMapper.updateById(report);
    }

    @Override
    @Transactional
    public void generate(Long id) {
        MetricReport report = reportMapper.selectById(id);
        if (report == null) throw new BusinessException(404, "报告不存在");
        report.setStatus("generated");
        report.setGeneratedAt(LocalDateTime.now());
        report.setContent("{}");
        reportMapper.updateById(report);
    }

    @Override
    @Transactional
    public void send(Long id) {
        MetricReport report = reportMapper.selectById(id);
        if (report == null) throw new BusinessException(404, "报告不存在");
        if (!"generated".equals(report.getStatus())) {
            throw new BusinessException(400, "报告尚未生成，无法发送");
        }
        report.setStatus("sent");
        reportMapper.updateById(report);
    }

    private ReportDTO convertToDTO(MetricReport report) {
        ReportDTO dto = new ReportDTO();
        dto.setId(report.getId());
        dto.setName(report.getName());
        dto.setType(report.getType());
        dto.setMetricIds(report.getMetricIds());
        dto.setFrequency(report.getFrequency());
        dto.setPushMethods(report.getPushMethods());
        dto.setStatus(report.getStatus());
        dto.setGeneratedAt(report.getGeneratedAt());
        dto.setContent(report.getContent());
        dto.setCreatedAt(report.getCreatedAt());
        dto.setUpdatedAt(report.getUpdatedAt());
        return dto;
    }
}
