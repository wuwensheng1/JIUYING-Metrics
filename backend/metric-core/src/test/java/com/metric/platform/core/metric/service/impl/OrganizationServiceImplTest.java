package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.core.metric.dto.OrganizationDTO;
import com.metric.platform.core.metric.mapper.OrganizationMapper;
import com.metric.platform.infra.persistence.entity.MetricOrganization;
import com.metric.platform.infra.persistence.mapper.MetricOrganizationMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class OrganizationServiceImplTest {

    @Mock
    private MetricOrganizationMapper organizationMapper;

    @Mock
    private OrganizationMapper organizationMapperStruct;

    @InjectMocks
    private OrganizationServiceImpl organizationService;

    @Test
    void listOrganizations_returnsListOfDTOs() {
        MetricOrganization org1 = new MetricOrganization();
        org1.setId(1L);
        org1.setOrgCode("ORG001");
        org1.setOrgName("总部");
        org1.setParentId(0L);
        org1.setOrgLevel(1);
        org1.setSortOrder(1);

        MetricOrganization org2 = new MetricOrganization();
        org2.setId(2L);
        org2.setOrgCode("ORG002");
        org2.setOrgName("分公司");
        org2.setParentId(0L);
        org2.setOrgLevel(2);
        org2.setSortOrder(2);

        List<MetricOrganization> organizations = List.of(org1, org2);

        OrganizationDTO dto1 = new OrganizationDTO();
        dto1.setId(1L);
        dto1.setOrgCode("ORG001");
        dto1.setOrgName("总部");

        OrganizationDTO dto2 = new OrganizationDTO();
        dto2.setId(2L);
        dto2.setOrgCode("ORG002");
        dto2.setOrgName("分公司");

        Mockito.when(organizationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(organizations);
        Mockito.when(organizationMapperStruct.toDTO(org1)).thenReturn(dto1);
        Mockito.when(organizationMapperStruct.toDTO(org2)).thenReturn(dto2);

        List<OrganizationDTO> result = organizationService.listOrganizations();

        Assertions.assertEquals(2, result.size());
        Assertions.assertEquals("总部", result.get(0).getOrgName());
        Assertions.assertEquals("分公司", result.get(1).getOrgName());
    }

    @Test
    void listOrganizations_whenEmpty_returnsEmptyList() {
        Mockito.when(organizationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        List<OrganizationDTO> result = organizationService.listOrganizations();

        Assertions.assertNotNull(result);
        Assertions.assertTrue(result.isEmpty());
    }
}
