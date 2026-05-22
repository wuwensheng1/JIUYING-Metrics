import React, { useState, useMemo, useEffect } from 'react';
import { Card, StatCard } from '@/components/common/Card';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Select } from '@/components/common/Select';
import { Badge } from '@/components/common/Badge';
import {
  Bell,
  AlertTriangle,
  Zap,
  Clock,
  Plus,
  Search,
  Eye,
  Loader2,
  Edit2,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Mail,
  MessageSquare,
  Smartphone,
  CheckCircle,
  XCircle,
  Wrench,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { alertApi, AlertRuleDTO, AlertHistoryDTO } from '@/services/alertApi';
import { metricApi } from '@/services/metricApi';
import { aiApi } from '@/services/aiApi';

interface AlertRule {
  id: number;
  rule_name: string;
  metric_name: string;
  condition_type: 'absolute' | 'mom' | 'yoy';
  operator: '>' | '<' | '>=' | '<=' | '==';
  threshold: number;
  level: 'critical' | 'warning' | 'info';
  notify_method: ('email' | 'dingtalk' | 'wecom')[];
  notify_users: string;
  enabled: boolean;
}

interface AlertHistory {
  id: number;
  alert_time: string;
  metric_name: string;
  rule_name: string;
  level: 'critical' | 'warning' | 'info';
  current_value: number;
  threshold: number;
  status: 'unhandled' | 'confirmed' | 'fixing' | 'resolved' | 'closed' | 'ignored';
  handler: string;
  handle_time: string;
}

const conditionTypeOptions = [
  { value: 'absolute', label: '绝对值' },
  { value: 'mom', label: '环比' },
  { value: 'yoy', label: '同比' },
];

const operatorOptions = [
  { value: '>', label: '>' },
  { value: '<', label: '<' },
  { value: '>=', label: '>=' },
  { value: '<=', label: '<=' },
  { value: '==', label: '==' },
];

const levelOptions = [
  { value: 'critical', label: '严重' },
  { value: 'warning', label: '警告' },
  { value: 'info', label: '提示' },
];

const notifyMethodOptions = [
  { value: 'email', label: '邮件' },
  { value: 'dingtalk', label: '钉钉' },
  { value: 'wecom', label: '企微' },
];

const mapRuleFromDTO = (dto: AlertRuleDTO): AlertRule => ({
  id: dto.id,
  rule_name: dto.ruleName,
  metric_name: dto.metricName,
  condition_type: dto.conditionType as 'absolute' | 'mom' | 'yoy',
  operator: dto.operator as '>' | '<' | '>=' | '<=' | '==',
  threshold: dto.threshold,
  level: dto.level as 'critical' | 'warning' | 'info',
  notify_method: dto.notifyMethod ? (dto.notifyMethod.split(',').filter(Boolean) as ('email' | 'dingtalk' | 'wecom')[]) : [],
  notify_users: dto.notifyUsers,
  enabled: dto.status === 'active',
});

const mapHistoryFromDTO = (dto: AlertHistoryDTO): AlertHistory => ({
  id: dto.id,
  alert_time: dto.alertTime,
  metric_name: dto.metricName,
  rule_name: dto.ruleName,
  level: dto.level as 'critical' | 'warning' | 'info',
  current_value: dto.alertValue,
  threshold: dto.threshold,
  status: dto.status as AlertHistory['status'],
  handler: dto.handler,
  handle_time: dto.handleTime,
});

const getConditionLabel = (type: string) => {
  const map: Record<string, string> = { absolute: '绝对值', mom: '环比', yoy: '同比' };
  return map[type] || type;
};

const getLevelBadge = (level: string) => {
  const map: Record<string, { status: 'error' | 'warning' | 'info'; label: string }> = {
    critical: { status: 'error', label: '严重' },
    warning: { status: 'warning', label: '警告' },
    info: { status: 'info', label: '提示' },
  };
  const config = map[level] || { status: 'default' as const, label: level };
  return <Badge status={config.status} size="sm">{config.label}</Badge>;
};

const getNotifyMethodIcons = (methods: string[]) => {
  const iconMap: Record<string, React.ReactNode> = {
    email: <Mail size={14} />,
    dingtalk: <MessageSquare size={14} />,
    wecom: <Smartphone size={14} />,
  };
  const labelMap: Record<string, string> = { email: '邮件', dingtalk: '钉钉', wecom: '企微' };
  return (
    <div className="flex items-center gap-2">
      {methods.map((m) => (
        <span key={m} className="flex items-center gap-1 text-gray-600">
          {iconMap[m]}
          <span className="text-xs">{labelMap[m]}</span>
        </span>
      ))}
    </div>
  );
};

const getStatusBadge = (status: string) => {
  const map: Record<string, { badgeStatus: 'error' | 'warning' | 'success' | 'info' | 'default'; label: string }> = {
    unhandled: { badgeStatus: 'error', label: '未处理' },
    confirmed: { badgeStatus: 'warning', label: '已确认' },
    fixing: { badgeStatus: 'info', label: '修复中' },
    resolved: { badgeStatus: 'success', label: '已解决' },
    closed: { badgeStatus: 'default', label: '已关闭' },
    ignored: { badgeStatus: 'default', label: '已忽略' },
  };
  const config = map[status] || { badgeStatus: 'default' as const, label: status };
  return <Badge status={config.badgeStatus} size="sm">{config.label}</Badge>;
};

const initialFormData = {
  rule_name: '',
  metric_name: '',
  condition_type: 'absolute' as 'absolute' | 'mom' | 'yoy',
  operator: '>' as '>' | '<' | '>=' | '<=' | '==',
  threshold: '',
  level: 'warning' as 'critical' | 'warning' | 'info',
  notify_method: [] as ('email' | 'dingtalk' | 'wecom')[],
  notify_users: '',
};

export const MetricsAlert: React.FC = () => {
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [history, setHistory] = useState<AlertHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterLevel, setFilterLevel] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'rules' | 'history'>('rules');
  const [formData, setFormData] = useState(initialFormData);
  const [recheckModalOpen, setRecheckModalOpen] = useState(false);
  const [recheckAlertId, setRecheckAlertId] = useState<number | null>(null);
  const [recheckResult, setRecheckResult] = useState<'pass' | 'fail' | ''>('');
  const [recheckNote, setRecheckNote] = useState('');
  const [previewValue, setPreviewValue] = useState<number | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [metricOptions, setMetricOptions] = useState<{value: string; label: string}[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [rulesRes, historyRes] = await Promise.all([
          alertApi.listRules(),
          alertApi.listHistory({ page: 1, size: 100 }),
        ]);
        setRules(rulesRes.records.map(mapRuleFromDTO));
        setHistory(historyRes.records.map(mapHistoryFromDTO));
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '获取数据失败');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    metricApi.list({ page: 1, size: 100 }).then(res => {
      const options = (res.records || []).map((m: { metricCode: string; metricName: string }) => ({ value: m.metricCode, label: m.metricName }));
      setMetricOptions(options);
    }).catch(() => { toast.error('获取指标列表失败'); });
  }, []);

  const stats = useMemo(() => {
    const totalRules = rules.length;
    const activeAlerts = history.filter((h) => h.status === 'unhandled').length;
    const todayTriggers = history.filter((h) => h.alert_time.startsWith(new Date().toISOString().slice(0, 10))).length;
    const handled = history.filter((h) => h.handle_time && h.handle_time !== '-' && h.status !== 'unhandled');
    const avgResponseMin = handled.length > 0
      ? Math.round(handled.reduce((sum, h) => {
          const alertTs = new Date(h.alert_time).getTime();
          const handleTs = new Date(h.handle_time).getTime();
          return sum + (handleTs - alertTs) / 60000;
        }, 0) / handled.length)
      : 0;
    const closedAlerts = history.filter((h) => h.status === 'closed').length;
    return { totalRules, activeAlerts, todayTriggers, avgResponseMin, closedAlerts };
  }, [rules, history]);

  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      const matchKeyword =
        !searchKeyword ||
        (rule.rule_name || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (rule.metric_name || '').toLowerCase().includes(searchKeyword.toLowerCase());
      const matchLevel = !filterLevel || rule.level === filterLevel;
      const matchStatus = !filterStatus || (filterStatus === 'enabled' ? rule.enabled : !rule.enabled);
      return matchKeyword && matchLevel && matchStatus;
    });
  }, [rules, searchKeyword, filterLevel, filterStatus]);

  const filteredHistory = useMemo(() => {
    return history.filter((h) => {
      const matchKeyword =
        !searchKeyword ||
        (h.metric_name || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (h.rule_name || '').toLowerCase().includes(searchKeyword.toLowerCase());
      return matchKeyword;
    });
  }, [history, searchKeyword]);

  const handleToggleEnabled = async (rule: AlertRule) => {
    const newStatus = rule.enabled ? 'inactive' : 'active';
    try {
      await alertApi.updateRule(rule.id, { status: newStatus });
      setRules((prev) =>
        prev.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r))
      );
      toast.success(`规则「${rule.rule_name}」已${rule.enabled ? '禁用' : '启用'}`);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '更新状态失败');
    }
  };

  const handleAdd = () => {
    setEditingRule(null);
    setFormData(initialFormData);
    setModalOpen(true);
  };

  const handleEdit = (rule: AlertRule) => {
    setEditingRule(rule);
    setFormData({
      rule_name: rule.rule_name,
      metric_name: rule.metric_name,
      condition_type: rule.condition_type,
      operator: rule.operator,
      threshold: String(rule.threshold),
      level: rule.level,
      notify_method: [...rule.notify_method],
      notify_users: rule.notify_users,
    });
    setModalOpen(true);
  };

  const handlePreviewValue = async () => {
    if (!formData.metric_name) {
      toast.error('请先选择关联指标');
      return;
    }
    setPreviewLoading(true);
    setPreviewValue(null);
    try {
      const response = await aiApi.nl2Sql({
        question: `${formData.metric_name}的最新值是多少`,
      });
      if (response.result && response.result.length > 0) {
        const firstRow = response.result[0];
        const val = Number(firstRow['指标值'] || firstRow['metric_value'] || firstRow['value'] || Object.values(firstRow)[0]);
        if (!isNaN(val)) {
          setPreviewValue(val);
        } else {
          toast('无法解析查询结果', { icon: '⚠️' });
        }
      } else {
        toast('未查询到数据，请确认指标名称正确', { icon: '⚠️' });
      }
    } catch {
      toast('查询预览失败，SuperSonic可能未启用', { icon: '⚠️' });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.rule_name || !formData.metric_name || !formData.threshold) {
      toast.error('请填写必填项');
      return;
    }

    const apiData = {
      ruleName: formData.rule_name,
      metricName: formData.metric_name,
      conditionType: formData.condition_type,
      operator: formData.operator,
      threshold: Number(formData.threshold),
      level: formData.level,
      notifyMethod: formData.notify_method.join(','),
      notifyUsers: formData.notify_users,
      status: 'active',
    };

    try {
      if (editingRule) {
        await alertApi.updateRule(editingRule.id, apiData);
        toast.success('规则更新成功');
      } else {
        await alertApi.createRule(apiData);
        toast.success('规则创建成功');
      }
      setModalOpen(false);
      const res = await alertApi.listRules();
      setRules(res.records.map(mapRuleFromDTO));
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || (editingRule ? '更新规则失败' : '创建规则失败'));
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmId !== null) {
      try {
        await alertApi.deleteRule(deleteConfirmId);
        setRules((prev) => prev.filter((r) => r.id !== deleteConfirmId));
        toast.success('规则删除成功');
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '删除规则失败');
      }
      setDeleteConfirmId(null);
    }
  };

  const updateAlertStatus = async (id: number, status: AlertHistory['status'], handler?: string) => {
    try {
      await alertApi.handleAlert(id, { status, handler });
      setHistory((prev) =>
        prev.map((h) => {
          if (h.id !== id) return h;
          return { ...h, status, handler: handler || h.handler };
        })
      );
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '更新告警状态失败');
    }
  };

  const handleConfirmAlert = (alert: AlertHistory) => {
    updateAlertStatus(alert.id, 'confirmed', alert.handler === '-' ? '当前用户' : alert.handler);
    toast.success('告警已确认');
  };

  const handleIgnoreAlert = (alert: AlertHistory) => {
    updateAlertStatus(alert.id, 'ignored');
    toast.success('告警已忽略');
  };

  const handleStartFixing = (alert: AlertHistory) => {
    updateAlertStatus(alert.id, 'fixing');
    toast.success('告警已进入修复中');
  };

  const handleCloseAlert = (alert: AlertHistory) => {
    updateAlertStatus(alert.id, 'closed');
    toast.success('告警已关闭');
  };

  const handleOpenRecheck = (alert: AlertHistory) => {
    setRecheckAlertId(alert.id);
    setRecheckResult('');
    setRecheckNote('');
    setRecheckModalOpen(true);
  };

  const handleRecheckSubmit = async () => {
    if (!recheckResult) {
      toast.error('请选择复检结果');
      return;
    }
    if (recheckAlertId === null) return;

    if (recheckResult === 'pass') {
      await updateAlertStatus(recheckAlertId, 'closed');
      toast.success('复检通过，告警已关闭');
    } else {
      await updateAlertStatus(recheckAlertId, 'fixing');
      toast.error('复检未通过，告警回到修复中');
    }

    setRecheckModalOpen(false);
    setRecheckAlertId(null);
    setRecheckResult('');
    setRecheckNote('');
  };

  const toggleNotifyMethod = (method: 'email' | 'dingtalk' | 'wecom') => {
    setFormData((prev) => ({
      ...prev,
      notify_method: prev.notify_method.includes(method)
        ? prev.notify_method.filter((m) => m !== method)
        : [...prev.notify_method, method],
    }));
  };

  const ruleColumns = [
    {
      key: 'rule_name',
      title: '规则名称',
      width: 160,
      render: (value: string) => <span className="font-medium text-gray-900">{value}</span>,
    },
    {
      key: 'metric_name',
      title: '关联指标',
      width: 120,
      render: (value: string) => <Badge status="info" size="sm">{value}</Badge>,
    },
    {
      key: 'condition',
      title: '条件',
      width: 160,
      render: (_: unknown, row: AlertRule) => {
        const suffix = row.condition_type === 'mom' ? '%' : row.condition_type === 'yoy' ? '%' : '';
        return (
          <span className="text-sm text-gray-700">
            {getConditionLabel(row.condition_type)} {row.operator} {row.threshold}{suffix}
          </span>
        );
      },
    },
    {
      key: 'level',
      title: '告警级别',
      width: 90,
      render: (value: string) => getLevelBadge(value),
    },
    {
      key: 'notify_method',
      title: '通知方式',
      width: 160,
      render: (value: string[]) => getNotifyMethodIcons(value),
    },
    {
      key: 'enabled',
      title: '状态',
      width: 100,
      render: (value: boolean, row: AlertRule) => (
        <button
          onClick={() => handleToggleEnabled(row)}
          className="flex items-center gap-2 group"
        >
          {value ? (
            <ToggleRight size={24} className="text-green-500 group-hover:text-green-600" />
          ) : (
            <ToggleLeft size={24} className="text-gray-400 group-hover:text-gray-500" />
          )}
          <span className={`text-sm ${value ? 'text-green-600' : 'text-gray-400'}`}>
            {value ? '启用' : '禁用'}
          </span>
        </button>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 120,
      render: (_: unknown, row: AlertRule) => (
        <div className="flex items-center gap-2">
          <Button variant="text" size="sm" onClick={() => handleEdit(row)}>
            <Edit2 size={16} />
          </Button>
          <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(row.id)}>
            <Trash2 size={16} className="text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  const historyColumns = [
    {
      key: 'alert_time',
      title: '告警时间',
      width: 170,
      render: (value: string) => <span className="text-sm text-gray-600">{value}</span>,
    },
    {
      key: 'metric_name',
      title: '指标名称',
      width: 120,
      render: (value: string) => <Badge status="info" size="sm">{value}</Badge>,
    },
    {
      key: 'rule_name',
      title: '规则名称',
      width: 150,
      render: (value: string) => <span className="font-medium text-gray-900">{value}</span>,
    },
    {
      key: 'level',
      title: '告警级别',
      width: 90,
      render: (value: string) => getLevelBadge(value),
    },
    {
      key: 'value_threshold',
      title: '当前值/阈值',
      width: 140,
      render: (_: unknown, row: AlertHistory) => (
        <span className="text-sm">
          <span className="text-red-600 font-medium">{row.current_value}</span>
          <span className="text-gray-400 mx-1">/</span>
          <span className="text-gray-600">{row.threshold}</span>
        </span>
      ),
    },
    {
      key: 'status',
      title: '处理状态',
      width: 100,
      render: (value: string) => getStatusBadge(value),
    },
    {
      key: 'handler',
      title: '处理人',
      width: 100,
      render: (value: string) => (
        <span className="text-sm text-gray-600">{value === '-' ? <span className="text-gray-400">-</span> : value}</span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 200,
      render: (_: unknown, row: AlertHistory) => {
        if (row.status === 'closed' || row.status === 'ignored' || row.status === 'resolved') {
          return <span className="text-sm text-gray-400">-</span>;
        }
        return (
          <div className="flex items-center gap-1.5">
            {row.status === 'unhandled' && (
              <>
                <Button variant="text" size="sm" onClick={() => handleConfirmAlert(row)}>
                  <CheckCircle size={15} className="text-amber-500" />
                  <span className="text-xs">确认</span>
                </Button>
                <Button variant="text" size="sm" onClick={() => handleIgnoreAlert(row)}>
                  <XCircle size={15} className="text-gray-400" />
                  <span className="text-xs">忽略</span>
                </Button>
              </>
            )}
            {row.status === 'confirmed' && (
              <>
                <Button variant="text" size="sm" onClick={() => handleStartFixing(row)}>
                  <Wrench size={15} className="text-blue-500" />
                  <span className="text-xs">修复中</span>
                </Button>
                <Button variant="text" size="sm" onClick={() => handleCloseAlert(row)}>
                  <XCircle size={15} className="text-gray-400" />
                  <span className="text-xs">关闭</span>
                </Button>
              </>
            )}
            {row.status === 'fixing' && (
              <>
                <Button variant="text" size="sm" onClick={() => handleOpenRecheck(row)}>
                  <RefreshCw size={15} className="text-green-500" />
                  <span className="text-xs">复检</span>
                </Button>
                <Button variant="text" size="sm" onClick={() => handleCloseAlert(row)}>
                  <XCircle size={15} className="text-gray-400" />
                  <span className="text-xs">关闭</span>
                </Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">指标告警</h1>
          <p className="text-sm text-gray-500 mt-1">管理指标告警规则与告警历史</p>
        </div>
        <Button onClick={handleAdd}>
          <Plus size={18} className="mr-1" />
          新增规则
        </Button>
      </div>

      <div className="grid grid-cols-5 gap-4">
        <StatCard
          title="告警规则总数"
          value={stats.totalRules}
          icon={<Bell size={20} />}
        />
        <Card className="bg-gradient-to-br from-red-50 to-red-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-red-200 flex items-center justify-center">
              <AlertTriangle size={24} className="text-red-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-900">{stats.activeAlerts}</div>
              <div className="text-sm text-red-700">活跃告警数</div>
            </div>
          </div>
        </Card>
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-amber-200 flex items-center justify-center">
              <Zap size={24} className="text-amber-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-900">{stats.todayTriggers}</div>
              <div className="text-sm text-amber-700">今日触发次数</div>
            </div>
          </div>
        </Card>
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-blue-200 flex items-center justify-center">
              <Clock size={24} className="text-blue-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-900">{stats.avgResponseMin}<span className="text-base font-normal ml-1">分钟</span></div>
              <div className="text-sm text-blue-700">平均响应时间</div>
            </div>
          </div>
        </Card>
        <Card className="bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-green-200 flex items-center justify-center">
              <ShieldCheck size={24} className="text-green-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-900">{stats.closedAlerts}</div>
              <div className="text-sm text-green-700">已关闭告警</div>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-6 border-b border-gray-200 -mb-4 pb-0">
            <button
              onClick={() => setActiveTab('rules')}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'rules'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              告警规则
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'history'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              告警历史
            </button>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-64">
              <Input
                placeholder="搜索规则或指标名称"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                prefix={<Search size={16} />}
              />
            </div>
            {activeTab === 'rules' && (
              <>
                <div className="w-32">
                  <Select
                    options={[{ value: '', label: '全部级别' }, ...levelOptions]}
                    value={filterLevel}
                    onChange={(val) => setFilterLevel(val as string)}
                  />
                </div>
                <div className="w-32">
                  <Select
                    options={[
                      { value: '', label: '全部状态' },
                      { value: 'enabled', label: '启用' },
                      { value: 'disabled', label: '禁用' },
                    ]}
                    value={filterStatus}
                    onChange={(val) => setFilterStatus(val as string)}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="pt-4">
          {activeTab === 'rules' ? (
            <Table columns={ruleColumns} data={filteredRules} />
          ) : (
            <Table columns={historyColumns} data={filteredHistory} />
          )}
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRule ? '编辑告警规则' : '新增告警规则'}
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>{editingRule ? '保存' : '创建'}</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                规则名称 <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="请输入规则名称"
                value={formData.rule_name}
                onChange={(e) => setFormData({ ...formData, rule_name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                关联指标 <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Select
                    options={metricOptions}
                    value={formData.metric_name}
                    onChange={(val) => { setFormData({ ...formData, metric_name: val as string }); setPreviewValue(null); }}
                    placeholder="请选择关联指标"
                  />
                </div>
                <Button
                  variant="secondary"
                  onClick={handlePreviewValue}
                  disabled={previewLoading || !formData.metric_name}
                  className="flex-shrink-0"
                >
                  {previewLoading ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />}
                  <span className="ml-1">预览</span>
                </Button>
              </div>
              {previewValue !== null && (
                <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-lg text-sm">
                  <span className="text-gray-600">当前值：</span>
                  <span className="font-semibold text-blue-700">{previewValue}</span>
                  {formData.threshold && (
                    <>
                      <span className="mx-2 text-gray-400">|</span>
                      <span className="text-gray-600">阈值：</span>
                      <span className="font-semibold text-red-600">{formData.threshold}</span>
                      <span className="ml-2">
                        {(() => {
                          const val = previewValue;
                          const th = Number(formData.threshold);
                          const op = formData.operator;
                          if (op === '>' && val > th) return <span className="text-red-500">⚠ 超过阈值</span>;
                          if (op === '<' && val < th) return <span className="text-red-500">⚠ 低于阈值</span>;
                          if (op === '>=' && val >= th) return <span className="text-red-500">⚠ 超过阈值</span>;
                          if (op === '<=' && val <= th) return <span className="text-red-500">⚠ 低于阈值</span>;
                          if (op === '==' && val === th) return <span className="text-amber-500">等于阈值</span>;
                          return <span className="text-emerald-500">✓ 正常</span>;
                        })()}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                条件类型 <span className="text-red-500">*</span>
              </label>
              <Select
                options={conditionTypeOptions}
                value={formData.condition_type}
                onChange={(val) => setFormData({ ...formData, condition_type: val as 'absolute' | 'mom' | 'yoy' })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                运算符 <span className="text-red-500">*</span>
              </label>
              <Select
                options={operatorOptions}
                value={formData.operator}
                onChange={(val) => setFormData({ ...formData, operator: val as '>' | '<' | '>=' | '<=' | '==' })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                阈值 <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                placeholder="请输入阈值"
                value={formData.threshold}
                onChange={(e) => setFormData({ ...formData, threshold: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                告警级别 <span className="text-red-500">*</span>
              </label>
              <Select
                options={levelOptions}
                value={formData.level}
                onChange={(val) => setFormData({ ...formData, level: val as 'critical' | 'warning' | 'info' })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                通知人
              </label>
              <Input
                placeholder="请输入通知人，多人用逗号分隔"
                value={formData.notify_users}
                onChange={(e) => setFormData({ ...formData, notify_users: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              通知方式
            </label>
            <div className="flex items-center gap-4">
              {notifyMethodOptions.map((opt) => {
                const isActive = formData.notify_method.includes(opt.value as 'email' | 'dingtalk' | 'wecom');
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleNotifyMethod(opt.value as 'email' | 'dingtalk' | 'wecom')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                      isActive
                        ? 'border-primary bg-primary-light text-primary'
                        : 'border-gray-300 text-gray-600 hover:border-gray-400'
                    }`}
                  >
                    {opt.value === 'email' && <Mail size={16} />}
                    {opt.value === 'dingtalk' && <MessageSquare size={16} />}
                    {opt.value === 'wecom' && <Smartphone size={16} />}
                    <span className="text-sm">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="删除确认"
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>
              取消
            </Button>
            <Button onClick={handleDelete}>确认删除</Button>
          </div>
        }
      >
        <p className="text-gray-600">确定要删除该告警规则吗？此操作不可撤销。</p>
      </Modal>

      <Modal
        open={recheckModalOpen}
        onClose={() => setRecheckModalOpen(false)}
        title="告警复检"
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setRecheckModalOpen(false)}>
              取消
            </Button>
            <Button onClick={handleRecheckSubmit}>提交复检</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              复检结果 <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setRecheckResult('pass')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg border transition-colors ${
                  recheckResult === 'pass'
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-300 text-gray-600 hover:border-gray-400'
                }`}
              >
                <CheckCircle size={18} />
                <span className="text-sm font-medium">通过</span>
              </button>
              <button
                type="button"
                onClick={() => setRecheckResult('fail')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg border transition-colors ${
                  recheckResult === 'fail'
                    ? 'border-red-500 bg-red-50 text-red-700'
                    : 'border-gray-300 text-gray-600 hover:border-gray-400'
                }`}
              >
                <XCircle size={18} />
                <span className="text-sm font-medium">未通过</span>
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              复检说明
            </label>
            <textarea
              value={recheckNote}
              onChange={(e) => setRecheckNote(e.target.value)}
              placeholder="请输入复检说明"
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 placeholder-gray-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
