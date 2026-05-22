package com.metric.platform.core.system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
public class UserDTO {
    private Long id;
    private String username;
    private String name;
    private String email;
    private String phone;
    private String department;
    private String avatar;
    private Integer status;
    private LocalDateTime createdAt;
    private List<String> roles;
    private Map<String, Object> settings;

    @Data
    public static class CreateRequest {
        private String username;
        private String password;
        private String name;
        private String email;
        private String phone;
        private String department;
        private List<Long> roleIds;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "姓名不能为空")
        private String name;
        private String email;
        private String phone;
        private String department;
        private Integer status;
        private List<Long> roleIds;
    }

    @Data
    public static class ChangePasswordRequest {
        @NotBlank(message = "旧密码不能为空")
        private String oldPassword;
        @NotBlank(message = "新密码不能为空")
        @Size(min = 6, max = 32, message = "新密码长度需在6-32字符之间")
        private String newPassword;
    }

    @Data
    public static class ProfileUpdateRequest {
        private String name;
        private String email;
        private String phone;
        private String avatar;
    }

    @Data
    public static class SettingsUpdateRequest {
        private Map<String, Object> settings;
    }
}
