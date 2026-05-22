package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.constants.Constants;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.util.JwtUtil;
import com.metric.platform.core.system.dto.LoginRequest;
import com.metric.platform.core.system.dto.LoginResponse;
import com.metric.platform.core.system.dto.RegisterRequest;
import com.metric.platform.core.system.service.AuthService;
import com.metric.platform.core.system.service.UserMappingService;
import com.metric.platform.infra.persistence.entity.*;
import com.metric.platform.infra.persistence.mapper.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import com.metric.platform.common.service.RedisService;
import io.micrometer.core.instrument.Counter;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Date;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final SysUserMapper userMapper;
    private final SysRoleMapper roleMapper;
    private final SysUserRoleMapper userRoleMapper;
    private final SysPermissionMapper permissionMapper;
    private final SysRolePermissionMapper rolePermissionMapper;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;
    private final UserMappingService userMappingService;
    private final RedisService redisService;
    private final Counter loginCounter;

    @Override
    public LoginResponse login(LoginRequest request) {
        SysUser user = userMapper.selectOne(
                new LambdaQueryWrapper<SysUser>().eq(SysUser::getUsername, request.getUsername()));
        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BusinessException(401, "用户名或密码错误");
        }
        if (user.getStatus() != 1) {
            throw new BusinessException(403, "账号已被禁用");
        }

        List<String> roles = getUserRoles(user.getId());
        String roleStr = String.join(",", roles);

        String accessToken = jwtUtil.generateAccessToken(user.getId(), user.getUsername(), roleStr);
        String refreshToken = jwtUtil.generateRefreshToken(user.getId(), user.getUsername());

        loginCounter.increment();

        LoginResponse response = new LoginResponse();
        response.setAccessToken(accessToken);
        response.setRefreshToken(refreshToken);
        response.setExpiresIn(7200L);
        response.setUserInfo(getCurrentUser(user.getId()));

        try {
            userMappingService.syncUserToSuperSonic(user.getId());
            String ssToken = userMappingService.getSuperSonicTokenForUser(user.getId());
            Long ssUserId = userMappingService.getSuperSonicUserId(user.getId());
            response.setSuperSonicToken(ssToken);
            response.setSuperSonicUserId(ssUserId);
        } catch (Exception e) {
            log.warn("Failed to get SuperSonic token for user {}: {}", user.getUsername(), e.getMessage());
        }

        return response;
    }

    @Override
    public LoginResponse refreshToken(String refreshToken) {
        if (!jwtUtil.isTokenValid(refreshToken) || !"refresh".equals(jwtUtil.getTokenType(refreshToken))) {
            throw new BusinessException(401, "刷新Token无效或已过期");
        }
        Long userId = jwtUtil.getUserIdFromToken(refreshToken);
        String username = jwtUtil.getUsernameFromToken(refreshToken);
        List<String> roles = getUserRoles(userId);
        String roleStr = String.join(",", roles);

        String newAccessToken = jwtUtil.generateAccessToken(userId, username, roleStr);
        String newRefreshToken = jwtUtil.generateRefreshToken(userId, username);

        LoginResponse response = new LoginResponse();
        response.setAccessToken(newAccessToken);
        response.setRefreshToken(newRefreshToken);
        response.setExpiresIn(7200L);
        response.setUserInfo(getCurrentUser(userId));
        return response;
    }

    @Override
    public LoginResponse.UserInfo getCurrentUser(Long userId) {
        SysUser user = userMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException(404, "用户不存在");
        }

        List<String> roles = getUserRoles(userId);
        List<String> permissions = getUserPermissions(userId);

        LoginResponse.UserInfo userInfo = new LoginResponse.UserInfo();
        userInfo.setId(user.getId());
        userInfo.setUsername(user.getUsername());
        userInfo.setName(user.getName());
        userInfo.setEmail(user.getEmail());
        userInfo.setDepartment(user.getDepartment());
        userInfo.setAvatar(user.getAvatar());
        userInfo.setRoles(roles);
        userInfo.setPermissions(permissions);
        return userInfo;
    }

    @Override
    @Transactional
    public void register(RegisterRequest request) {
        Long count = userMapper.selectCount(
                new LambdaQueryWrapper<SysUser>().eq(SysUser::getUsername, request.getUsername()));
        if (count > 0) {
            throw new BusinessException("用户名已存在");
        }

        SysUser user = new SysUser();
        user.setUsername(request.getUsername());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());
        user.setDepartment(request.getDepartment());
        user.setStatus(1);
        userMapper.insert(user);

        SysUserRole userRole = new SysUserRole();
        userRole.setUserId(user.getId());
        userRole.setRoleId(5L);
        userRoleMapper.insert(userRole);

        try {
            userMappingService.syncUserToSuperSonic(user.getId());
        } catch (Exception e) {
            log.warn("Failed to sync new user {} to SuperSonic: {}", user.getUsername(), e.getMessage());
        }
    }

    @Override
    public void logout(String accessToken) {
        if (!jwtUtil.isTokenValid(accessToken)) {
            return;
        }
        Date expiration = jwtUtil.getExpirationFromToken(accessToken);
        long ttl = expiration.getTime() - System.currentTimeMillis();
        if (ttl > 0) {
            String key = Constants.REDIS_TOKEN_BLACKLIST_PREFIX + accessToken;
            redisService.set(key, "1", ttl, TimeUnit.MILLISECONDS);
            log.info("Token blacklisted, expires in {}ms", ttl);
        }
    }

    private List<String> getUserRoles(Long userId) {
        List<SysUserRole> userRoles = userRoleMapper.selectList(
                new LambdaQueryWrapper<SysUserRole>().eq(SysUserRole::getUserId, userId));
        if (userRoles.isEmpty()) return List.of();
        List<Long> roleIds = userRoles.stream().map(SysUserRole::getRoleId).collect(Collectors.toList());
        List<SysRole> roles = roleMapper.selectBatchIds(roleIds);
        return roles.stream().map(SysRole::getRoleCode).collect(Collectors.toList());
    }

    private List<String> getUserPermissions(Long userId) {
        List<SysUserRole> userRoles = userRoleMapper.selectList(
                new LambdaQueryWrapper<SysUserRole>().eq(SysUserRole::getUserId, userId));
        if (userRoles.isEmpty()) return List.of();
        List<Long> roleIds = userRoles.stream().map(SysUserRole::getRoleId).collect(Collectors.toList());
        List<SysRolePermission> rolePermissions = rolePermissionMapper.selectList(
                new LambdaQueryWrapper<SysRolePermission>().in(SysRolePermission::getRoleId, roleIds));
        if (rolePermissions.isEmpty()) return List.of();
        List<Long> permissionIds = rolePermissions.stream().map(SysRolePermission::getPermissionId).distinct().collect(Collectors.toList());
        List<SysPermission> permissions = permissionMapper.selectBatchIds(permissionIds);
        return permissions.stream().map(SysPermission::getPermissionCode).collect(Collectors.toList());
    }
}
