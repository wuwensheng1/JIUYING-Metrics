package com.metric.platform.core.metric.service;

import com.metric.platform.core.metric.dto.OrganizationDTO;
import java.util.List;

public interface OrganizationService {
    List<OrganizationDTO> listOrganizations();
    OrganizationDTO getOrganizationById(Long id);
    void createOrganization(OrganizationDTO.CreateRequest request);
    void updateOrganization(Long id, OrganizationDTO.UpdateRequest request);
    void deleteOrganization(Long id);
}
