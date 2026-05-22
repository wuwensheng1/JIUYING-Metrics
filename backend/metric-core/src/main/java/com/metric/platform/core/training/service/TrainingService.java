package com.metric.platform.core.training.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.training.dto.TrainingDTO;

public interface TrainingService {
    PageResult<TrainingDTO> listTasks(int page, int size);
    TrainingDTO getById(Long id);
    void create(TrainingDTO.CreateRequest request);
    void pause(Long id);
    void resume(Long id);
    void delete(Long id);
    void startTraining(Long id);
}
