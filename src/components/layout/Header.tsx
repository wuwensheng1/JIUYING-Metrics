import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Search, User, MessageCircle, AlertTriangle, CheckCircle, Settings, Trash2, CheckCheck, LogOut, ChevronDown, Shield } from 'lucide-react';
import { useMessageStore, Message } from '@/stores/messageStore';
import { useAuthStore, getRoleDisplayName } from '@/stores/authStore';
import { Badge } from '../common/Badge';

const routeNames: Record<string, string> = {
  '/dashboard': '工作台',
  '/ask': '智能问数',
  '/analysis': '根因分析',
  '/metric/catalog': '指标目录',
  '/metric/atomic': '原始指标',
  '/metric/derived': '衍生指标',
  '/metric/dimension': '指标维度',
  '/metric/organization': '组织管理',
  '/metric/model': '指标模型',
  '/metric/market': '指标市场',
  '/metric/standard': '指标标准',
  '/metric/quality': '质量监控',
  '/metric/alert': '告警规则',
  '/metric/approval': '审批管理',
  '/metric/comparison': '对标分析',
  '/metric/report': '指标报告',
  '/datasource': '数据源',
  '/schedule': '任务调度',
  '/messages': '消息中心',
  '/profile': '个人中心',
  '/ai/training': '训练任务管理',
  '/ai/models': '模型注册中心',
  '/system/users': '用户管理',
  '/system/roles': '角色管理',
  '/system/permissions': '权限管理',
  '/system/data-permission': '数据权限',
  '/system/config': '系统配置',
  '/system/audit': '审计日志',
  '/system/monitor': '系统监控',
};

export const Header: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { messages, markAsRead, markAllAsRead, deleteMessage } = useMessageStore();
  const { user, logout } = useAuthStore();
  const [showMessagePopup, setShowMessagePopup] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const messageRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const currentPage = routeNames[location.pathname] || '页面';
  const unreadCount = messages.filter(m => !m.isRead).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (messageRef.current && !messageRef.current.contains(event.target as Node)) {
        setShowMessagePopup(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };

    if (showMessagePopup || showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMessagePopup, showUserMenu]);

  const getMessageIcon = (type: Message['type']) => {
    switch (type) {
      case 'push':
        return <MessageCircle size={16} className="text-blue-500" />;
      case 'alert':
        return <AlertTriangle size={16} className="text-orange-500" />;
      case 'system':
        return <CheckCircle size={16} className="text-green-500" />;
      default:
        return <Bell size={16} className="text-gray-500" />;
    }
  };

  const getMessageTypeLabel = (type: Message['type']) => {
    switch (type) {
      case 'push':
        return '推送';
      case 'alert':
        return '告警';
      case 'system':
        return '系统';
      default:
        return '通知';
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <h2 className="text-lg font-semibold text-gray-900">{currentPage}</h2>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative" ref={messageRef}>
          <button
            onClick={() => setShowMessagePopup(!showMessagePopup)}
            className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Bell size={20} className="text-gray-600" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showMessagePopup && (
            <div className="absolute right-0 top-full mt-2 w-96 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">消息中心</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => markAllAsRead()}
                    className="text-xs text-primary hover:underline"
                  >
                    全部已读
                  </button>
                </div>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {messages.length === 0 ? (
                  <div className="p-8 text-center text-gray-400">
                    <MessageCircle size={32} className="mx-auto mb-2" />
                    <p>暂无消息</p>
                  </div>
                ) : (
                  messages.slice(0, 5).map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-4 border-b border-gray-100 hover:bg-gray-50 ${
                        !msg.isRead ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-1">{getMessageIcon(msg.type)}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs text-gray-400">
                              {getMessageTypeLabel(msg.type)}
                            </span>
                            {!msg.isRead && (
                              <span className="w-2 h-2 bg-primary rounded-full"></span>
                            )}
                          </div>
                          <h4 className="text-sm font-medium text-gray-900 truncate">
                            {msg.title}
                          </h4>
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                            {msg.content}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              onClick={() => markAsRead(msg.id)}
                              className="text-xs text-primary hover:underline"
                            >
                              标记已读
                            </button>
                            <button
                              onClick={() => deleteMessage(msg.id)}
                              className="text-xs text-red-500 hover:underline"
                            >
                              删除
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-3 border-t border-gray-200">
                <button
                  onClick={() => navigate('/messages')}
                  className="w-full text-center text-sm text-primary hover:underline"
                >
                  查看全部消息
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative" ref={userMenuRef}>
          <button
            className="flex items-center gap-3 pl-4 border-l border-gray-200 hover:bg-gray-50 p-2 rounded-md transition-colors"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <div className="text-right">
              <div className="text-sm font-medium text-gray-900">{user?.name || '用户'}</div>
              <div className="flex items-center gap-2">
                <Badge
                  status={user?.role === 'admin' ? 'error' : 'info'}
                  size="sm"
                >
                  {getRoleDisplayName(user?.role || 'business_user')}
                </Badge>
              </div>
            </div>
            <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-medium">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <ChevronDown size={16} className="text-gray-400" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-lg font-medium">
                    {user?.name?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">{user?.name || '用户'}</div>
                    <div className="text-sm text-gray-500">{user?.email || user?.username}</div>
                  </div>
                </div>
              </div>

              <div className="p-2">
                <button
                  onClick={() => {
                    navigate('/profile');
                    setShowUserMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg"
                >
                  <User size={16} />
                  <span>个人中心</span>
                </button>
                <button
                  onClick={() => {
                    navigate('/profile');
                    setShowUserMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg"
                >
                  <Settings size={16} />
                  <span>账号设置</span>
                </button>
                {user?.role === 'admin' && (
                  <button
                    onClick={() => {
                      navigate('/system/users');
                      setShowUserMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg"
                  >
                    <Shield size={16} />
                    <span>系统管理</span>
                  </button>
                )}
              </div>

              <div className="p-2 border-t border-gray-200">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <LogOut size={16} />
                  <span>退出登录</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
