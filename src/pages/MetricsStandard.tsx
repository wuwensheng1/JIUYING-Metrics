import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  Search,
  XCircle,
  AlertTriangle,
  Shield,
  Calculator,
  FileText,
  Award,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Badge } from '../components/common/Badge';
import toast from 'react-hot-toast';
import { standardApi, StandardDTO } from '../services/standardApi';
import { qualityApi } from '../services/qualityApi';

type TabKey = 'naming' | 'calculation' | 'caliber' | 'quality';

interface NamingRule {
  id: string;
  name: string;
  pattern: string;
  prefix: string;
  example: string;
  description: string;
  status: 'active' | 'inactive';
}

interface CalculationRule {
  id: string;
  name: string;
  formula: string;
  caliberDesc: string;
  unit: string;
  description: string;
  status: 'active' | 'inactive';
}

interface CaliberRule {
  id: string;
  name: string;
  caliberType: 'time' | 'org' | 'stat';
  caliberDef: string;
  timeType?: string;
  orgScope?: string;
  description: string;
  status: 'active' | 'inactive';
}

interface QualityRule {
  id: string;
  name: string;
  ruleType: 'reliability' | 'detection' | 'scoring';
  ruleContent: string;
  threshold: string;
  scoreWeight: string;
  description: string;
  status: 'active' | 'inactive';
}

const mapToNamingRule = (dto: StandardDTO): NamingRule => ({
  id: String(dto.id),
  name: dto.name,
  pattern: dto.pattern || '',
  prefix: '',
  example: dto.example || '',
  description: dto.description || '',
  status: dto.status as 'active' | 'inactive',
});

const mapToCalculationRule = (dto: StandardDTO): CalculationRule => ({
  id: String(dto.id),
  name: dto.name,
  formula: dto.formula || '',
  caliberDesc: dto.caliberDesc || '',
  unit: dto.unit || '',
  description: dto.description || '',
  status: dto.status as 'active' | 'inactive',
});

const mapToCaliberRule = (dto: StandardDTO): CaliberRule => ({
  id: String(dto.id),
  name: dto.name,
  caliberType: (dto.pattern as 'time' | 'org' | 'stat') || 'time',
  caliberDef: dto.caliberDesc || '',
  timeType: dto.example || '',
  orgScope: dto.unit || '',
  description: dto.description || '',
  status: dto.status as 'active' | 'inactive',
});

const mapToQualityRule = (dto: StandardDTO): QualityRule => ({
  id: String(dto.id),
  name: dto.name,
  ruleType: (dto.pattern as 'reliability' | 'detection' | 'scoring') || 'reliability',
  ruleContent: dto.formula || dto.description || '',
  threshold: dto.caliberDesc || '',
  scoreWeight: dto.unit || '',
  description: dto.description || '',
  status: dto.status as 'active' | 'inactive',
});

const tabConfig: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: 'naming', label: '命名规范', icon: <BookOpen size={16} /> },
  { key: 'calculation', label: '计算规范', icon: <Calculator size={16} /> },
  { key: 'caliber', label: '口径规范', icon: <FileText size={16} /> },
  { key: 'quality', label: '质量规范', icon: <Award size={16} /> },
];

const initialNamingForm = { name: '', pattern: '', prefix: '', example: '', description: '', status: 'active' as 'active' | 'inactive' };
const initialCalculationForm = { name: '', formula: '', caliberDesc: '', unit: '', description: '', status: 'active' as 'active' | 'inactive' };
const initialCaliberForm = { name: '', caliberType: 'time' as 'time' | 'org' | 'stat', caliberDef: '', timeType: '', orgScope: '', description: '', status: 'active' as 'active' | 'inactive' };
const initialQualityForm = { name: '', ruleType: 'reliability' as 'reliability' | 'detection' | 'scoring', ruleContent: '', threshold: '', scoreWeight: '', description: '', status: 'active' as 'active' | 'inactive' };

export const MetricsStandard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('naming');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [loading, setLoading] = useState(true);

  const [namingRules, setNamingRules] = useState<NamingRule[]>([]);
  const [calculationRules, setCalculationRules] = useState<CalculationRule[]>([]);
  const [caliberRules, setCaliberRules] = useState<CaliberRule[]>([]);
  const [qualityRules, setQualityRules] = useState<QualityRule[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [namingForm, setNamingForm] = useState(initialNamingForm);
  const [calculationForm, setCalculationForm] = useState(initialCalculationForm);
  const [caliberForm, setCaliberForm] = useState(initialCaliberForm);
  const [qualityForm, setQualityForm] = useState(initialQualityForm);
  const [complianceData, setComplianceData] = useState<{category: string; total: number; passed: number; rate: number}[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const data = await standardApi.list();
        setNamingRules(data.filter(d => d.standardType === 'naming').map(mapToNamingRule));
        setCalculationRules(data.filter(d => d.standardType === 'calculation').map(mapToCalculationRule));
        setCaliberRules(data.filter(d => d.standardType === 'caliber').map(mapToCaliberRule));
        setQualityRules(data.filter(d => d.standardType === 'quality').map(mapToQualityRule));
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '获取数据失败');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    qualityApi.checkCompliance({}).then(res => {
      const results = Array.isArray(res) ? res : [];
      if (results.length > 0) {
        const categoryMap = new Map<string, { total: number; passed: number }>();
        for (const item of results) {
          const r = item as Record<string, unknown>;
          const issues = (r.issues as Array<Record<string, string>>) || [];
          for (const issue of issues) {
            const type = issue.type || 'other';
            const severity = issue.severity || 'warning';
            if (!categoryMap.has(type)) {
              categoryMap.set(type, { total: 0, passed: 0 });
            }
            const cat = categoryMap.get(type)!;
            cat.total++;
            if (severity !== 'error') {
              cat.passed++;
            }
          }
          const totalChecks = (r.totalChecks as number) || 0;
          const passedChecks = (r.passedChecks as number) || 0;
          if (!categoryMap.has('overall')) {
            categoryMap.set('overall', { total: 0, passed: 0 });
          }
          const overall = categoryMap.get('overall')!;
          overall.total += totalChecks;
          overall.passed += passedChecks;
        }
        const data = Array.from(categoryMap.entries()).map(([category, val]) => ({
          category: category === 'naming' ? '命名规范' : category === 'calculation' ? '计算规范' : category === 'caliber' ? '口径规范' : category === 'quality' ? '质量规范' : category === 'overall' ? '综合' : category,
          total: val.total,
          passed: val.passed,
          rate: val.total > 0 ? Math.round(val.passed / val.total * 100) : 0,
        }));
        setComplianceData(data);
      } else {
        setComplianceData([
          { category: '命名规范', total: 0, passed: 0, rate: 0 },
          { category: '计算规范', total: 0, passed: 0, rate: 0 },
          { category: '口径规范', total: 0, passed: 0, rate: 0 },
          { category: '质量规范', total: 0, passed: 0, rate: 0 },
        ]);
      }
    }).catch(() => {
      setComplianceData([
        { category: '命名规范', total: 0, passed: 0, rate: 0 },
        { category: '计算规范', total: 0, passed: 0, rate: 0 },
        { category: '口径规范', total: 0, passed: 0, rate: 0 },
        { category: '质量规范', total: 0, passed: 0, rate: 0 },
      ]);
    });
  }, []);

  const filteredNaming = useMemo(() => namingRules.filter(r => !searchKeyword || r.name.includes(searchKeyword) || r.pattern.includes(searchKeyword) || r.description.includes(searchKeyword)), [namingRules, searchKeyword]);
  const filteredCalculation = useMemo(() => calculationRules.filter(r => !searchKeyword || r.name.includes(searchKeyword) || r.formula.includes(searchKeyword) || r.description.includes(searchKeyword)), [calculationRules, searchKeyword]);
  const filteredCaliber = useMemo(() => caliberRules.filter(r => !searchKeyword || r.name.includes(searchKeyword) || r.caliberDef.includes(searchKeyword) || r.description.includes(searchKeyword)), [caliberRules, searchKeyword]);
  const filteredQuality = useMemo(() => qualityRules.filter(r => !searchKeyword || r.name.includes(searchKeyword) || r.ruleContent.includes(searchKeyword) || r.description.includes(searchKeyword)), [qualityRules, searchKeyword]);

  const handleAdd = () => {
    setEditingId(null);
    setNamingForm(initialNamingForm);
    setCalculationForm(initialCalculationForm);
    setCaliberForm(initialCaliberForm);
    setQualityForm(initialQualityForm);
    setModalOpen(true);
  };

  const handleEdit = (id: string) => {
    setEditingId(id);
    if (activeTab === 'naming') {
      const rule = namingRules.find(r => r.id === id);
      if (rule) setNamingForm({ name: rule.name, pattern: rule.pattern, prefix: rule.prefix, example: rule.example, description: rule.description, status: rule.status });
    } else if (activeTab === 'calculation') {
      const rule = calculationRules.find(r => r.id === id);
      if (rule) setCalculationForm({ name: rule.name, formula: rule.formula, caliberDesc: rule.caliberDesc, unit: rule.unit, description: rule.description, status: rule.status });
    } else if (activeTab === 'caliber') {
      const rule = caliberRules.find(r => r.id === id);
      if (rule) setCaliberForm({ name: rule.name, caliberType: rule.caliberType, caliberDef: rule.caliberDef, timeType: rule.timeType || '', orgScope: rule.orgScope || '', description: rule.description, status: rule.status });
    } else {
      const rule = qualityRules.find(r => r.id === id);
      if (rule) setQualityForm({ name: rule.name, ruleType: rule.ruleType, ruleContent: rule.ruleContent, threshold: rule.threshold, scoreWeight: rule.scoreWeight, description: rule.description, status: rule.status });
    }
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (activeTab === 'naming') {
        if (!namingForm.name || !namingForm.pattern) return;
        const apiData = { standardType: 'naming', name: namingForm.name, pattern: namingForm.pattern, example: namingForm.example, description: namingForm.description, status: namingForm.status };
        if (editingId) {
          await standardApi.update(Number(editingId), apiData);
        } else {
          await standardApi.create(apiData);
        }
      } else if (activeTab === 'calculation') {
        if (!calculationForm.name || !calculationForm.formula) return;
        const apiData = { standardType: 'calculation', name: calculationForm.name, formula: calculationForm.formula, caliberDesc: calculationForm.caliberDesc, unit: calculationForm.unit, description: calculationForm.description, status: calculationForm.status };
        if (editingId) {
          await standardApi.update(Number(editingId), apiData);
        } else {
          await standardApi.create(apiData);
        }
      } else if (activeTab === 'caliber') {
        if (!caliberForm.name || !caliberForm.caliberDef) return;
        const apiData = { standardType: 'caliber', name: caliberForm.name, pattern: caliberForm.caliberType, caliberDesc: caliberForm.caliberDef, example: caliberForm.timeType, unit: caliberForm.orgScope, description: caliberForm.description, status: caliberForm.status };
        if (editingId) {
          await standardApi.update(Number(editingId), apiData);
        } else {
          await standardApi.create(apiData);
        }
      } else {
        if (!qualityForm.name || !qualityForm.ruleContent) return;
        const apiData = { standardType: 'quality', name: qualityForm.name, pattern: qualityForm.ruleType, formula: qualityForm.ruleContent, caliberDesc: qualityForm.threshold, unit: qualityForm.scoreWeight, description: qualityForm.description, status: qualityForm.status };
        if (editingId) {
          await standardApi.update(Number(editingId), apiData);
        } else {
          await standardApi.create(apiData);
        }
      }
      toast.success(editingId ? '更新成功' : '创建成功');
      setModalOpen(false);
      setEditingId(null);
      const data = await standardApi.list();
      setNamingRules(data.filter(d => d.standardType === 'naming').map(mapToNamingRule));
      setCalculationRules(data.filter(d => d.standardType === 'calculation').map(mapToCalculationRule));
      setCaliberRules(data.filter(d => d.standardType === 'caliber').map(mapToCaliberRule));
      setQualityRules(data.filter(d => d.standardType === 'quality').map(mapToQualityRule));
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '操作失败');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    try {
      await standardApi.delete(Number(deleteConfirmId));
      toast.success('删除成功');
      if (activeTab === 'naming') setNamingRules(prev => prev.filter(r => r.id !== deleteConfirmId));
      else if (activeTab === 'calculation') setCalculationRules(prev => prev.filter(r => r.id !== deleteConfirmId));
      else if (activeTab === 'caliber') setCaliberRules(prev => prev.filter(r => r.id !== deleteConfirmId));
      else setQualityRules(prev => prev.filter(r => r.id !== deleteConfirmId));
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '删除失败');
    }
    setDeleteConfirmId(null);
  };

  const getModalTitle = () => {
    const action = editingId ? '编辑' : '新增';
    const tabLabel = tabConfig.find(t => t.key === activeTab)?.label || '';
    return `${action}${tabLabel}规则`;
  };

  const getRateColor = (rate: number) => {
    if (rate >= 90) return 'text-green-600';
    if (rate >= 80) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getRateBg = (rate: number) => {
    if (rate >= 90) return 'bg-green-500';
    if (rate >= 80) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getRateBadge = (rate: number): 'success' | 'warning' | 'error' => {
    if (rate >= 90) return 'success';
    if (rate >= 80) return 'warning';
    return 'error';
  };

  const renderModalContent = () => {
    if (activeTab === 'naming') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="规则名称" placeholder="请输入规则名称" value={namingForm.name} onChange={e => setNamingForm({ ...namingForm, name: e.target.value })} />
            <Input label="编码模式" placeholder="如：业务域_指标名_时间周期" value={namingForm.pattern} onChange={e => setNamingForm({ ...namingForm, pattern: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="前缀标准" placeholder="如：ATM_" value={namingForm.prefix} onChange={e => setNamingForm({ ...namingForm, prefix: e.target.value })} />
            <Input label="命名示例" placeholder="如：ATM_SALES_AMT_D" value={namingForm.example} onChange={e => setNamingForm({ ...namingForm, example: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">规则描述</label>
            <textarea className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" rows={3} placeholder="请输入规则描述" value={namingForm.description} onChange={e => setNamingForm({ ...namingForm, description: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
            <Select options={[{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]} value={namingForm.status} onChange={val => setNamingForm({ ...namingForm, status: val as 'active' | 'inactive' })} />
          </div>
        </div>
      );
    }

    if (activeTab === 'calculation') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="规则名称" placeholder="请输入规则名称" value={calculationForm.name} onChange={e => setCalculationForm({ ...calculationForm, name: e.target.value })} />
            <Input label="计算公式" placeholder="如：SUM(金额字段)" value={calculationForm.formula} onChange={e => setCalculationForm({ ...calculationForm, formula: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="计算口径说明" placeholder="请输入计算口径说明" value={calculationForm.caliberDesc} onChange={e => setCalculationForm({ ...calculationForm, caliberDesc: e.target.value })} />
            <Input label="单位标准" placeholder="如：元/个/%" value={calculationForm.unit} onChange={e => setCalculationForm({ ...calculationForm, unit: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">规则描述</label>
            <textarea className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" rows={3} placeholder="请输入规则描述" value={calculationForm.description} onChange={e => setCalculationForm({ ...calculationForm, description: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
            <Select options={[{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]} value={calculationForm.status} onChange={val => setCalculationForm({ ...calculationForm, status: val as 'active' | 'inactive' })} />
          </div>
        </div>
      );
    }

    if (activeTab === 'caliber') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="规则名称" placeholder="请输入规则名称" value={caliberForm.name} onChange={e => setCaliberForm({ ...caliberForm, name: e.target.value })} />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">口径类型</label>
              <Select options={[{ value: 'time', label: '时间口径' }, { value: 'org', label: '组织口径' }, { value: 'stat', label: '统计口径' }]} value={caliberForm.caliberType} onChange={val => setCaliberForm({ ...caliberForm, caliberType: val as 'time' | 'org' | 'stat' })} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">口径定义</label>
            <textarea className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" rows={3} placeholder="请输入口径定义" value={caliberForm.caliberDef} onChange={e => setCaliberForm({ ...caliberForm, caliberDef: e.target.value })} />
          </div>
          {caliberForm.caliberType === 'time' && (
            <Input label="时间口径类型" placeholder="如：自然日/工作日/班次" value={caliberForm.timeType} onChange={e => setCaliberForm({ ...caliberForm, timeType: e.target.value })} />
          )}
          {caliberForm.caliberType === 'org' && (
            <Input label="组织口径范围" placeholder="如：公司级/基地级/部门级" value={caliberForm.orgScope} onChange={e => setCaliberForm({ ...caliberForm, orgScope: e.target.value })} />
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">规则描述</label>
            <textarea className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" rows={2} placeholder="请输入规则描述" value={caliberForm.description} onChange={e => setCaliberForm({ ...caliberForm, description: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
            <Select options={[{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]} value={caliberForm.status} onChange={val => setCaliberForm({ ...caliberForm, status: val as 'active' | 'inactive' })} />
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input label="规则名称" placeholder="请输入规则名称" value={qualityForm.name} onChange={e => setQualityForm({ ...qualityForm, name: e.target.value })} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">规则类型</label>
            <Select options={[{ value: 'reliability', label: '可信度标准' }, { value: 'detection', label: '检测规则' }, { value: 'scoring', label: '评分标准' }]} value={qualityForm.ruleType} onChange={val => setQualityForm({ ...qualityForm, ruleType: val as 'reliability' | 'detection' | 'scoring' })} />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">规则内容</label>
          <textarea className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" rows={3} placeholder="请输入规则内容" value={qualityForm.ruleContent} onChange={e => setQualityForm({ ...qualityForm, ruleContent: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="阈值标准" placeholder="如：≥99%" value={qualityForm.threshold} onChange={e => setQualityForm({ ...qualityForm, threshold: e.target.value })} />
          <Input label="评分权重" placeholder="如：40%" value={qualityForm.scoreWeight} onChange={e => setQualityForm({ ...qualityForm, scoreWeight: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">规则描述</label>
          <textarea className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" rows={2} placeholder="请输入规则描述" value={qualityForm.description} onChange={e => setQualityForm({ ...qualityForm, description: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
          <Select options={[{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]} value={qualityForm.status} onChange={val => setQualityForm({ ...qualityForm, status: val as 'active' | 'inactive' })} />
        </div>
      </div>
    );
  };

  const renderNamingTable = () => (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-40">规则名称</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-44">编码模式</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-28">前缀标准</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-40">命名示例</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">规则描述</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-20">状态</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-24">操作</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {filteredNaming.map(rule => (
            <tr key={rule.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 text-sm font-medium text-gray-900">{rule.name}</td>
              <td className="px-4 py-3"><code className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">{rule.pattern}</code></td>
              <td className="px-4 py-3"><code className="text-xs bg-emerald-50 text-emerald-700 px-2 py-1 rounded">{rule.prefix || '-'}</code></td>
              <td className="px-4 py-3"><code className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">{rule.example}</code></td>
              <td className="px-4 py-3 text-sm text-gray-600">{rule.description}</td>
              <td className="px-4 py-3">
                <Badge status={rule.status === 'active' ? 'success' : 'default'} size="sm">
                  {rule.status === 'active' ? '启用' : '停用'}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1">
                  <Button variant="text" size="sm" onClick={() => handleEdit(rule.id)}><Edit2 size={15} /></Button>
                  <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(rule.id)}><Trash2 size={15} className="text-red-500" /></Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {filteredNaming.length === 0 && (
        <div className="text-center py-12 text-gray-400"><Search size={40} className="mx-auto mb-2" /><p>暂无匹配的命名规范</p></div>
      )}
    </div>
  );

  const renderCalculationTable = () => (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-36">规则名称</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-44">计算公式</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-44">计算口径说明</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-20">单位</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">规则描述</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-20">状态</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-24">操作</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {filteredCalculation.map(rule => (
            <tr key={rule.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 text-sm font-medium text-gray-900">{rule.name}</td>
              <td className="px-4 py-3"><code className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded">{rule.formula}</code></td>
              <td className="px-4 py-3 text-sm text-gray-600">{rule.caliberDesc}</td>
              <td className="px-4 py-3"><Badge status="info" size="sm">{rule.unit}</Badge></td>
              <td className="px-4 py-3 text-sm text-gray-600">{rule.description}</td>
              <td className="px-4 py-3">
                <Badge status={rule.status === 'active' ? 'success' : 'default'} size="sm">
                  {rule.status === 'active' ? '启用' : '停用'}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1">
                  <Button variant="text" size="sm" onClick={() => handleEdit(rule.id)}><Edit2 size={15} /></Button>
                  <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(rule.id)}><Trash2 size={15} className="text-red-500" /></Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {filteredCalculation.length === 0 && (
        <div className="text-center py-12 text-gray-400"><Search size={40} className="mx-auto mb-2" /><p>暂无匹配的计算规范</p></div>
      )}
    </div>
  );

  const renderCaliberTable = () => (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-36">规则名称</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-24">口径类型</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">口径定义</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-28">口径细分</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">规则描述</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-20">状态</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-24">操作</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {filteredCaliber.map(rule => (
            <tr key={rule.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 text-sm font-medium text-gray-900">{rule.name}</td>
              <td className="px-4 py-3">
                <Badge status={rule.caliberType === 'time' ? 'info' : rule.caliberType === 'org' ? 'warning' : 'default'} size="sm">
                  {rule.caliberType === 'time' ? '时间口径' : rule.caliberType === 'org' ? '组织口径' : '统计口径'}
                </Badge>
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">{rule.caliberDef}</td>
              <td className="px-4 py-3 text-sm text-gray-700">{rule.timeType || rule.orgScope || '-'}</td>
              <td className="px-4 py-3 text-sm text-gray-600">{rule.description}</td>
              <td className="px-4 py-3">
                <Badge status={rule.status === 'active' ? 'success' : 'default'} size="sm">
                  {rule.status === 'active' ? '启用' : '停用'}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1">
                  <Button variant="text" size="sm" onClick={() => handleEdit(rule.id)}><Edit2 size={15} /></Button>
                  <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(rule.id)}><Trash2 size={15} className="text-red-500" /></Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {filteredCaliber.length === 0 && (
        <div className="text-center py-12 text-gray-400"><Search size={40} className="mx-auto mb-2" /><p>暂无匹配的口径规范</p></div>
      )}
    </div>
  );

  const renderQualityTable = () => (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-36">规则名称</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-24">规则类型</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">规则内容</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-28">阈值标准</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-20">权重</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-20">状态</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-24">操作</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {filteredQuality.map(rule => (
            <tr key={rule.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 text-sm font-medium text-gray-900">{rule.name}</td>
              <td className="px-4 py-3">
                <Badge status={rule.ruleType === 'reliability' ? 'success' : rule.ruleType === 'detection' ? 'warning' : 'info'} size="sm">
                  {rule.ruleType === 'reliability' ? '可信度' : rule.ruleType === 'detection' ? '检测' : '评分'}
                </Badge>
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">{rule.ruleContent}</td>
              <td className="px-4 py-3"><code className="text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded">{rule.threshold}</code></td>
              <td className="px-4 py-3 text-sm text-gray-700">{rule.scoreWeight}</td>
              <td className="px-4 py-3">
                <Badge status={rule.status === 'active' ? 'success' : 'default'} size="sm">
                  {rule.status === 'active' ? '启用' : '停用'}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1">
                  <Button variant="text" size="sm" onClick={() => handleEdit(rule.id)}><Edit2 size={15} /></Button>
                  <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(rule.id)}><Trash2 size={15} className="text-red-500" /></Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {filteredQuality.length === 0 && (
        <div className="text-center py-12 text-gray-400"><Search size={40} className="mx-auto mb-2" /><p>暂无匹配的质量规范</p></div>
      )}
    </div>
  );

  const overallRate = complianceData.length > 0 ? complianceData.reduce((sum, d) => sum + d.rate, 0) / complianceData.length : 100;

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">指标标准管理</h1>
        <p className="text-sm text-gray-500 mt-1">管理指标命名、计算、口径和质量规范，确保指标体系标准化</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-2 mb-4">
              <Shield size={18} className="text-emerald-600" />
              <h3 className="text-sm font-semibold text-gray-700">合规检测总览</h3>
            </div>
            <div className="text-center mb-4">
              <div className={`text-4xl font-bold ${getRateColor(overallRate)}`}>{overallRate.toFixed(1)}%</div>
              <p className="text-xs text-gray-500 mt-1">综合合规率</p>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
              <div className={`${getRateBg(overallRate)} h-2 rounded-full transition-all`} style={{ width: `${overallRate}%` }} />
            </div>
            <div className="space-y-3">
              {complianceData.map(item => (
                <div key={item.category}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-600">{item.category}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">{item.passed}/{item.total}</span>
                      <Badge status={getRateBadge(item.rate)} size="sm">{item.rate}%</Badge>
                    </div>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div className={`${getRateBg(item.rate)} h-1.5 rounded-full transition-all`} style={{ width: `${item.rate}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp size={16} className="text-blue-600" />
              <h3 className="text-sm font-semibold text-gray-700">规范统计</h3>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">命名规范</span>
                <span className="text-sm font-medium text-gray-900">{namingRules.length} 条</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">计算规范</span>
                <span className="text-sm font-medium text-gray-900">{calculationRules.length} 条</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">口径规范</span>
                <span className="text-sm font-medium text-gray-900">{caliberRules.length} 条</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">质量规范</span>
                <span className="text-sm font-medium text-gray-900">{qualityRules.length} 条</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg shadow">
            <div className="border-b border-gray-200 px-6 pt-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-1">
                  {tabConfig.map(tab => (
                    <button
                      key={tab.key}
                      onClick={() => { setActiveTab(tab.key); setSearchKeyword(''); }}
                      className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                        activeTab === tab.key
                          ? 'text-emerald-700 border-b-2 border-emerald-500 bg-emerald-50'
                          : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {tab.icon}
                      {tab.label}
                    </button>
                  ))}
                </div>
                <Button size="sm" onClick={handleAdd}>
                  <Plus size={16} className="mr-1" />
                  新增规则
                </Button>
              </div>
            </div>

            <div className="px-6 py-4">
              <div className="mb-4">
                <div className="relative w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    placeholder="搜索规则名称、描述..."
                    value={searchKeyword}
                    onChange={e => setSearchKeyword(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>
              </div>

              {activeTab === 'naming' && renderNamingTable()}
              {activeTab === 'calculation' && renderCalculationTable()}
              {activeTab === 'caliber' && renderCaliberTable()}
              {activeTab === 'quality' && renderQualityTable()}
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingId(null); }}
        title={getModalTitle()}
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => { setModalOpen(false); setEditingId(null); }}>取消</Button>
            <Button onClick={handleSubmit}>{editingId ? '保存' : '创建'}</Button>
          </div>
        }
      >
        {renderModalContent()}
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="删除确认"
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>取消</Button>
            <Button variant="danger" onClick={handleDelete}>确认删除</Button>
          </div>
        }
      >
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-gray-700 font-medium">确定要删除该规范规则吗？</p>
            <p className="text-sm text-gray-500 mt-1">此操作不可撤销，删除后相关指标的合规检测将受影响。</p>
          </div>
        </div>
      </Modal>
    </div>
  );
};
