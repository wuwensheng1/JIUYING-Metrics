import React, { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { useAuthStore } from '@/stores/authStore';
import { authApi } from '@/services/authApi';
import { userApi } from '@/services/systemApi';
import { notificationApi, NotificationDTO } from '@/services/notificationApi';
import { User, Mail, Building, Lock, Bell, Check, MessageSquare, Clock, CheckCircle, XCircle, Trash2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface Notification {
  id: number;
  title: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'error';
  isRead: boolean;
  create_time: string;
}

export const ProfilePage: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'info' | 'password' | 'settings' | 'notifications'>('info');
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [editForm, setEditForm] = useState({ name: '', email: '', department: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      setEditForm({ name: user.name || '', email: user.email || '', department: user.department || '' });
    }
  }, [user]);

  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const userInfo = await authApi.getMe();
        updateUser({
          username: userInfo.username,
          name: userInfo.name,
          email: userInfo.email || undefined,
          department: userInfo.department || undefined,
          avatar: userInfo.avatar || undefined,
        });
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '获取用户信息失败');
      } finally {
        setProfileLoading(false);
      }
    };
    fetchUserInfo();
  }, []);

  const [passwords, setPasswords] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [settings, setSettings] = useState({
    language: 'zh-CN',
    theme: 'light',
    notifications: true,
  });

  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    notificationApi.list({ page: 1, size: 50 }).then(res => {
      setNotifications((res.records || []).map((n: NotificationDTO) => ({
        id: n.id,
        title: n.title,
        content: n.content,
        type: n.type as 'info' | 'warning' | 'success' | 'error',
        isRead: n.isRead === 1,
        create_time: n.createdAt,
      })));
    }).catch(() => { toast.error('获取通知失败'); });
  }, []);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handlePasswordChange = async () => {
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('两次输入的密码不一致');
      return;
    }
    if (passwords.newPassword.length < 6) {
      toast.error('新密码长度不能少于6位');
      return;
    }

    setLoading(true);
    try {
      await userApi.changePassword({
        oldPassword: passwords.oldPassword,
        newPassword: passwords.newPassword,
      });
      toast.success('密码修改成功');
      setPasswords({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '密码修改失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSettingsSave = async () => {
    setLoading(true);
    try {
      await userApi.updateSettings({
        language: settings.language,
        theme: settings.theme,
        notifications: settings.notifications,
      });
      toast.success('设置已保存');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '保存设置失败');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: number) => {
    setNotifications(notifications.map(n =>
      n.id === id ? { ...n, isRead: true } : n
    ));
    try {
      await notificationApi.markAsRead(id);
      toast.success('已标记为已读');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '操作失败');
    }
  };

  const handleMarkAllAsRead = async () => {
    setNotifications(notifications.map(n => ({ ...n, isRead: true })));
    try {
      await notificationApi.markAllAsRead();
      toast.success('已标记全部为已读');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '操作失败');
    }
  };

  const handleDeleteNotification = async (id: number) => {
    setNotifications(notifications.filter(n => n.id !== id));
    try {
      await notificationApi.delete(id);
      toast.success('消息已删除');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '删除失败');
    }
  };

  const handleUpdateProfile = async () => {
    try {
      await userApi.updateProfile({
        name: editForm.name,
        email: editForm.email,
        department: editForm.department,
      });
      toast.success('个人信息已保存');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '保存失败');
    }
  };

  const handleChangeAvatar = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    try {
      await userApi.updateProfile({ avatar: file.name });
      toast.success('头像更新成功');
    } catch {
      toast.error('头像更新失败');
    }
  };

  const handleViewDetail = (notification: Notification) => {
    setSelectedNotification(notification);
    if (!notification.isRead) {
      setNotifications(notifications.map(n =>
        n.id === notification.id ? { ...n, isRead: true } : n
      ));
    }
    setDetailModalOpen(true);
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'warning':
        return <Bell className="w-5 h-5 text-yellow-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <MessageSquare className="w-5 h-5 text-blue-500" />;
    }
  };

  const getNotificationBadge = (type: string) => {
    switch (type) {
      case 'success':
        return <Badge status="success">成功</Badge>;
      case 'warning':
        return <Badge status="warning">警告</Badge>;
      case 'error':
        return <Badge status="error">错误</Badge>;
      default:
        return <Badge status="info">通知</Badge>;
    }
  };

  const tabs = [
    { key: 'info', label: '基本信息', icon: User },
    { key: 'password', label: '修改密码', icon: Lock },
    { key: 'settings', label: '偏好设置', icon: Bell },
    { key: 'notifications', label: '消息通知', icon: MessageSquare, badge: unreadCount },
  ];

  return (
    <div className="max-w-5xl animate-fade-in">
      <div className="flex gap-6">
        <div className="w-64 flex-shrink-0">
          <Card>
            <div className="flex flex-col items-center text-center">
              <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mb-4">
                <User size={48} className="text-gray-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">
                {user?.name || '用户'}
              </h3>
              <p className="text-sm text-gray-500 mb-4">{user?.department}</p>
            </div>

            <div className="space-y-2 mt-6">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as 'info' | 'password' | 'settings' | 'notifications')}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors ${
                    activeTab === tab.key
                      ? 'bg-primary text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <tab.icon size={18} />
                    <span>{tab.label}</span>
                  </div>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className={`px-2 py-0.5 text-xs rounded-full ${
                      activeTab === tab.key
                        ? 'bg-white text-primary'
                        : 'bg-red-500 text-white'
                    }`}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="flex-1">
          {activeTab === 'info' && (
            <Card title="基本信息">
              {profileLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 size={24} className="animate-spin text-gray-400" />
                </div>
              ) : (
              <div className="space-y-6">
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center">
                    <User size={40} className="text-gray-500" />
                  </div>
                  <div>
                    <Button variant="secondary" size="sm" onClick={handleChangeAvatar}>
                      更换头像
                    </Button>
                    <p className="text-xs text-gray-500 mt-2">支持 JPG、PNG 格式，文件小于 2MB</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      用户名
                    </label>
                    <Input value={user?.username || ''} disabled />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      姓名
                    </label>
                    <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Mail size={14} className="inline mr-1" />
                      邮箱
                    </label>
                    <Input value={editForm.email} type="email" onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Building size={14} className="inline mr-1" />
                      部门
                    </label>
                    <Input value={editForm.department} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-200">
                  <Button variant="primary" onClick={handleUpdateProfile}>保存修改</Button>
                </div>
              </div>
              )}
            </Card>
          )}

          {activeTab === 'password' && (
            <Card title="修改密码">
              <div className="space-y-6 max-w-md">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    原密码
                  </label>
                  <Input
                    type="password"
                    value={passwords.oldPassword}
                    onChange={(e) =>
                      setPasswords({ ...passwords, oldPassword: e.target.value })
                    }
                    placeholder="请输入原密码"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    新密码
                  </label>
                  <Input
                    type="password"
                    value={passwords.newPassword}
                    onChange={(e) =>
                      setPasswords({ ...passwords, newPassword: e.target.value })
                    }
                    placeholder="请输入新密码"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    确认密码
                  </label>
                  <Input
                    type="password"
                    value={passwords.confirmPassword}
                    onChange={(e) =>
                      setPasswords({ ...passwords, confirmPassword: e.target.value })
                    }
                    placeholder="请再次输入新密码"
                  />
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-200">
                  <Button
                    variant="primary"
                    onClick={handlePasswordChange}
                    loading={loading}
                  >
                    确认修改
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {activeTab === 'settings' && (
            <Card title="偏好设置">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    语言
                  </label>
                  <div className="flex gap-3">
                    {['zh-CN', 'en-US'].map((lang) => (
                      <button
                        key={lang}
                        onClick={() => setSettings({ ...settings, language: lang })}
                        className={`px-4 py-2 rounded-lg border transition-colors ${
                          settings.language === lang
                            ? 'border-primary bg-primary-light text-primary'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        {lang === 'zh-CN' ? '简体中文' : 'English'}
                        {settings.language === lang && (
                          <Check size={14} className="inline ml-1" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    主题
                  </label>
                  <div className="flex gap-3">
                    {[
                      { key: 'light', label: '浅色' },
                      { key: 'dark', label: '深色' },
                      { key: 'auto', label: '跟随系统' },
                    ].map((theme) => (
                      <button
                        key={theme.key}
                        onClick={() => setSettings({ ...settings, theme: theme.key })}
                        className={`px-4 py-2 rounded-lg border transition-colors ${
                          settings.theme === theme.key
                            ? 'border-primary bg-primary-light text-primary'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        {theme.label}
                        {settings.theme === theme.key && (
                          <Check size={14} className="inline ml-1" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between py-4 border-t border-gray-200">
                  <div>
                    <div className="font-medium text-gray-900">消息通知</div>
                    <div className="text-sm text-gray-500">接收系统推送和提醒</div>
                  </div>
                  <button
                    onClick={() =>
                      setSettings({ ...settings, notifications: !settings.notifications })
                    }
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      settings.notifications ? 'bg-primary' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        settings.notifications ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-200">
                  <Button variant="primary" onClick={handleSettingsSave} loading={loading}>
                    保存设置
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {activeTab === 'notifications' && (
            <Card 
              title={
                <div className="flex items-center gap-2">
                  <span>消息通知</span>
                  {unreadCount > 0 && (
                    <Badge status="error">{unreadCount} 未读</Badge>
                  )}
                </div>
              }
              actions={
                unreadCount > 0 && (
                  <Button variant="text" size="sm" onClick={handleMarkAllAsRead}>
                    全部标为已读
                  </Button>
                )
              }
            >
              <div className="space-y-3">
                {notifications.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <MessageSquare size={48} className="mx-auto mb-3 text-gray-300" />
                    <p>暂无消息通知</p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      onClick={() => handleViewDetail(notification)}
                      className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-sm ${
                        notification.isRead
                          ? 'bg-white border-gray-200'
                          : 'bg-primary-light border-primary'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <h4 className={`text-sm font-medium ${
                                notification.isRead ? 'text-gray-600' : 'text-gray-900'
                              }`}>
                                {notification.title}
                              </h4>
                              {getNotificationBadge(notification.type)}
                            </div>
                            {!notification.isRead && (
                              <span className="w-2 h-2 bg-primary rounded-full"></span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 line-clamp-2 mb-2">
                            {notification.content}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-gray-400">
                            <span className="flex items-center gap-1">
                              <Clock size={12} />
                              {notification.create_time}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {!notification.isRead && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkAsRead(notification.id);
                              }}
                              className="p-1.5 text-gray-400 hover:text-primary transition-colors"
                              title="标为已读"
                            >
                              <CheckCircle size={16} />
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNotification(notification.id);
                            }}
                            className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                            title="删除"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={selectedNotification?.title || ''}
        size="md"
      >
        {selectedNotification && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              {getNotificationIcon(selectedNotification.type)}
              {getNotificationBadge(selectedNotification.type)}
              <span className="text-sm text-gray-500 flex items-center gap-1">
                <Clock size={14} />
                {selectedNotification.create_time}
              </span>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {selectedNotification.content}
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t border-gray-200">
              <Button variant="secondary" onClick={() => setDetailModalOpen(false)}>
                关闭
              </Button>
              {!selectedNotification.isRead && (
                <Button
                  variant="primary"
                  onClick={() => {
                    handleMarkAsRead(selectedNotification.id);
                    setDetailModalOpen(false);
                  }}
                >
                  标为已读
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
