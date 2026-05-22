package com.metric.platform.core.dashboard.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.dashboard.dto.DashboardDTO;
import com.metric.platform.core.dashboard.service.DashboardService;
import com.metric.platform.infra.persistence.entity.MyDashboard;
import com.metric.platform.infra.persistence.mapper.MyDashboardMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private final MyDashboardMapper myDashboardMapper;

    @Override
    public List<DashboardDTO> listByUser(Long userId) {
        LambdaQueryWrapper<MyDashboard> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(MyDashboard::getUserId, userId)
               .orderByDesc(MyDashboard::getUpdatedAt);

        List<MyDashboard> dashboards = myDashboardMapper.selectList(wrapper);
        return dashboards.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    public DashboardDTO getById(Long id) {
        MyDashboard dashboard = myDashboardMapper.selectById(id);
        if (dashboard == null) {
            throw new BusinessException(404, "看板不存在");
        }
        return convertToDTO(dashboard);
    }

    @Override
    @Transactional
    public Long create(DashboardDTO.DashboardRequest request) {
        if (request.getUserId() == null) {
            throw new BusinessException(400, "用户ID不能为空");
        }
        MyDashboard dashboard = new MyDashboard();
        dashboard.setName(request.getName());
        dashboard.setUserId(request.getUserId());
        dashboard.setLayout(request.getLayout());
        dashboard.setCards(request.getCards());
        dashboard.setFilters(request.getFilters());
        myDashboardMapper.insert(dashboard);
        log.info("Dashboard created: id={}, name={}", dashboard.getId(), dashboard.getName());
        return dashboard.getId();
    }

    @Override
    @Transactional
    public void updateLayout(Long id, String layout) {
        MyDashboard dashboard = myDashboardMapper.selectById(id);
        if (dashboard == null) {
            throw new BusinessException(404, "看板不存在");
        }
        dashboard.setLayout(layout);
        myDashboardMapper.updateById(dashboard);
        log.info("Dashboard layout updated: id={}", id);
    }

    @Override
    @Transactional
    public void updateCards(Long id, String cards) {
        MyDashboard dashboard = myDashboardMapper.selectById(id);
        if (dashboard == null) {
            throw new BusinessException(404, "看板不存在");
        }
        dashboard.setCards(cards);
        myDashboardMapper.updateById(dashboard);
        log.info("Dashboard cards updated: id={}", id);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        MyDashboard dashboard = myDashboardMapper.selectById(id);
        if (dashboard == null) {
            throw new BusinessException(404, "看板不存在");
        }
        myDashboardMapper.deleteById(id);
        log.info("Dashboard deleted: id={}", id);
    }

    private DashboardDTO convertToDTO(MyDashboard dashboard) {
        DashboardDTO dto = new DashboardDTO();
        dto.setId(dashboard.getId());
        dto.setName(dashboard.getName());
        dto.setUserId(dashboard.getUserId());
        dto.setLayout(dashboard.getLayout());
        dto.setCards(dashboard.getCards());
        dto.setFilters(dashboard.getFilters());
        dto.setCreatedAt(dashboard.getCreatedAt());
        dto.setUpdatedAt(dashboard.getUpdatedAt());
        return dto;
    }
}
