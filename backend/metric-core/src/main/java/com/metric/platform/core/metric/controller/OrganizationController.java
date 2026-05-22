package com.metric.platform.core.metric.controller;

import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.metric.dto.OrganizationDTO;
import com.metric.platform.core.metric.service.ImportExportService;
import com.metric.platform.core.metric.service.OrganizationService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@Tag(name = "组织架构管理")
@Slf4j
@RestController
@RequestMapping("/organization")
@RequiredArgsConstructor
public class OrganizationController {

    private final ImportExportService importExportService;
    private final OrganizationService organizationService;

    @RequirePermission("metric:read")
    @Operation(summary = "获取组织树列表")
    @GetMapping
    public Result<List<OrganizationDTO>> list() {
        return Result.success(organizationService.listOrganizations());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取组织详情")
    @GetMapping("/{id}")
    public Result<OrganizationDTO> get(@PathVariable Long id) {
        return Result.success(organizationService.getOrganizationById(id));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_ORGANIZATION", module = "organization", description = "创建组织")
    @Operation(summary = "创建组织")
    @PostMapping
    public Result<Void> create(@Valid @RequestBody OrganizationDTO.CreateRequest request) {
        organizationService.createOrganization(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "UPDATE_ORGANIZATION", module = "organization", description = "更新组织")
    @Operation(summary = "更新组织")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody OrganizationDTO.UpdateRequest request) {
        organizationService.updateOrganization(id, request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "DELETE_ORGANIZATION", module = "organization", description = "删除组织")
    @Operation(summary = "删除组织")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        organizationService.deleteOrganization(id);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "导出组织架构")
    @GetMapping("/export")
    public Result<String> exportOrganization() {
        String csvContent = importExportService.exportOrganization();
        return Result.success(csvContent);
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "IMPORT_ORGANIZATION", module = "organization", description = "导入组织架构")
    @Operation(summary = "导入组织架构")
    @PostMapping("/import")
    public Result<Map<String, Object>> importOrganization(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return Result.error(400, "上传文件不能为空");
        }
        if (file.getSize() > 5 * 1024 * 1024) {
            return Result.error(400, "文件大小不能超过5MB");
        }
        try {
            String csvContent = new String(file.getBytes(), "UTF-8");
            Map<String, Object> result = importExportService.importOrganization(csvContent);
            return Result.success(result);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Organization import failed", e);
            throw new BusinessException("组织架构导入失败: " + e.getMessage(), e);
        }
    }
}
