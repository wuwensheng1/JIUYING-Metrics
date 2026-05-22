package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.infra.persistence.entity.SysPermission;
import com.metric.platform.infra.persistence.mapper.SysPermissionMapper;
import com.metric.platform.core.system.service.PermissionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PermissionServiceImpl implements PermissionService {

    private final SysPermissionMapper permissionMapper;

    @Override
    public List<SysPermission> listByModule(String module) {
        LambdaQueryWrapper<SysPermission> wrapper = new LambdaQueryWrapper<>();
        if (module != null && !module.isEmpty()) {
            wrapper.eq(SysPermission::getModule, module);
        }
        wrapper.orderByAsc(SysPermission::getModule, SysPermission::getId);
        return permissionMapper.selectList(wrapper);
    }

    @Override
    @Transactional
    public void create(SysPermission permission) {
        permissionMapper.insert(permission);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        permissionMapper.deleteById(id);
    }
}
