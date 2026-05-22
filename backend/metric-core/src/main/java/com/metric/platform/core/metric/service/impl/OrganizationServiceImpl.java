package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.metric.dto.OrganizationDTO;
import com.metric.platform.core.metric.mapper.OrganizationMapper;
import com.metric.platform.core.metric.service.OrganizationService;
import com.metric.platform.infra.persistence.entity.MetricOrganization;
import com.metric.platform.infra.persistence.mapper.MetricOrganizationMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class OrganizationServiceImpl implements OrganizationService {

    private final MetricOrganizationMapper organizationMapper;
    private final OrganizationMapper organizationMapperStruct;

    @Override
    public List<OrganizationDTO> listOrganizations() {
        try {
            List<MetricOrganization> organizations = organizationMapper.selectList(
                    new LambdaQueryWrapper<MetricOrganization>()
                            .orderByAsc(MetricOrganization::getOrgLevel)
                            .orderByAsc(MetricOrganization::getSortOrder)
            );
            return organizations.stream().map(this::convertToDTO).collect(Collectors.toList());
        } catch (Exception e) {
            log.error("listOrganizations failed", e);
            throw new BusinessException("获取组织列表失败: " + e.getMessage(), e);
        }
    }

    @Override
    public OrganizationDTO getOrganizationById(Long id) {
        MetricOrganization org = organizationMapper.selectById(id);
        if (org == null) throw new BusinessException(404, "组织不存在");
        return convertToDTO(org);
    }

    @Override
    @Transactional
    public void createOrganization(OrganizationDTO.CreateRequest request) {
        Long count = organizationMapper.selectCount(
                new LambdaQueryWrapper<MetricOrganization>().eq(MetricOrganization::getOrgCode, request.getOrgCode()));
        if (count > 0) throw new BusinessException("组织编码已存在");

        MetricOrganization org = new MetricOrganization();
        org.setOrgCode(request.getOrgCode());
        org.setOrgName(request.getOrgName());
        org.setParentId(request.getParentId() != null ? request.getParentId() : 0L);
        org.setOrgLevel(request.getOrgLevel() != null ? request.getOrgLevel() : 1);
        org.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        organizationMapper.insert(org);
    }

    @Override
    @Transactional
    public void updateOrganization(Long id, OrganizationDTO.UpdateRequest request) {
        MetricOrganization org = organizationMapper.selectById(id);
        if (org == null) throw new BusinessException(404, "组织不存在");

        if (request.getOrgName() != null) org.setOrgName(request.getOrgName());
        if (request.getParentId() != null) org.setParentId(request.getParentId());
        if (request.getOrgLevel() != null) org.setOrgLevel(request.getOrgLevel());
        if (request.getSortOrder() != null) org.setSortOrder(request.getSortOrder());
        organizationMapper.updateById(org);
    }

    @Override
    @Transactional
    public void deleteOrganization(Long id) {
        MetricOrganization org = organizationMapper.selectById(id);
        if (org == null) throw new BusinessException(404, "组织不存在");

        Long childCount = organizationMapper.selectCount(
                new LambdaQueryWrapper<MetricOrganization>().eq(MetricOrganization::getParentId, id));
        if (childCount > 0) throw new BusinessException("该组织下存在子组织，无法删除");

        organizationMapper.deleteById(id);
    }

    private OrganizationDTO convertToDTO(MetricOrganization org) {
        OrganizationDTO dto = organizationMapperStruct.toDTO(org);

        if (org.getParentId() != null && org.getParentId() > 0) {
            MetricOrganization parent = organizationMapper.selectById(org.getParentId());
            if (parent != null) {
                dto.setParentName(parent.getOrgName());
            }
        }
        return dto;
    }
}
