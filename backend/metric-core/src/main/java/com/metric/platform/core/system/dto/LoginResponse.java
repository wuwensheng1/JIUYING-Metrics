package com.metric.platform.core.system.dto;

import lombok.Data;
import java.util.List;

@Data
public class LoginResponse {
    private String accessToken;
    private String refreshToken;
    private Long expiresIn;
    private UserInfo userInfo;
    private String superSonicToken;
    private Long superSonicUserId;

    @Data
    public static class UserInfo {
        private Long id;
        private String username;
        private String name;
        private String email;
        private String department;
        private String avatar;
        private List<String> roles;
        private List<String> permissions;
    }
}
