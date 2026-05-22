import React, { useState, useMemo, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Table } from '@/components/common/Table';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { pushService, PushTemplate } from '@/services/pushService';
import { notificationApi, NotificationDTO, PushRuleItem, PushChannelItem } from '@/services/notificationApi';
import {
  Bell,
  MessageCircle,
  Search,
  AlertTriangle,
  CheckCircle,
  Trash2,
  CheckCheck,
  Settings,
  Plus,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Minus,
  Calendar,
  Loader,
  Loader2,
  Send,
  Zap,
  Mail,
  Smartphone,
  Users,
  Activity,
  Play,
  Pause,
} from 'lucide-react';
import toast from 'react-hot-toast';

const operatorOptions = [
  { value: 'gt', label: '大于' },
  { value: 'gte', label: '大于等于' },
  { value: 'lt', label: '小于' },
  { value: 'lte', label: '小于等于' },
  { value: 'eq', label: '等于' },
  { value: 'neq', label: '不等于' },
];

const channelIconMap: Record<string, string> = {
  system: '📬',
  email: '📧',
  sms: '📱',
  wechat: '💬',
  dingtalk: '🔔',
  feishu: '📮',
};

export const Messages: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [pushRules, setPushRules] = useState<PushRuleItem[]>([]);
  const [channels, setChannels] = useState<PushChannelItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'messages' | 'rules' | 'channels' | 'execution'>('messages');
  const [filterType, setFilterType] = useState<string>('all');
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PushRuleItem | null>(null);
  const [executingRules, setExecutingRules] = useState(false);
  const [executionResult, setExecutionResult] = useState<{ executed: number; success: number; failed: number; messages: { type: string; content: string; time: string }[] } | null>(null);
  const [templates] = useState<PushTemplate[]>(pushService.getDefaultTemplates());

  const [ruleForm, setRuleForm] = useState({
    name: '',
    type: 'ask' as 'ask' | 'analysis',
    field: '',
    operator: 'gt' as 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'neq',
    value: '',
    targetQuery: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [notifsRes, rulesRes, channelsRes] = await Promise.all([
          notificationApi.list({ page: 1, size: 100 }),
          notificationApi.listPushRules(),
          notificationApi.listPushChannels(),
        ]);
        setNotifications(notifsRes.records || []);
        setPushRules(rulesRes || []);
        setChannels(channelsRes || []);
      } catch {
        toast.error('加载数据失败');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const unreadCount = notifications.filter((m) => m.isRead === 0).length;
  const enabledRulesCount = pushRules.filter((r) => r.status === 'enabled').length;

  const filteredNotifications =
    filterType === 'all' ? notifications : notifications.filter((m) => m.type === filterType);

  const stats = useMemo(() => {
    return {
      total: notifications.length,
      unread: unreadCount,
      rules: pushRules.length,
      enabled: enabledRulesCount,
    };
  }, [notifications.length, unreadCount, pushRules.length, enabledRulesCount]);

  const getMessageIcon = (type: string) => {
    switch (type) {
      case 'push':
        return <MessageCircle size={18} className="text-blue-500" />;
      case 'alert':
        return <AlertTriangle size={18} className="text-orange-500" />;
      case 'system':
        return <CheckCircle size={18} className="text-green-500" />;
      default:
        return <Bell size={18} className="text-gray-500" />;
    }
  };

  const getMessageTypeLabel = (type: string) => {
    switch (type) {
      case 'push':
        return '推送';
      case 'alert':
        return '告警';
      case 'system':
        return '系统';
      default:
        return type;
    }
  };

  const getMessageTypeColor = (type: string) => {
    switch (type) {
      case 'push':
        return 'bg-blue-100 text-blue-700';
      case 'alert':
        return 'bg-orange-100 text-orange-700';
      case 'system':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getOperatorIcon = (operator: string) => {
    switch (operator) {
      case 'gt':
      case 'gte':
        return <TrendingUp size={14} className="text-green-500" />;
      case 'lt':
      case 'lte':
        return <TrendingDown size={14} className="text-red-500" />;
      default:
        return <Minus size={14} className="text-gray-500" />;
    }
  };

  const handleMarkAsRead = async (id: number) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: 1 } : n))
      );
    } catch {
      toast.error('标记已读失败');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: 1 })));
    } catch {
      toast.error('全部标记已读失败');
    }
  };

  const handleDeleteMessage = async (id: number) => {
    try {
      await notificationApi.delete(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch {
      toast.error('删除消息失败');
    }
  };

  const handleOpenRuleModal = (rule?: PushRuleItem) => {
    if (rule) {
      setEditingRule(rule);
      setRuleForm({
        name: rule.ruleName,
        type: rule.ruleType as 'ask' | 'analysis',
        field: rule.field,
        operator: rule.operator as 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'neq',
        value: rule.thresholdValue,
        targetQuery: rule.targetQuery || '',
      });
    } else {
      setEditingRule(null);
      setRuleForm({
        name: '',
        type: 'ask',
        field: '',
        operator: 'gt',
        value: '',
        targetQuery: '',
      });
    }
    setRuleModalOpen(true);
  };

  const handleSaveRule = async () => {
    if (!ruleForm.name || !ruleForm.field || !ruleForm.value) {
      toast.error('请填写完整的规则信息');
      return;
    }

    const ruleData = {
      ruleName: ruleForm.name,
      ruleType: ruleForm.type,
      field: ruleForm.field,
      operator: ruleForm.operator,
      thresholdValue: ruleForm.value,
      targetQuery: ruleForm.targetQuery || undefined,
      pushChannels: '',
      pushUsers: '',
      status: 'enabled',
    };

    try {
      if (editingRule) {
        await notificationApi.updatePushRule(editingRule.id, ruleData);
        toast.success('规则更新成功');
      } else {
        await notificationApi.createPushRule(ruleData);
        toast.success('规则创建成功');
      }
      const rulesRes = await notificationApi.listPushRules();
      setPushRules(rulesRes || []);
    } catch {
      toast.error(editingRule ? '更新规则失败' : '创建规则失败');
    }

    setRuleModalOpen(false);
  };

  const handleDeletePushRule = async (id: number) => {
    try {
      await notificationApi.deletePushRule(id);
      const rulesRes = await notificationApi.listPushRules();
      setPushRules(rulesRes || []);
    } catch {
      toast.error('删除规则失败');
    }
  };

  const handleTogglePushRule = async (id: number) => {
    const rule = pushRules.find((r) => r.id === id);
    if (!rule) return;
    const newStatus = rule.status === 'enabled' ? 'disabled' : 'enabled';
    try {
      await notificationApi.togglePushRule(id, newStatus);
      const rulesRes = await notificationApi.listPushRules();
      setPushRules(rulesRes || []);
    } catch {
      toast.error('切换规则状态失败');
    }
  };

  const handleSimulateExecution = async () => {
    setExecutingRules(true);
    setExecutionResult(null);

    try {
      const result = await pushService.simulatePushExecution();
      setExecutionResult(result);
      toast.success(
        `执行完成：成功 ${result.success} 条，失败 ${result.failed} 条`
      );
    } catch (error: unknown) {
      toast.error('执行出错');
    } finally {
      setExecutingRules(false);
    }
  };

  const handleEvaluateRules = async () => {
    setExecutingRules(true);

    try {
      const result = await pushService.evaluateAllRules();
      const triggered = result.rules.filter((r) => r.triggered);

      if (triggered.length > 0) {
        toast.success(`检测到 ${triggered.length} 条规则被触发`);
      } else {
        toast('暂无规则被触发');
      }
    } catch (error: unknown) {
      toast.error('评估出错');
    } finally {
      setExecutingRules(false);
    }
  };

  const handleToggleChannel = async (channelId: number) => {
    const channel = channels.find((ch) => ch.id === channelId);
    if (!channel) return;
    const newEnabled = channel.enabled === 1 ? 0 : 1;
    try {
      await notificationApi.updatePushChannel(channelId, { enabled: newEnabled });
      setChannels((prev) =>
        prev.map((ch) =>
          ch.id === channelId ? { ...ch, enabled: newEnabled } : ch
        )
      );
      toast.success('渠道配置已更新');
    } catch {
      toast.error('更新渠道配置失败');
    }
  };

  const messageColumns = [
    {
      key: 'title',
      title: '消息内容',
      width: 400,
      render: (_: unknown, row: NotificationDTO) => (
        <div className="flex items-start gap-3">
          <div className="mt-1">{getMessageIcon(row.type)}</div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-xs px-2 py-0.5 rounded ${getMessageTypeColor(row.type)}`}>
                {getMessageTypeLabel(row.type)}
              </span>
              {row.isRead === 0 && (
                <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
              )}
            </div>
            <div className={`font-medium ${row.isRead === 1 ? 'text-gray-600' : 'text-gray-900'}`}>
              {row.title}
            </div>
            <div className="text-sm text-gray-500 mt-1 line-clamp-1">
              {row.content}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'createdAt',
      title: '时间',
      width: 180,
      render: (value: string) => <span className="text-sm text-gray-500">{value}</span>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 150,
      render: (_: unknown, row: NotificationDTO) => (
        <div className="flex items-center gap-2">
          {row.isRead === 0 && (
            <Button variant="text" size="sm" onClick={() => handleMarkAsRead(row.id)}>
              <CheckCheck size={16} />
              已读
            </Button>
          )}
          <Button variant="text" size="sm" onClick={() => handleDeleteMessage(row.id)}>
            <Trash2 size={16} className="text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  const ruleColumns = [
    {
      key: 'ruleName',
      title: '规则名称',
      width: 250,
      render: (value: string, row: PushRuleItem) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-xs text-gray-500">
            {row.ruleType === 'ask' ? '智能问数' : '根因分析'}
          </div>
        </div>
      ),
    },
    {
      key: 'field',
      title: '触发条件',
      width: 250,
      render: (_: unknown, row: PushRuleItem) => (
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium">{row.field}</span>
          <span className="text-gray-500">{getOperatorIcon(row.operator)}</span>
          <span className="text-gray-600">{row.thresholdValue}</span>
        </div>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (value: string) =>
        value === 'enabled' ? (
          <Badge status="success">已启用</Badge>
        ) : (
          <Badge status="default">已停用</Badge>
        ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 200,
      render: (_: unknown, row: PushRuleItem) => (
        <div className="flex items-center gap-2">
          <Button
            variant="text"
            size="sm"
            onClick={() => handleTogglePushRule(row.id)}
          >
            {row.status === 'enabled' ? (
              <>
                <Pause size={16} />
                停用
              </>
            ) : (
              <>
                <Play size={16} />
                启用
              </>
            )}
          </Button>
          <Button variant="text" size="sm" onClick={() => handleOpenRuleModal(row)}>
            <Settings size={16} />
          </Button>
          <Button variant="text" size="sm" onClick={() => handleDeletePushRule(row.id)}>
            <Trash2 size={16} className="text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <Loader2 size={32} className="animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">消息中心</h1>
          <p className="text-sm text-gray-500 mt-1">
            管理消息通知和推送规则
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={handleEvaluateRules} disabled={executingRules}>
            <Zap size={16} className="mr-1" />
            {executingRules ? '评估中...' : '评估规则'}
          </Button>
          <Button onClick={() => setActiveTab('rules')}>
            <Plus size={16} className="mr-1" />
            新建规则
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-blue-200 flex items-center justify-center">
              <Bell size={24} className="text-blue-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-900">{stats.total}</div>
              <div className="text-sm text-blue-700">消息总数</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-orange-200 flex items-center justify-center">
              <AlertTriangle size={24} className="text-orange-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-900">{stats.unread}</div>
              <div className="text-sm text-orange-700">未读消息</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-green-200 flex items-center justify-center">
              <Settings size={24} className="text-green-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-900">{stats.rules}</div>
              <div className="text-sm text-green-700">推送规则</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-emerald-200 flex items-center justify-center">
              <Activity size={24} className="text-emerald-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-900">{stats.enabled}</div>
              <div className="text-sm text-emerald-700">已启用规则</div>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('messages')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'messages'
                  ? 'text-emerald-600 border-b-2 border-emerald-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              消息列表 ({notifications.length})
            </button>
            <button
              onClick={() => setActiveTab('rules')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'rules'
                  ? 'text-emerald-600 border-b-2 border-emerald-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              推送规则 ({pushRules.length})
            </button>
            <button
              onClick={() => setActiveTab('channels')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'channels'
                  ? 'text-emerald-600 border-b-2 border-emerald-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              推送渠道
            </button>
            <button
              onClick={() => setActiveTab('execution')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'execution'
                  ? 'text-emerald-600 border-b-2 border-emerald-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              执行记录
            </button>
          </div>

          {activeTab === 'messages' && (
            <div className="flex items-center gap-4">
              <Select
                value={filterType}
                onChange={(val) => setFilterType(val as string)}
                options={[
                  { value: 'all', label: '全部类型' },
                  { value: 'push', label: '推送' },
                  { value: 'alert', label: '告警' },
                  { value: 'system', label: '系统' },
                ]}
              />
              {unreadCount > 0 && (
                <Button variant="secondary" onClick={handleMarkAllAsRead}>
                  <CheckCheck size={16} className="mr-1" />
                  全部已读
                </Button>
              )}
            </div>
          )}
        </div>

        {activeTab === 'messages' && (
          <>
            <Table columns={messageColumns} data={filteredNotifications} />
            {filteredNotifications.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <Bell size={48} className="mx-auto mb-3" />
                <p>暂无消息</p>
              </div>
            )}
          </>
        )}

        {activeTab === 'rules' && (
          <>
            <div className="mb-4 flex justify-end">
              <Button onClick={() => handleOpenRuleModal()}>
                <Plus size={16} className="mr-1" />
                新建规则
              </Button>
            </div>
            <Table columns={ruleColumns} data={pushRules} />
            {pushRules.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <Settings size={48} className="mx-auto mb-3" />
                <p>暂无推送规则</p>
              </div>
            )}
          </>
        )}

        {activeTab === 'channels' && (
          <div className="grid grid-cols-3 gap-4">
            {channels.map((channel) => (
              <div
                key={channel.id}
                className={`p-6 rounded-lg border-2 ${
                  channel.enabled === 1
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-gray-200 bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="text-2xl">{channelIconMap[channel.channelCode] || '📬'}</div>
                    <div>
                      <div className="font-medium text-gray-900">{channel.channelName}</div>
                      <div className="text-xs text-gray-500">
                        {channel.enabled === 1 ? '已启用' : '未启用'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggleChannel(channel.id)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      channel.enabled === 1 ? 'bg-emerald-500' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        channel.enabled === 1 ? 'left-7' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
                <div className="text-sm text-gray-600">
                  {channel.channelCode === 'system' && '平台内消息推送'}
                  {channel.channelCode === 'email' && '邮件通知服务'}
                  {channel.channelCode === 'sms' && '短信通知服务'}
                  {channel.channelCode === 'wechat' && '企业微信机器人'}
                  {channel.channelCode === 'dingtalk' && '钉钉群机器人'}
                  {channel.channelCode === 'feishu' && '飞书群机器人'}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'execution' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <div className="font-medium text-gray-900">推送执行模拟</div>
                <div className="text-sm text-gray-500">
                  模拟执行所有已启用的推送规则
                </div>
              </div>
              <Button
                onClick={handleSimulateExecution}
                disabled={executingRules}
              >
                {executingRules ? (
                  <>
                    <Loader size={16} className="mr-1 animate-spin" />
                    执行中...
                  </>
                ) : (
                  <>
                    <Send size={16} className="mr-1" />
                    执行推送
                  </>
                )}
              </Button>
            </div>

            {executionResult && (
              <div className="space-y-4">
                <Card className="bg-gradient-to-r from-emerald-50 to-blue-50 border-2 border-emerald-200">
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-emerald-600">
                        {executionResult.executed}
                      </div>
                      <div className="text-sm text-gray-600">总执行</div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-green-600">
                        {executionResult.success}
                      </div>
                      <div className="text-sm text-gray-600">成功</div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-red-600">
                        {executionResult.failed}
                      </div>
                      <div className="text-sm text-gray-600">失败</div>
                    </div>
                  </div>
                </Card>

                <div className="space-y-2">
                  <h3 className="font-medium text-gray-900">执行详情</h3>
                  <div className="bg-gray-900 rounded-lg p-4 max-h-64 overflow-y-auto">
                    {executionResult.messages.map((msg: { type: string; content: string; time: string }, idx: number) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-2 text-sm py-1 ${
                          msg.type === 'success' ? 'text-green-400' : 'text-red-400'
                        }`}
                      >
                        <span className="flex-shrink-0">
                          {msg.type === 'success' ? '✓' : '✗'}
                        </span>
                        <span className="flex-1">{msg.content}</span>
                        <span className="text-gray-500 flex-shrink-0">
                          {msg.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      <Modal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title={editingRule ? '编辑规则' : '新建规则'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              规则名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={ruleForm.name}
              onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
              placeholder="请输入规则名称"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">规则类型</label>
            <Select
              value={ruleForm.type}
              onChange={(val: string | number) => setRuleForm({ ...ruleForm, type: val as 'ask' | 'analysis' })}
              options={[
                { value: 'ask', label: '智能问数' },
                { value: 'analysis', label: '根因分析' },
              ]}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                监控字段 <span className="text-red-500">*</span>
              </label>
              <Select
                value={ruleForm.field}
                onChange={(val) => setRuleForm({ ...ruleForm, field: val as string })}
                options={[
                  { value: '销售额', label: '销售额' },
                  { value: '订单数', label: '订单数' },
                  { value: '用户数', label: '用户数' },
                  { value: '转化率', label: '转化率' },
                  { value: '指标波动', label: '指标波动' },
                ]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">条件</label>
              <Select
                value={ruleForm.operator}
                onChange={(val) => setRuleForm({ ...ruleForm, operator: val as 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'neq' })}
                options={operatorOptions}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                阈值 <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                value={ruleForm.value}
                onChange={(e) => setRuleForm({ ...ruleForm, value: e.target.value })}
                placeholder="请输入数值"
              />
            </div>
          </div>

          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="text-sm text-blue-800">
              <div className="font-medium mb-2">📋 规则预览</div>
              <p>
                当 <span className="font-semibold">{ruleForm.field || '字段'}</span>{' '}
                {getOperatorIcon(ruleForm.operator)}
                <span className="font-semibold"> {ruleForm.value || '阈值'}</span> 时，发送通知
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setRuleModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSaveRule}>保存规则</Button>
        </div>
      </Modal>
    </div>
  );
};
