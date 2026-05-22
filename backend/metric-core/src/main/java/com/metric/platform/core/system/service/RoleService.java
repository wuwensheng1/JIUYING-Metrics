package com.metric.platform.core.system.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.system.dto.RoleDTO;
import java.util.List;

public interface RoleService {
    PageResult<RoleDTO> listRoles(int page, int size, String keyword);
    List<RoleDTO> listAllRoles();
    RoleDTO getRoleById(Long id);
    void createRole(RoleDTO.CreateRequest request);
    void updateRole(Long id, RoleDTO.UpdateRequest request);
    void deleteRole(Long id);
    void updateRolePermissions(Long id, List<Long> permissionIds);
}
