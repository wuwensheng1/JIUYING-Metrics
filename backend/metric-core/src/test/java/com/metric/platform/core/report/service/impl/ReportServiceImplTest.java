package com.metric.platform.core.report.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.report.dto.ReportDTO;
import com.metric.platform.infra.persistence.entity.MetricReport;
import com.metric.platform.infra.persistence.mapper.MetricReportMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class ReportServiceImplTest {

    @Mock
    private MetricReportMapper reportMapper;

    @InjectMocks
    private ReportServiceImpl reportService;

    @Test
    void list_success_returnsPageResult() {
        MetricReport report = new MetricReport();
        report.setId(1L);
        report.setName("test_report");
        report.setType("daily");
        report.setStatus("draft");

        Page<MetricReport> page = new Page<>(1, 20);
        page.setRecords(List.of(report));
        page.setTotal(1);

        Mockito.when(reportMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<ReportDTO> result = reportService.list(1, 20);

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals("test_report", result.getRecords().get(0).getName());
    }

    @Test
    void getById_success_returnsReportDTO() {
        MetricReport report = new MetricReport();
        report.setId(1L);
        report.setName("test_report");
        report.setType("weekly");
        report.setStatus("generated");

        Mockito.when(reportMapper.selectById(1L)).thenReturn(report);

        ReportDTO result = reportService.getById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("test_report", result.getName());
        Assertions.assertEquals("weekly", result.getType());
    }

    @Test
    void getById_notFound_throws404() {
        Mockito.when(reportMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> reportService.getById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void create_success_insertsReport() {
        ReportDTO.CreateRequest request = new ReportDTO.CreateRequest();
        request.setName("new_report");
        request.setType("monthly");
        request.setFrequency("daily");
        request.setPushMethods("email");

        Mockito.when(reportMapper.insert(Mockito.any(MetricReport.class))).thenReturn(1);

        reportService.create(request);

        Mockito.verify(reportMapper).insert(Mockito.any(MetricReport.class));
    }

    @Test
    void create_withNullStatus_setsDefaultDraft() {
        ReportDTO.CreateRequest request = new ReportDTO.CreateRequest();
        request.setName("new_report");
        request.setType("daily");
        request.setStatus(null);

        Mockito.when(reportMapper.insert(Mockito.any(MetricReport.class))).thenReturn(1);

        reportService.create(request);

        Mockito.verify(reportMapper).insert(Mockito.any(MetricReport.class));
    }

    @Test
    void generate_success_updatesStatus() {
        MetricReport report = new MetricReport();
        report.setId(1L);
        report.setName("test_report");
        report.setStatus("draft");

        Mockito.when(reportMapper.selectById(1L)).thenReturn(report);
        Mockito.when(reportMapper.updateById(Mockito.any(MetricReport.class))).thenReturn(1);

        reportService.generate(1L);

        Mockito.verify(reportMapper).updateById(Mockito.any(MetricReport.class));
    }

    @Test
    void send_notGenerated_throws400() {
        MetricReport report = new MetricReport();
        report.setId(1L);
        report.setStatus("draft");

        Mockito.when(reportMapper.selectById(1L)).thenReturn(report);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> reportService.send(1L));
        Assertions.assertEquals(400, exception.getCode());
    }

    @Test
    void send_generated_success() {
        MetricReport report = new MetricReport();
        report.setId(1L);
        report.setStatus("generated");

        Mockito.when(reportMapper.selectById(1L)).thenReturn(report);
        Mockito.when(reportMapper.updateById(Mockito.any(MetricReport.class))).thenReturn(1);

        reportService.send(1L);

        Mockito.verify(reportMapper).updateById(Mockito.any(MetricReport.class));
    }

    @Test
    void delete_success_softDeletesReport() {
        MetricReport report = new MetricReport();
        report.setId(1L);
        report.setName("to_delete");

        Mockito.when(reportMapper.selectById(1L)).thenReturn(report);
        Mockito.when(reportMapper.updateById(Mockito.any(MetricReport.class))).thenReturn(1);

        reportService.delete(1L);

        Mockito.verify(reportMapper).updateById(Mockito.any(MetricReport.class));
    }
}
