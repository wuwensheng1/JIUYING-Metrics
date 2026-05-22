package com.metric.platform.core.permission.service;

import com.metric.platform.infra.persistence.entity.DataPermissionPolicy;
import java.util.List;

public interface PermissionSyncService {

    int syncPermissionsToSuperSonic();

    int syncPermissionToSuperSonic(DataPermissionPolicy policy);

    int syncAllActivePermissions();

    List<DataPermissionPolicy> getUnsyncedPermissions();

    void assignDataSetAdmin(Long dataSetId, Long superSonicUserId);

    void assignDataSetViewer(Long dataSetId, Long superSonicUserId);

    void removeDataSetAccess(Long dataSetId, Long superSonicUserId);
}
