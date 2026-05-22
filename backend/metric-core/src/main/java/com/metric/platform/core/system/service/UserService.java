package com.metric.platform.core.system.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.system.dto.UserDTO;

public interface UserService {
    PageResult<UserDTO> listUsers(int page, int size, String keyword);
    UserDTO getUserById(Long id);
    void createUser(UserDTO.CreateRequest request);
    void updateUser(Long id, UserDTO.UpdateRequest request);
    void deleteUser(Long id);
    void resetPassword(Long id, String newPassword);
    void changePassword(Long userId, UserDTO.ChangePasswordRequest request);
    void updateProfile(Long userId, UserDTO.ProfileUpdateRequest request);
    void updateSettings(Long userId, UserDTO.SettingsUpdateRequest request);
}
