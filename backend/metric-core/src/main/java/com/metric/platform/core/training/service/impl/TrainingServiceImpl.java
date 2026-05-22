package com.metric.platform.core.training.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.training.dto.TrainingDTO;
import com.metric.platform.core.training.service.TrainingService;
import com.metric.platform.infra.persistence.entity.TrainingTask;
import com.metric.platform.infra.persistence.mapper.TrainingTaskMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TrainingServiceImpl implements TrainingService {

    private final TrainingTaskMapper trainingTaskMapper;

    @Override
    public PageResult<TrainingDTO> listTasks(int page, int size) {
        LambdaQueryWrapper<TrainingTask> wrapper = new LambdaQueryWrapper<TrainingTask>()
                .orderByDesc(TrainingTask::getCreatedAt);
        Page<TrainingTask> result = trainingTaskMapper.selectPage(new Page<>(page, size), wrapper);
        List<TrainingDTO> dtos = result.getRecords().stream().map(this::convertToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    public TrainingDTO getById(Long id) {
        TrainingTask entity = trainingTaskMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "训练任务不存在");
        return convertToDTO(entity);
    }

    @Override
    @Transactional
    public void create(TrainingDTO.CreateRequest request) {
        TrainingTask entity = new TrainingTask();
        entity.setTaskName(request.getTaskName());
        entity.setModelId(request.getModelId());
        entity.setModelType(request.getModelType());
        entity.setDataset(request.getDataset());
        entity.setEpochs(request.getEpochs());
        entity.setCreator(request.getCreator());
        entity.setStatus("pending");
        entity.setProgress(0);
        entity.setCurrentEpoch(0);
        entity.setStartTime(LocalDateTime.now());
        trainingTaskMapper.insert(entity);
    }

    @Override
    @Transactional
    public void pause(Long id) {
        TrainingTask entity = trainingTaskMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "训练任务不存在");
        if (!"running".equals(entity.getStatus())) throw new BusinessException("只有运行中的任务可以暂停");
        entity.setStatus("paused");
        trainingTaskMapper.updateById(entity);
    }

    @Override
    public void resume(Long id) {
        TrainingTask entity = trainingTaskMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "训练任务不存在");
        if (!"paused".equals(entity.getStatus())) throw new BusinessException("只有暂停的任务可以恢复");
        entity.setStatus("running");
        trainingTaskMapper.updateById(entity);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        TrainingTask entity = trainingTaskMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "训练任务不存在");
        if ("running".equals(entity.getStatus())) throw new BusinessException(409, "运行中的任务不能删除，请先暂停");
        entity.setDeleted(1);
        trainingTaskMapper.updateById(entity);
    }
    
    @Override
    @Transactional
    public void startTraining(Long id) {
        TrainingTask entity = trainingTaskMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "训练任务不存在");
        if ("running".equals(entity.getStatus())) throw new BusinessException(409, "任务已在运行中");
        
        entity.setStatus("running");
        entity.setStartTime(LocalDateTime.now());
        trainingTaskMapper.updateById(entity);
        
        CompletableFuture.runAsync(() -> {
            simulateTraining(entity);
        });
    }
    
    private void simulateTraining(TrainingTask entity) {
        for (int epoch = 1; epoch <= entity.getEpochs(); epoch++) {
            TrainingTask current = trainingTaskMapper.selectById(entity.getId());
            if (current == null || !"running".equals(current.getStatus())) {
                return;
            }
            
            try {
                Thread.sleep(1000);
                current.setCurrentEpoch(epoch);
                current.setProgress((int) ((epoch * 100.0) / current.getEpochs()));
                current.setLoss(BigDecimal.valueOf(2.0 - (epoch * 1.8 / current.getEpochs())));
                current.setAccuracy(BigDecimal.valueOf(0.5 + (epoch * 0.5 / current.getEpochs())));
                trainingTaskMapper.updateById(current);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                current.setStatus("paused");
                trainingTaskMapper.updateById(current);
                return;
            }
        }
        
        TrainingTask finalEntity = trainingTaskMapper.selectById(entity.getId());
        if (finalEntity != null && "running".equals(finalEntity.getStatus())) {
            finalEntity.setStatus("completed");
            finalEntity.setEndTime(LocalDateTime.now());
            trainingTaskMapper.updateById(finalEntity);
        }
    }

    private TrainingDTO convertToDTO(TrainingTask entity) {
        TrainingDTO dto = new TrainingDTO();
        dto.setId(entity.getId());
        dto.setTaskName(entity.getTaskName());
        dto.setModelId(entity.getModelId());
        dto.setModelType(entity.getModelType());
        dto.setDataset(entity.getDataset());
        dto.setStatus(entity.getStatus());
        dto.setProgress(entity.getProgress());
        dto.setEpochs(entity.getEpochs());
        dto.setCurrentEpoch(entity.getCurrentEpoch());
        dto.setAccuracy(entity.getAccuracy());
        dto.setLoss(entity.getLoss());
        dto.setStartTime(entity.getStartTime());
        dto.setEndTime(entity.getEndTime());
        dto.setCreator(entity.getCreator());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
