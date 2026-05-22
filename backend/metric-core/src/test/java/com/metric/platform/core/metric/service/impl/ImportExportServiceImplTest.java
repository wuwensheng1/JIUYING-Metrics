package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.infra.persistence.entity.MetricOrganization;
import com.metric.platform.infra.persistence.mapper.MetricOrganizationMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

@ExtendWith(MockitoExtension.class)
class ImportExportServiceImplTest {

    @Mock
    private MetricOrganizationMapper organizationMapper;

    @InjectMocks
    private ImportExportServiceImpl importExportService;

    @Test
    void exportOrganization_withData_returnsCsv() {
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
        org2.setParentId(1L);
        org2.setOrgLevel(2);
        org2.setSortOrder(2);

        Mockito.when(organizationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(org1, org2));

        String csv = importExportService.exportOrganization();

        Assertions.assertTrue(csv.contains("id,org_code,org_name,parent_id,org_level,sort_order"));
        Assertions.assertTrue(csv.contains("ORG001"));
        Assertions.assertTrue(csv.contains("总部"));
        Assertions.assertTrue(csv.contains("ORG002"));
        Assertions.assertTrue(csv.contains("分公司"));
    }

    @Test
    void importOrganization_withValidCsv_insertsNewOrg() {
        String csv = "id,org_code,org_name,parent_id,org_level,sort_order\nORG003,测试部门,0,1,1";

        Mockito.when(organizationMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(null);
        Mockito.when(organizationMapper.insert(Mockito.any(MetricOrganization.class)))
                .thenReturn(1);

        Map<String, Object> result = importExportService.importOrganization(csv);

        Assertions.assertEquals(1, result.get("successCount"));
        Assertions.assertEquals(0, result.get("updateCount"));
        Assertions.assertEquals(0, result.get("failCount"));
    }

    @Test
    void importOrganization_withExistingOrg_updatesOrg() {
        String csv = "id,org_code,org_name,parent_id,org_level,sort_order\nORG001,更新部门,0,1,1";

        MetricOrganization existing = new MetricOrganization();
        existing.setId(1L);
        existing.setOrgCode("ORG001");
        existing.setOrgName("旧名称");

        Mockito.when(organizationMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(existing);
        Mockito.when(organizationMapper.updateById(Mockito.any(MetricOrganization.class)))
                .thenReturn(1);

        Map<String, Object> result = importExportService.importOrganization(csv);

        Assertions.assertEquals(0, result.get("successCount"));
        Assertions.assertEquals(1, result.get("updateCount"));
    }

    @Test
    void importOrganization_withEmptyCsv_returnsError() {
        String csv = "id,org_code,org_name,parent_id,org_level,sort_order";

        Map<String, Object> result = importExportService.importOrganization(csv);

        Assertions.assertEquals(0, result.get("successCount"));
        List<String> errors = (List<String>) result.get("errors");
        Assertions.assertFalse(errors.isEmpty());
    }
}
