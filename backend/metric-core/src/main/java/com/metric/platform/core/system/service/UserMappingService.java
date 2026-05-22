package com.metric.platform.core.system.service;

import com.metric.platform.infra.persistence.entity.UserMapping;
import java.util.List;

public interface UserMappingService {

    UserMapping getByLocalUserId(Long localUserId);

    UserMapping getByLocalUsername(String localUsername);

    UserMapping syncUserToSuperSonic(Long localUserId);

    void syncAllUsersToSuperSonic();

    void deleteUserMapping(Long localUserId);

    List<UserMapping> listAll();

    String getSuperSonicTokenForUser(Long localUserId);

    Long getSuperSonicUserId(Long localUserId);
}
