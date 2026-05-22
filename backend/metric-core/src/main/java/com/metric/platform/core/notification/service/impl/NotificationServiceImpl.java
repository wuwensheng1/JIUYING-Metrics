package com.metric.platform.core.notification.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.notification.dto.NotificationDTO;
import com.metric.platform.core.notification.service.NotificationService;
import com.metric.platform.infra.persistence.entity.Notification;
import com.metric.platform.infra.persistence.entity.PushChannel;
import com.metric.platform.infra.persistence.entity.PushRule;
import com.metric.platform.infra.persistence.mapper.NotificationMapper;
import com.metric.platform.infra.persistence.mapper.PushChannelMapper;
import com.metric.platform.infra.persistence.mapper.PushRuleMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationMapper notificationMapper;
    private final PushRuleMapper pushRuleMapper;
    private final PushChannelMapper pushChannelMapper;

    @Override
    public PageResult<NotificationDTO> listNotifications(NotificationDTO.QueryRequest request) {
        LambdaQueryWrapper<Notification> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(request.getType())) {
            wrapper.eq(Notification::getType, request.getType());
        }
        if (StringUtils.hasText(request.getLevel())) {
            wrapper.eq(Notification::getLevel, request.getLevel());
        }
        if (request.getIsRead() != null) {
            wrapper.eq(Notification::getIsRead, request.getIsRead());
        }
        wrapper.orderByDesc(Notification::getCreatedAt);

        Page<Notification> pageResult = notificationMapper.selectPage(
                new Page<>(request.getPage(), request.getSize()), wrapper);

        List<NotificationDTO> dtos = pageResult.getRecords().stream()
                .map(this::convertToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, pageResult.getTotal(), request.getPage(), request.getSize());
    }

    @Override
    public NotificationDTO getById(Long id) {
        Notification notification = notificationMapper.selectById(id);
        if (notification == null) throw new BusinessException(404, "消息不存在");
        return convertToDTO(notification);
    }

    @Override
    @Transactional
    public void create(NotificationDTO.CreateRequest request) {
        Notification notification = new Notification();
        notification.setTitle(request.getTitle());
        notification.setContent(request.getContent());
        notification.setType(request.getType());
        notification.setLevel(request.getLevel() != null ? request.getLevel() : "info");
        notification.setSender(request.getSender() != null ? request.getSender() : "system");
        notification.setRecipientId(request.getRecipientId());
        notification.setLink(request.getLink());
        notification.setIsRead(0);
        notificationMapper.insert(notification);
    }

    @Override
    @Transactional
    public void markAsRead(Long id) {
        Notification notification = notificationMapper.selectById(id);
        if (notification == null) throw new BusinessException(404, "消息不存在");
        notification.setIsRead(1);
        notificationMapper.updateById(notification);
    }

    @Override
    @Transactional
    public void markAllAsRead() {
        Long currentUserId = getCurrentUserId();
        LambdaUpdateWrapper<Notification> wrapper = new LambdaUpdateWrapper<>();
        wrapper.eq(Notification::getIsRead, 0)
               .and(w -> w.eq(Notification::getRecipientId, currentUserId)
                       .or().isNull(Notification::getRecipientId))
               .set(Notification::getIsRead, 1);
        notificationMapper.update(null, wrapper);
    }

    private Long getCurrentUserId() {
        org.springframework.security.core.Authentication auth =
                org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getDetails() instanceof Long) {
            return (Long) auth.getDetails();
        }
        throw new com.metric.platform.common.exception.BusinessException(401, "未登录或登录已过期");
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Notification notification = notificationMapper.selectById(id);
        if (notification == null) throw new BusinessException(404, "消息不存在");
        notificationMapper.deleteById(id);
    }

    @Override
    public int getUnreadCount() {
        LambdaQueryWrapper<Notification> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Notification::getIsRead, 0);
        return Math.toIntExact(notificationMapper.selectCount(wrapper));
    }

    @Override
    public List<NotificationDTO.PushRuleItem> listPushRules() {
        LambdaQueryWrapper<PushRule> wrapper = new LambdaQueryWrapper<>();
        wrapper.orderByDesc(PushRule::getCreatedAt);
        List<PushRule> rules = pushRuleMapper.selectList(wrapper);
        return rules.stream().map(this::convertRuleToDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void createPushRule(NotificationDTO.PushRuleCreateRequest request) {
        PushRule rule = new PushRule();
        rule.setRuleName(request.getRuleName());
        rule.setRuleType(request.getRuleType());
        rule.setField(request.getField());
        rule.setOperator(request.getOperator());
        rule.setThresholdValue(request.getThresholdValue());
        rule.setTargetQuery(request.getTargetQuery());
        rule.setPushChannels(request.getPushChannels());
        rule.setPushUsers(request.getPushUsers());
        rule.setStatus("enabled");
        pushRuleMapper.insert(rule);
    }

    @Override
    @Transactional
    public void updatePushRule(Long id, NotificationDTO.PushRuleUpdateRequest request) {
        PushRule rule = pushRuleMapper.selectById(id);
        if (rule == null) throw new BusinessException(404, "推送规则不存在");

        if (request.getRuleName() != null) rule.setRuleName(request.getRuleName());
        if (request.getRuleType() != null) rule.setRuleType(request.getRuleType());
        if (request.getField() != null) rule.setField(request.getField());
        if (request.getOperator() != null) rule.setOperator(request.getOperator());
        if (request.getThresholdValue() != null) rule.setThresholdValue(request.getThresholdValue());
        if (request.getTargetQuery() != null) rule.setTargetQuery(request.getTargetQuery());
        if (request.getPushChannels() != null) rule.setPushChannels(request.getPushChannels());
        if (request.getPushUsers() != null) rule.setPushUsers(request.getPushUsers());
        if (request.getStatus() != null) rule.setStatus(request.getStatus());
        pushRuleMapper.updateById(rule);
    }

    @Override
    @Transactional
    public void deletePushRule(Long id) {
        PushRule rule = pushRuleMapper.selectById(id);
        if (rule == null) throw new BusinessException(404, "推送规则不存在");
        pushRuleMapper.deleteById(id);
    }

    @Override
    @Transactional
    public void togglePushRule(Long id, String status) {
        PushRule rule = pushRuleMapper.selectById(id);
        if (rule == null) throw new BusinessException(404, "推送规则不存在");
        rule.setStatus(status);
        pushRuleMapper.updateById(rule);
    }

    @Override
    public List<NotificationDTO.PushChannelItem> listPushChannels() {
        LambdaQueryWrapper<PushChannel> wrapper = new LambdaQueryWrapper<>();
        wrapper.orderByAsc(PushChannel::getId);
        List<PushChannel> channels = pushChannelMapper.selectList(wrapper);
        return channels.stream().map(this::convertChannelToDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void updatePushChannel(Long id, NotificationDTO.PushChannelUpdateRequest request) {
        PushChannel channel = pushChannelMapper.selectById(id);
        if (channel == null) throw new BusinessException(404, "推送渠道不存在");

        if (request.getEnabled() != null) channel.setEnabled(request.getEnabled());
        if (request.getConfig() != null) channel.setConfig(request.getConfig());
        pushChannelMapper.updateById(channel);
    }

    private NotificationDTO convertToDTO(Notification notification) {
        NotificationDTO dto = new NotificationDTO();
        dto.setId(notification.getId());
        dto.setTitle(notification.getTitle());
        dto.setContent(notification.getContent());
        dto.setType(notification.getType());
        dto.setLevel(notification.getLevel());
        dto.setSender(notification.getSender());
        dto.setIsRead(notification.getIsRead());
        dto.setRecipientId(notification.getRecipientId());
        dto.setLink(notification.getLink());
        dto.setCreatedAt(notification.getCreatedAt());
        return dto;
    }

    private NotificationDTO.PushRuleItem convertRuleToDTO(PushRule rule) {
        NotificationDTO.PushRuleItem dto = new NotificationDTO.PushRuleItem();
        dto.setId(rule.getId());
        dto.setRuleName(rule.getRuleName());
        dto.setRuleType(rule.getRuleType());
        dto.setField(rule.getField());
        dto.setOperator(rule.getOperator());
        dto.setThresholdValue(rule.getThresholdValue());
        dto.setTargetQuery(rule.getTargetQuery());
        dto.setPushChannels(rule.getPushChannels());
        dto.setPushUsers(rule.getPushUsers());
        dto.setStatus(rule.getStatus());
        dto.setLastExecutedAt(rule.getLastExecutedAt());
        dto.setCreatedAt(rule.getCreatedAt());
        return dto;
    }

    private NotificationDTO.PushChannelItem convertChannelToDTO(PushChannel channel) {
        NotificationDTO.PushChannelItem dto = new NotificationDTO.PushChannelItem();
        dto.setId(channel.getId());
        dto.setChannelCode(channel.getChannelCode());
        dto.setChannelName(channel.getChannelName());
        dto.setEnabled(channel.getEnabled());
        dto.setConfig(channel.getConfig());
        dto.setCreatedAt(channel.getCreatedAt());
        return dto;
    }
}
