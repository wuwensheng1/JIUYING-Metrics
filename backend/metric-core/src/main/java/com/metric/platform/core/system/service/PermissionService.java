package com.metric.platform.core.system.service;

import com.metric.platform.infra.persistence.entity.SysPermission;

import java.util.List;

public interface PermissionService {
    List<SysPermission> listByModule(String module);
    void create(SysPermission permission);
    void delete(Long id);
}
