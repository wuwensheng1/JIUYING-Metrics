package com.metric.platform.core.metric.service;

import com.metric.platform.core.metric.dto.TagDTO;
import java.util.List;

public interface TagService {
    List<TagDTO> listAll();
    TagDTO getById(Long id);
    void create(TagDTO.CreateRequest request);
    void update(Long id, TagDTO.UpdateRequest request);
    void delete(Long id);
}
