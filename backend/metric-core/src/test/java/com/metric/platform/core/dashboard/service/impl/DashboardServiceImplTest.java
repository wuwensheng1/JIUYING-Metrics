package com.metric.platform.core.dashboard.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.dashboard.dto.DashboardDTO;
import com.metric.platform.infra.persistence.entity.MyDashboard;
import com.metric.platform.infra.persistence.mapper.MyDashboardMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class DashboardServiceImplTest {

    @Mock
    private MyDashboardMapper myDashboardMapper;

    @InjectMocks
    private DashboardServiceImpl dashboardService;

    @Test
    void listDashboards_returnsList() {
        MyDashboard dashboard1 = new MyDashboard();
        dashboard1.setId(1L);
        dashboard1.setName("生产运营监控看板");
        dashboard1.setUserId(1L);

        MyDashboard dashboard2 = new MyDashboard();
        dashboard2.setId(2L);
        dashboard2.setName("质量分析看板");
        dashboard2.setUserId(1L);

        Mockito.when(myDashboardMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(dashboard1, dashboard2));

        List<DashboardDTO> result = dashboardService.listByUser(1L);

        Assertions.assertEquals(2, result.size());
        Assertions.assertEquals("生产运营监控看板", result.get(0).getName());
        Assertions.assertEquals("质量分析看板", result.get(1).getName());
    }

    @Test
    void createDashboard_withValidData_succeeds() {
        DashboardDTO.DashboardRequest request = new DashboardDTO.DashboardRequest();
        request.setName("新建看板");
        request.setUserId(1L);
        request.setLayout("{}");
        request.setCards("[]");

        Mockito.when(myDashboardMapper.insert(Mockito.any(MyDashboard.class))).thenReturn(1);

        Long id = dashboardService.create(request);

        Mockito.verify(myDashboardMapper).insert(Mockito.any(MyDashboard.class));
    }
}
