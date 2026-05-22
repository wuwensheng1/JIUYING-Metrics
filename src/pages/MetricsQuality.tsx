import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  Plus,
  Search,
  TrendingUp,
  BarChart3,
  Clock,
  Edit2,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Badge } from '../components/common/Badge';
import toast from 'react-hot-toast';
import { qualityApi, QualityRuleDTO, QualityDetectionDTO } from '../services/qualityApi';
import { metricApi } from '../services/metricApi';

type RuleType = '完整性' | '唯一性' | '范围' | '时效性' | '一致性' | '自定义';
type RuleStatus = 'active' | 'inactive';
type DetectionResult = '通过' | '异常' | '警告';
type Frequency = '每小时' | '每天' | '每周' | '每月';

interface QualityRule {
  id: number;
  name: string;
  metric: string;
  ruleType: RuleType;
  frequency: Frequency;
  status: RuleStatus;
}

interface DetectionRecord {
  id: number;
  metricName: string;
  rule: string;
  result: DetectionResult;
  detail: string;
  detectTime: string;
}

interface TrendData {
  date: string;
  passRate: number;
}

const ruleTypeOptions: { value: RuleType; label: RuleType }[] = [
  { value: '完整性', label: '完整性' },
  { value: '唯一性', label: '唯一性' },
  { value: '范围', label: '范围' },
  { value: '时效性', label: '时效性' },
  { value: '一致性', label: '一致性' },
  { value: '自定义', label: '自定义' },
];

const frequencyOptions: { value: Frequency; label: Frequency }[] = [
  { value: '每小时', label: '每小时' },
  { value: '每天', label: '每天' },
  { value: '每周', label: '每周' },
  { value: '每月', label: '每月' },
];

const initialMetricOptions: { value: string; label: string }[] = [];

const mapRuleFromDTO = (dto: QualityRuleDTO): QualityRule => ({
  id: dto.id,
  name: dto.ruleName,
  metric: dto.metricName,
  ruleType: dto.ruleType as RuleType,
  frequency: dto.frequency as Frequency,
  status: dto.status as RuleStatus,
});

const mapDetectionFromDTO = (dto: QualityDetectionDTO): DetectionRecord => ({
  id: dto.id,
  metricName: dto.metricName,
  rule: dto.ruleName,
  result: dto.result as DetectionResult,
  detail: dto.detail,
  detectTime: dto.detectTime,
});

const getRuleTypeBadge = (type: RuleType) => {
  const colorMap: Record<RuleType, 'info' | 'success' | 'warning' | 'error' | 'default'> = {
    '完整性': 'info',
    '唯一性': 'success',
    '范围': 'warning',
    '时效性': 'error',
    '一致性': 'info',
    '自定义': 'default',
  };
  return <Badge status={colorMap[type]}>{type}</Badge>;
};

const getResultBadge = (result: DetectionResult) => {
  const colorMap: Record<DetectionResult, 'success' | 'error' | 'warning'> = {
    '通过': 'success',
    '异常': 'error',
    '警告': 'warning',
  };
  return <Badge status={colorMap[result]}>{result}</Badge>;
};

const getFrequencyIcon = (freq: Frequency) => {
  if (freq === '每小时') return <Clock size={14} className="text-orange-500" />;
  return null;
};

export const MetricsQuality: React.FC = () => {
  const [rules, setRules] = useState<QualityRule[]>([]);
  const [detections, setDetections] = useState<DetectionRecord[]>([]);
  const [trendData, setTrendData] = useState<TrendData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterRuleType, setFilterRuleType] = useState('');
  const [filterResult, setFilterResult] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [metricOptions, setMetricOptions] = useState<{value: string; label: string}[]>(initialMetricOptions);
  const [editingRule, setEditingRule] = useState<QualityRule | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    metric: '',
    ruleType: '' as RuleType | '',
    expression: '',
    frequency: '' as Frequency | '',
    threshold: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [rulesRes, detectionsRes, trendRes] = await Promise.all([
          qualityApi.listRules({ page: 1, size: 100 }),
          qualityApi.listDetections({ page: 1, size: 100 }),
          qualityApi.getTrend(),
        ]);
        setRules(rulesRes.records.map(mapRuleFromDTO));
        setDetections(detectionsRes.records.map(mapDetectionFromDTO));
        setTrendData(trendRes as TrendData[]);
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
      setMetricOptions((res.records || []).map((m: { metricCode: string; metricName: string }) => ({ value: m.metricCode, label: m.metricName })));
    }).catch(() => { toast.error('获取指标列表失败'); });
  }, []);

  const totalRules = rules.length;
  const passRate = detections.length > 0
    ? Math.round((detections.filter((d) => d.result === '通过').length / detections.length) * 100)
    : 0;
  const abnormalCount = detections.filter((d) => d.result === '异常').length;
  const pendingFixCount = detections.filter((d) => d.result === '异常' || d.result === '警告').length;

  const filteredRules = rules.filter((r) => {
    const matchKeyword =
      !searchKeyword ||
      (r.name || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (r.metric || '').toLowerCase().includes(searchKeyword.toLowerCase());
    const matchType = !filterRuleType || r.ruleType === filterRuleType;
    return matchKeyword && matchType;
  });

  const filteredDetections = detections.filter((d) => {
    const matchResult = !filterResult || d.result === filterResult;
    return matchResult;
  });

  const handleAddRule = () => {
    setEditingRule(null);
    setFormData({
      name: '',
      metric: '',
      ruleType: '',
      expression: '',
      frequency: '',
      threshold: '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.metric || !formData.ruleType || !formData.frequency) {
      toast.error('请填写必填项');
      return;
    }
    try {
      if (editingRule) {
        await qualityApi.updateRule(editingRule.id, {
          ruleName: formData.name,
          metricName: formData.metric,
          ruleType: formData.ruleType,
          frequency: formData.frequency,
          expression: formData.expression,
          threshold: formData.threshold,
        });
        toast.success('规则更新成功');
      } else {
        await qualityApi.createRule({
          ruleName: formData.name,
          metricName: formData.metric,
          ruleType: formData.ruleType,
          frequency: formData.frequency,
          expression: formData.expression,
          threshold: formData.threshold,
          status: 'active',
        });
        toast.success('规则创建成功');
      }
      setModalOpen(false);
      setEditingRule(null);
      const res = await qualityApi.listRules({ page: 1, size: 100 });
      setRules(res.records.map(mapRuleFromDTO));
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || (editingRule ? '更新规则失败' : '创建规则失败'));
    }
  };

  const toggleRuleStatus = async (id: number, currentStatus: RuleStatus) => {
    const newStatus: RuleStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      await qualityApi.updateRule(id, { status: newStatus });
      setRules(rules.map((r) => (r.id === id ? { ...r, status: newStatus } : r)));
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '更新状态失败');
    }
  };

  const maxPassRate = trendData.length > 0 ? Math.max(...trendData.map((t) => t.passRate)) : 100;

  const statCards = [
    {
      label: '质量规则总数',
      value: totalRules,
      icon: <ShieldCheck size={24} className="text-emerald-600" />,
      bgColor: 'bg-emerald-50',
      iconBg: 'bg-emerald-100',
    },
    {
      label: '检测通过率',
      value: `${passRate}%`,
      icon: <CheckCircle2 size={24} className="text-blue-600" />,
      bgColor: 'bg-blue-50',
      iconBg: 'bg-blue-100',
    },
    {
      label: '异常指标数',
      value: abnormalCount,
      icon: <AlertTriangle size={24} className="text-red-600" />,
      bgColor: 'bg-red-50',
      iconBg: 'bg-red-100',
    },
    {
      label: '待修复数',
      value: pendingFixCount,
      icon: <Wrench size={24} className="text-amber-600" />,
      bgColor: 'bg-amber-50',
      iconBg: 'bg-amber-100',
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
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">指标质量监控</h1>
        <p className="text-sm text-gray-500 mt-1">监控指标数据质量，配置质量规则与检测策略</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((card) => (
          <div key={card.label} className={`${card.bgColor} rounded-lg p-4 flex items-center gap-4`}>
            <div className={`${card.iconBg} p-3 rounded-lg`}>{card.icon}</div>
            <div>
              <div className="text-sm text-gray-500">{card.label}</div>
              <div className="text-2xl font-bold text-gray-900">{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white rounded-lg shadow">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <ShieldCheck className="text-emerald-600" size={20} />
                质量规则列表
              </h2>
              <Button onClick={handleAddRule}>
                <Plus size={18} className="mr-1" />
                新增规则
              </Button>
            </div>
          </div>

          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="搜索规则名称、关联指标..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <Select
                value={filterRuleType}
                onChange={(val) => setFilterRuleType(val as string)}
                options={[
                  { value: '', label: '全部类型' },
                  ...ruleTypeOptions,
                ]}
              />
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            <table className="w-full">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">规则名称</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">关联指标</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">规则类型</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">检测频率</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredRules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{rule.name}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {metricOptions.find((m) => m.value === rule.metric)?.label || rule.metric}
                    </td>
                    <td className="px-4 py-3">{getRuleTypeBadge(rule.ruleType)}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-sm text-gray-600">
                        {getFrequencyIcon(rule.frequency)}
                        {rule.frequency}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleRuleStatus(rule.id, rule.status)}
                        className="cursor-pointer"
                      >
                        <Badge status={rule.status === 'active' ? 'success' : 'warning'}>
                          {rule.status === 'active' ? '启用' : '停用'}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button variant="text" size="sm" onClick={() => { setEditingRule(rule); setFormData({ name: rule.name, metric: rule.metric, ruleType: rule.ruleType, expression: '', frequency: rule.frequency, threshold: '' }); setModalOpen(true); }}>
                          <Edit2 size={14} />
                          编辑
                        </Button>
                        <Button variant="text" size="sm" onClick={() => { qualityApi.deleteRule(rule.id).then(() => { toast.success('删除成功'); qualityApi.listRules({ page: 1, size: 100 }).then(res => setRules(res.records.map(mapRuleFromDTO))); }).catch(() => toast.error('删除失败')); }}>
                          <Trash2 size={14} />
                          删除
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <BarChart3 className="text-emerald-600" size={20} />
              质量趋势（近7天）
            </h2>
          </div>
          <div className="p-4">
            <div className="flex items-end justify-between gap-2" style={{ height: 200 }}>
              {trendData.map((item) => {
                const heightPercent = (item.passRate / maxPassRate) * 100;
                const color =
                  item.passRate >= 95
                    ? 'bg-emerald-500'
                    : item.passRate >= 90
                    ? 'bg-blue-500'
                    : item.passRate >= 85
                    ? 'bg-amber-500'
                    : 'bg-red-500';
                return (
                  <div key={item.date} className="flex flex-col items-center flex-1">
                    <span className="text-xs font-medium text-gray-700 mb-1">{item.passRate}%</span>
                    <div className="w-full flex items-end" style={{ height: 160 }}>
                      <div
                        className={`w-full rounded-t-md transition-all duration-300 ${color}`}
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 mt-2">{item.date}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-sm bg-emerald-500" /> ≥95%
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-sm bg-blue-500" /> 90-95%
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-sm bg-amber-500" /> 85-90%
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-sm bg-red-500" /> &lt;85%
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <TrendingUp className="text-emerald-600" size={20} />
              检测结果列表
            </h2>
            <Select
              value={filterResult}
              onChange={(val) => setFilterResult(val as string)}
              options={[
                { value: '', label: '全部结果' },
                { value: '通过', label: '通过' },
                { value: '异常', label: '异常' },
                { value: '警告', label: '警告' },
              ]}
            />
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto">
          <table className="w-full">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">指标名称</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">规则</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">检测结果</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">异常详情</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">检测时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredDetections.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{record.metricName}</td>
                  <td className="px-4 py-3 text-gray-600">{record.rule}</td>
                  <td className="px-4 py-3">{getResultBadge(record.result)}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{record.detail}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{record.detectTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => { setModalOpen(false); setEditingRule(null); }} title={editingRule ? '编辑质量规则' : '新增质量规则'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              规则名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="请输入规则名称"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              关联指标 <span className="text-red-500">*</span>
            </label>
            <Select
              value={formData.metric}
              onChange={(val) => setFormData({ ...formData, metric: val as string })}
              options={metricOptions}
              placeholder="请选择关联指标"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              规则类型 <span className="text-red-500">*</span>
            </label>
            <Select
              value={formData.ruleType}
              onChange={(val) => setFormData({ ...formData, ruleType: val as RuleType })}
              options={ruleTypeOptions}
              placeholder="请选择规则类型"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">规则表达式</label>
            <textarea
              value={formData.expression}
              onChange={(e) => setFormData({ ...formData, expression: e.target.value })}
              placeholder="如：value > 0 AND value < 100"
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                检测频率 <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.frequency}
                onChange={(val) => setFormData({ ...formData, frequency: val as Frequency })}
                options={frequencyOptions}
                placeholder="请选择频率"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">告警阈值</label>
              <Input
                type="number"
                value={formData.threshold}
                onChange={(e) => setFormData({ ...formData, threshold: e.target.value })}
                placeholder="如：95"
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => { setModalOpen(false); setEditingRule(null); }}>
            取消
          </Button>
          <Button onClick={handleSubmit}>{editingRule ? '保存' : '创建'}</Button>
        </div>
      </Modal>
    </div>
  );
};
