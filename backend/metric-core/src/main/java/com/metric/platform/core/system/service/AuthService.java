package com.metric.platform.core.system.service;

import com.metric.platform.core.system.dto.LoginRequest;
import com.metric.platform.core.system.dto.LoginResponse;
import com.metric.platform.core.system.dto.RegisterRequest;

public interface AuthService {
    LoginResponse login(LoginRequest request);
    LoginResponse refreshToken(String refreshToken);
    LoginResponse.UserInfo getCurrentUser(Long userId);
    void register(RegisterRequest request);
    void logout(String accessToken);
}
