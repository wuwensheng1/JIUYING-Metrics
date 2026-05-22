package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.core.system.service.UserMappingService;
import com.metric.platform.infra.persistence.entity.SysUser;
import com.metric.platform.infra.persistence.entity.UserMapping;
import com.metric.platform.infra.persistence.mapper.SysUserMapper;
import com.metric.platform.infra.persistence.mapper.UserMappingMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserMappingServiceImpl implements UserMappingService {

    private final UserMappingMapper userMappingMapper;
    private final SysUserMapper sysUserMapper;
    private final SuperSonicProxyService superSonicProxy;
    private final ConfigService configService;

    @Value("${supersonic.user.default-password:metric123}")
    private String defaultUserPassword;

    @Override
    public UserMapping getByLocalUserId(Long localUserId) {
        return userMappingMapper.selectOne(
                new LambdaQueryWrapper<UserMapping>().eq(UserMapping::getLocalUserId, localUserId));
    }

    @Override
    public UserMapping getByLocalUsername(String localUsername) {
        return userMappingMapper.selectOne(
                new LambdaQueryWrapper<UserMapping>().eq(UserMapping::getLocalUsername, localUsername));
    }

    @Override
    @Transactional
    public UserMapping syncUserToSuperSonic(Long localUserId) {
        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic not enabled, skip user sync for localUserId={}", localUserId);
            return null;
        }

        SysUser localUser = sysUserMapper.selectById(localUserId);
        if (localUser == null) {
            log.warn("Local user not found: {}", localUserId);
            return null;
        }

        UserMapping existing = getByLocalUserId(localUserId);
        if (existing != null && "synced".equals(existing.getSyncStatus())) {
            return existing;
        }

        String ssUsername = "metric_" + localUser.getUsername();
        String ssPassword = generatePasswordForUser(localUser);

        Map<String, Object> registerConfig = new HashMap<>();
        registerConfig.put("name", ssUsername);
        registerConfig.put("password", ssPassword);
        registerConfig.put("displayName", localUser.getName());
        if (StringUtils.hasText(localUser.getEmail())) {
            registerConfig.put("email", localUser.getEmail());
        }

        JsonNode result = superSonicProxy.registerUser(registerConfig);
        int code = result.path("code").asInt(-1);

        if (code != 200 && code != 0) {
            String msg = result.path("msg").asText(result.path("message").asText("unknown"));
            if (msg.contains("already") || msg.contains("已存在") || msg.contains("duplicate") || msg.contains("exist")) {
                log.info("SuperSonic user {} already exists, finding ID", ssUsername);
            } else {
                log.error("Failed to register SuperSonic user {}: {}", ssUsername, msg);
                return saveMapping(localUserId, localUser.getUsername(), null, ssUsername,
                        "failed", "Register failed: " + msg);
            }
        }

        Long ssUserId = findSuperSonicUserId(ssUsername);

        return saveMapping(localUserId, localUser.getUsername(), ssUserId, ssUsername,
                "synced", null);
    }

    @Override
    @Transactional
    public void syncAllUsersToSuperSonic() {
        if (!superSonicProxy.isEnabled()) return;

        List<SysUser> users = sysUserMapper.selectList(
                new LambdaQueryWrapper<SysUser>().eq(SysUser::getDeleted, 0));

        for (SysUser user : users) {
            try {
                syncUserToSuperSonic(user.getId());
            } catch (Exception e) {
                log.warn("Failed to sync user {} to SuperSonic: {}", user.getUsername(), e.getMessage());
            }
        }
    }

    @Override
    @Transactional
    public void deleteUserMapping(Long localUserId) {
        userMappingMapper.delete(
                new LambdaQueryWrapper<UserMapping>().eq(UserMapping::getLocalUserId, localUserId));
    }

    @Override
    public List<UserMapping> listAll() {
        return userMappingMapper.selectList(
                new LambdaQueryWrapper<UserMapping>().orderByDesc(UserMapping::getCreatedAt));
    }

    @Override
    public String getSuperSonicTokenForUser(Long localUserId) {
        if (!superSonicProxy.isEnabled()) return superSonicProxy.getToken();

        UserMapping mapping = getByLocalUserId(localUserId);
        if (mapping == null || !"synced".equals(mapping.getSyncStatus())) {
            return superSonicProxy.getToken();
        }

        String ssPassword = configService.getValue("supersonic_user_default_password");
        if (!StringUtils.hasText(ssPassword)) ssPassword = defaultUserPassword;

        JsonNode tokenResult = superSonicProxy.getTokenForUser(mapping.getSupersonicUsername(), ssPassword);
        if (tokenResult.has("data") && tokenResult.get("data").isTextual()) {
            return tokenResult.get("data").asText();
        }

        return superSonicProxy.getToken();
    }

    @Override
    public Long getSuperSonicUserId(Long localUserId) {
        UserMapping mapping = getByLocalUserId(localUserId);
        return mapping != null ? mapping.getSupersonicUserId() : null;
    }

    private UserMapping saveMapping(Long localUserId, String localUsername,
                                    Long ssUserId, String ssUsername,
                                    String status, String error) {
        UserMapping mapping = getByLocalUserId(localUserId);
        if (mapping == null) {
            mapping = new UserMapping();
            mapping.setLocalUserId(localUserId);
            mapping.setLocalUsername(localUsername);
        }
        mapping.setSupersonicUserId(ssUserId);
        mapping.setSupersonicUsername(ssUsername);
        mapping.setSyncStatus(status);
        mapping.setLastSyncError(error);

        if (mapping.getId() == null) {
            userMappingMapper.insert(mapping);
        } else {
            userMappingMapper.updateById(mapping);
        }
        return mapping;
    }

    private Long findSuperSonicUserId(String ssUsername) {
        try {
            JsonNode userListResp = superSonicProxy.getUserList();
            JsonNode data = userListResp.has("data") ? userListResp.get("data") : userListResp;
            if (data.isArray()) {
                for (JsonNode user : data) {
                    if (ssUsername.equals(user.path("name").asText(""))) {
                        return user.path("id").asLong();
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Failed to find SuperSonic user ID for {}: {}", ssUsername, e.getMessage());
        }
        return null;
    }

    private String generatePasswordForUser(SysUser localUser) {
        String defaultPwd = configService.getValue("supersonic_user_default_password");
        return StringUtils.hasText(defaultPwd) ? defaultPwd : defaultUserPassword;
    }
}
