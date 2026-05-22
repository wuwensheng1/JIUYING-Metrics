package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.system.dto.UserDTO;
import com.metric.platform.core.system.service.UserMappingService;
import com.metric.platform.core.system.service.UserService;
import com.metric.platform.infra.persistence.entity.SysUser;
import com.metric.platform.infra.persistence.entity.SysUserRole;
import com.metric.platform.infra.persistence.mapper.SysUserMapper;
import com.metric.platform.infra.persistence.mapper.SysUserRoleMapper;
import com.metric.platform.infra.persistence.mapper.SysRoleMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final SysUserMapper userMapper;
    private final SysUserRoleMapper userRoleMapper;
    private final SysRoleMapper roleMapper;
    private final PasswordEncoder passwordEncoder;
    private final UserMappingService userMappingService;
    private final ObjectMapper objectMapper;

    @Override
    public PageResult<UserDTO> listUsers(int page, int size, String keyword) {
        LambdaQueryWrapper<SysUser> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(keyword)) {
            wrapper.like(SysUser::getUsername, keyword)
                    .or().like(SysUser::getName, keyword)
                    .or().like(SysUser::getDepartment, keyword);
        }
        wrapper.orderByDesc(SysUser::getCreatedAt);
        Page<SysUser> pageResult = userMapper.selectPage(new Page<>(page, size), wrapper);
        List<UserDTO> users = pageResult.getRecords().stream().map(this::convertToDTO).collect(Collectors.toList());
        return new PageResult<>(users, pageResult.getTotal(), page, size);
    }

    @Override
    public UserDTO getUserById(Long id) {
        SysUser user = userMapper.selectById(id);
        if (user == null) throw new BusinessException(404, "用户不存在");
        return convertToDTO(user);
    }

    @Override
    @Transactional
    public void createUser(UserDTO.CreateRequest request) {
        Long count = userMapper.selectCount(
                new LambdaQueryWrapper<SysUser>().eq(SysUser::getUsername, request.getUsername()));
        if (count > 0) throw new BusinessException("用户名已存在");

        SysUser user = new SysUser();
        user.setUsername(request.getUsername());
        user.setPassword(passwordEncoder.encode(request.getPassword() != null ? request.getPassword() : "123456"));
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());
        user.setDepartment(request.getDepartment());
        user.setStatus(1);
        userMapper.insert(user);

        if (request.getRoleIds() != null) {
            for (Long roleId : request.getRoleIds()) {
                SysUserRole userRole = new SysUserRole();
                userRole.setUserId(user.getId());
                userRole.setRoleId(roleId);
                userRoleMapper.insert(userRole);
            }
        }

        try {
            userMappingService.syncUserToSuperSonic(user.getId());
        } catch (Exception e) {
            log.warn("Failed to sync user {} to SuperSonic: {}", user.getUsername(), e.getMessage());
        }
    }

    @Override
    @Transactional
    public void updateUser(Long id, UserDTO.UpdateRequest request) {
        SysUser user = userMapper.selectById(id);
        if (user == null) throw new BusinessException(404, "用户不存在");

        if (request.getName() != null) user.setName(request.getName());
        if (request.getEmail() != null) user.setEmail(request.getEmail());
        if (request.getPhone() != null) user.setPhone(request.getPhone());
        if (request.getDepartment() != null) user.setDepartment(request.getDepartment());
        if (request.getStatus() != null) user.setStatus(request.getStatus());
        userMapper.updateById(user);

        if (request.getRoleIds() != null) {
            userRoleMapper.delete(new LambdaQueryWrapper<SysUserRole>().eq(SysUserRole::getUserId, id));
            for (Long roleId : request.getRoleIds()) {
                SysUserRole userRole = new SysUserRole();
                userRole.setUserId(id);
                userRole.setRoleId(roleId);
                userRoleMapper.insert(userRole);
            }
        }
    }

    @Override
    @Transactional
    public void deleteUser(Long id) {
        SysUser user = userMapper.selectById(id);
        if (user == null) throw new BusinessException(404, "用户不存在");
        user.setStatus(0);
        userMapper.updateById(user);
        try {
            userMappingService.deleteUserMapping(id);
        } catch (Exception e) {
            log.warn("Failed to delete user mapping for userId={}: {}", id, e.getMessage());
        }
    }

    @Override
    @Transactional
    public void resetPassword(Long id, String newPassword) {
        SysUser user = userMapper.selectById(id);
        if (user == null) throw new BusinessException(404, "用户不存在");
        user.setPassword(passwordEncoder.encode(newPassword));
        userMapper.updateById(user);
    }

    @Override
    @Transactional
    public void changePassword(Long userId, UserDTO.ChangePasswordRequest request) {
        SysUser user = userMapper.selectById(userId);
        if (user == null) throw new BusinessException(404, "用户不存在");
        if (!passwordEncoder.matches(request.getOldPassword(), user.getPassword())) {
            throw new BusinessException("旧密码不正确");
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userMapper.updateById(user);
    }

    @Override
    @Transactional
    public void updateProfile(Long userId, UserDTO.ProfileUpdateRequest request) {
        SysUser user = userMapper.selectById(userId);
        if (user == null) throw new BusinessException(404, "用户不存在");
        if (request.getName() != null) user.setName(request.getName());
        if (request.getEmail() != null) user.setEmail(request.getEmail());
        if (request.getPhone() != null) user.setPhone(request.getPhone());
        if (request.getAvatar() != null) user.setAvatar(request.getAvatar());
        userMapper.updateById(user);
    }

    @Override
    @Transactional
    public void updateSettings(Long userId, UserDTO.SettingsUpdateRequest request) {
        SysUser user = userMapper.selectById(userId);
        if (user == null) throw new BusinessException(404, "用户不存在");
        try {
            String settingsJson = objectMapper.writeValueAsString(request.getSettings());
            user.setSettings(settingsJson);
            userMapper.updateById(user);
        } catch (JsonProcessingException e) {
            log.error("设置数据格式错误", e);
            throw new BusinessException("设置数据格式错误: " + e.getMessage(), e);
        }
    }

    private UserDTO convertToDTO(SysUser user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setName(user.getName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setDepartment(user.getDepartment());
        dto.setAvatar(user.getAvatar());
        dto.setStatus(user.getStatus());
        dto.setCreatedAt(user.getCreatedAt());
        if (StringUtils.hasText(user.getSettings())) {
            try {
                dto.setSettings(objectMapper.readValue(user.getSettings(), new TypeReference<Map<String, Object>>() {}));
            } catch (JsonProcessingException e) {
                log.warn("Failed to parse settings for user {}: {}", user.getId(), e.getMessage());
            }
        }
        List<SysUserRole> userRoles = userRoleMapper.selectList(
                new LambdaQueryWrapper<SysUserRole>().eq(SysUserRole::getUserId, user.getId()));
        if (!userRoles.isEmpty()) {
            List<Long> roleIds = userRoles.stream().map(SysUserRole::getRoleId).collect(Collectors.toList());
            dto.setRoles(roleMapper.selectBatchIds(roleIds).stream()
                    .map(r -> r.getRoleName()).collect(Collectors.toList()));
        }
        return dto;
    }
}
