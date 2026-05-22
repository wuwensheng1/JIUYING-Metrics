import React, { useState, useEffect } from 'react';
import {
  Shield,
  Lock,
  Plus,
  Edit2,
  Trash2,
  Filter,
  EyeOff,
  Eye,
  ToggleLeft,
  ToggleRight,
  LayoutGrid,
  Columns3,
  Hash,
  UserCheck,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Badge } from '../components/common/Badge';
import { permissionApi, DataPermissionDTO } from '../services/permissionApi';
import { roleApi } from '../services/systemApi';
import { metricApi } from '../services/metricApi';
import toast from 'react-hot-toast';

type TabType = 'row' | 'column';

interface RowPolicy {
  id: number;
  name: string;
  role: string;
  metric: string;
  filterField: string;
  filterOperator: string;
  filterValue: string;
  status: 'active' | 'inactive';
  createTime: string;
}

interface ColumnPolicy {
  id: number;
  name: string;
  role: string;
  metric: string;
  field: string;
  maskRule: 'cover' | 'hash' | 'replace';
  replaceValue: string;
  preview: string;
  status: 'active' | 'inactive';
  createTime: string;
}

const initialRoleOptions: { value: string; label: string }[] = [];

const initialMetricOptions: { value: string; label: string }[] = [];

const filterFieldOptions = [
  { value: '组织', label: '组织' },
  { value: '区域', label: '区域' },
  { value: '客户等级', label: '客户等级' },
  { value: '时间', label: '时间' },
  { value: '渠道类型', label: '渠道类型' },
  { value: '部门', label: '部门' },
];

const operatorOptions = [
  { value: '=', label: '= 等于' },
  { value: '!=', label: '!= 不等于' },
  { value: '>', label: '> 大于' },
  { value: '<', label: '< 小于' },
  { value: '>=', label: '>= 大于等于' },
  { value: '<=', label: '<= 小于等于' },
  { value: 'IN', label: 'IN 包含' },
  { value: 'LIKE', label: 'LIKE 模糊匹配' },
];

const columnFieldOptions = [
  { value: '手机号', label: '手机号' },
  { value: '身份证号', label: '身份证号' },
  { value: '邮箱', label: '邮箱' },
  { value: '薪资', label: '薪资' },
  { value: '家庭住址', label: '家庭住址' },
  { value: '银行卡号', label: '银行卡号' },
];

const maskRuleOptions = [
  { value: 'cover', label: '遮盖' },
  { value: 'hash', label: '哈希' },
  { value: 'replace', label: '替换为固定值' },
];

const generatePreview = (
  field: string,
  rule: 'cover' | 'hash' | 'replace',
  replaceValue: string
): string => {
  if (rule === 'replace') return replaceValue || '***';
  if (rule === 'hash') return 'a3f2b8c9d1e4...';
  const coverMap: Record<string, string> = {
    手机号: '138****1234',
    身份证号: '310***********1234',
    邮箱: 'z***@example.com',
    薪资: '****',
    家庭住址: '上海市***小区',
    银行卡号: '6222****1234',
  };
  return coverMap[field] || '***';
};

export const DataPermission: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('row');
  const [rowPolicies, setRowPolicies] = useState<RowPolicy[]>([]);
  const [columnPolicies, setColumnPolicies] = useState<ColumnPolicy[]>([]);
  const [loading, setLoading] = useState(false);
  const [rowModalOpen, setRowModalOpen] = useState(false);
  const [columnModalOpen, setColumnModalOpen] = useState(false);
  const [editingRowPolicy, setEditingRowPolicy] = useState<RowPolicy | null>(null);
  const [editingColumnPolicy, setEditingColumnPolicy] = useState<ColumnPolicy | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<{ id: number; type: TabType } | null>(null);
  const [roleOptions, setRoleOptions] = useState(initialRoleOptions);
  const [metricOptions, setMetricOptions] = useState(initialMetricOptions);

  const mapDtoToRowPolicy = (dto: DataPermissionDTO): RowPolicy => ({
    id: dto.id,
    name: dto.name,
    role: dto.roleName,
    metric: dto.metricName,
    filterField: dto.filterField,
    filterOperator: dto.filterOperator,
    filterValue: dto.filterValue,
    status: dto.status as 'active' | 'inactive',
    createTime: dto.createdAt?.split('T')[0] || '',
  });

  const mapDtoToColumnPolicy = (dto: DataPermissionDTO): ColumnPolicy => ({
    id: dto.id,
    name: dto.name,
    role: dto.roleName,
    metric: dto.metricName,
    field: dto.fieldName,
    maskRule: dto.maskRule as 'cover' | 'hash' | 'replace',
    replaceValue: dto.replaceValue,
    preview: generatePreview(dto.fieldName, dto.maskRule as 'cover' | 'hash' | 'replace', dto.replaceValue),
    status: dto.status as 'active' | 'inactive',
    createTime: dto.createdAt?.split('T')[0] || '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await permissionApi.list();
      const rows = data.filter(d => d.policyType === 'row').map(mapDtoToRowPolicy);
      const cols = data.filter(d => d.policyType === 'column').map(mapDtoToColumnPolicy);
      setRowPolicies(rows);
      setColumnPolicies(cols);
    } catch (error: unknown) {
      toast.error('获取数据权限列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    roleApi.listAll().then(res => {
      setRoleOptions((res || []).map((r) => ({ value: r.roleName as string, label: r.roleName as string })));
    }).catch(() => { toast.error('获取角色列表失败'); });
    metricApi.list({ page: 1, size: 100 }).then(res => {
      setMetricOptions((res.records || []).map((m) => ({ value: m.metricName as string, label: m.metricName as string })));
    }).catch(() => { toast.error('获取指标列表失败'); });
  }, []);

  const [rowFormData, setRowFormData] = useState({
    name: '',
    role: '',
    metric: '',
    filterField: '',
    filterOperator: '=',
    filterValue: '',
    status: 'active' as 'active' | 'inactive',
  });

  const [columnFormData, setColumnFormData] = useState({
    name: '',
    role: '',
    metric: '',
    field: '',
    maskRule: 'cover' as 'cover' | 'hash' | 'replace',
    replaceValue: '',
    status: 'active' as 'active' | 'inactive',
  });

  const totalPolicies = rowPolicies.length + columnPolicies.length;
  const activeRowPolicies = rowPolicies.filter((p) => p.status === 'active').length;
  const activeColumnPolicies = columnPolicies.filter((p) => p.status === 'active').length;
  const affectedRoles = new Set([
    ...rowPolicies.filter((p) => p.status === 'active').map((p) => p.role),
    ...columnPolicies.filter((p) => p.status === 'active').map((p) => p.role),
  ]).size;

  const handleAddRowPolicy = () => {
    setEditingRowPolicy(null);
    setRowFormData({
      name: '',
      role: '',
      metric: '',
      filterField: '',
      filterOperator: '=',
      filterValue: '',
      status: 'active',
    });
    setRowModalOpen(true);
  };

  const handleEditRowPolicy = (policy: RowPolicy) => {
    setEditingRowPolicy(policy);
    setRowFormData({
      name: policy.name,
      role: policy.role,
      metric: policy.metric,
      filterField: policy.filterField,
      filterOperator: policy.filterOperator,
      filterValue: policy.filterValue,
      status: policy.status,
    });
    setRowModalOpen(true);
  };

  const handleRowSubmit = async () => {
    if (!rowFormData.name || !rowFormData.role || !rowFormData.metric || !rowFormData.filterField || !rowFormData.filterValue) {
      toast.error('请填写必填项');
      return;
    }
    try {
      if (editingRowPolicy) {
        await permissionApi.update(editingRowPolicy.id, {
          policyType: 'row',
          name: rowFormData.name,
          roleName: rowFormData.role,
          metricName: rowFormData.metric,
          filterField: rowFormData.filterField,
          filterOperator: rowFormData.filterOperator,
          filterValue: rowFormData.filterValue,
          status: rowFormData.status,
        });
      } else {
        await permissionApi.create({
          policyType: 'row',
          name: rowFormData.name,
          roleName: rowFormData.role,
          metricName: rowFormData.metric,
          filterField: rowFormData.filterField,
          filterOperator: rowFormData.filterOperator,
          filterValue: rowFormData.filterValue,
          status: rowFormData.status,
        });
      }
      toast.success(editingRowPolicy ? '更新成功' : '创建成功');
      setRowModalOpen(false);
      fetchData();
    } catch (error: unknown) {
      toast.error(editingRowPolicy ? '更新失败' : '创建失败');
    }
  };

  const handleAddColumnPolicy = () => {
    setEditingColumnPolicy(null);
    setColumnFormData({
      name: '',
      role: '',
      metric: '',
      field: '',
      maskRule: 'cover',
      replaceValue: '',
      status: 'active',
    });
    setColumnModalOpen(true);
  };

  const handleEditColumnPolicy = (policy: ColumnPolicy) => {
    setEditingColumnPolicy(policy);
    setColumnFormData({
      name: policy.name,
      role: policy.role,
      metric: policy.metric,
      field: policy.field,
      maskRule: policy.maskRule,
      replaceValue: policy.replaceValue,
      status: policy.status,
    });
    setColumnModalOpen(true);
  };

  const handleColumnSubmit = async () => {
    if (!columnFormData.name || !columnFormData.role || !columnFormData.metric || !columnFormData.field) {
      toast.error('请填写必填项');
      return;
    }
    if (columnFormData.maskRule === 'replace' && !columnFormData.replaceValue) {
      toast.error('请输入替换值');
      return;
    }
    try {
      if (editingColumnPolicy) {
        await permissionApi.update(editingColumnPolicy.id, {
          policyType: 'column',
          name: columnFormData.name,
          roleName: columnFormData.role,
          metricName: columnFormData.metric,
          fieldName: columnFormData.field,
          maskRule: columnFormData.maskRule,
          replaceValue: columnFormData.replaceValue,
          status: columnFormData.status,
        });
      } else {
        await permissionApi.create({
          policyType: 'column',
          name: columnFormData.name,
          roleName: columnFormData.role,
          metricName: columnFormData.metric,
          fieldName: columnFormData.field,
          maskRule: columnFormData.maskRule,
          replaceValue: columnFormData.replaceValue,
          status: columnFormData.status,
        });
      }
      toast.success(editingColumnPolicy ? '更新成功' : '创建成功');
      setColumnModalOpen(false);
      fetchData();
    } catch (error: unknown) {
      toast.error(editingColumnPolicy ? '更新失败' : '创建失败');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    try {
      await permissionApi.delete(deleteConfirmId.id);
      toast.success('删除成功');
      setDeleteConfirmId(null);
      fetchData();
    } catch (error: unknown) {
      toast.error('删除失败');
    }
  };

  const togglePolicyStatus = async (id: number, type: TabType) => {
    const policies = type === 'row' ? rowPolicies : columnPolicies;
    const policy = policies.find((p) => p.id === id);
    if (!policy) return;
    const newStatus = policy.status === 'active' ? 'inactive' : 'active';
    try {
      await permissionApi.update(id, { status: newStatus });
      toast.success('状态更新成功');
      fetchData();
    } catch (error: unknown) {
      toast.error('状态更新失败');
    }
  };

  const maskRuleLabel: Record<string, string> = {
    cover: '遮盖',
    hash: '哈希',
    replace: '替换为固定值',
  };

  const currentPreview =
    columnFormData.field && columnFormData.maskRule
      ? generatePreview(columnFormData.field, columnFormData.maskRule, columnFormData.replaceValue)
      : '';

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">数据权限配置</h1>
        <p className="text-sm text-gray-500 mt-1">管理行级数据过滤和列级字段脱敏策略</p>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">策略总数</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{totalPolicies}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Shield size={20} className="text-blue-500" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-emerald-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">行级策略数</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{activeRowPolicies}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
              <LayoutGrid size={20} className="text-emerald-500" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">列级策略数</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{activeColumnPolicies}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
              <Columns3 size={20} className="text-purple-500" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-amber-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">受影响角色数</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{affectedRoles}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
              <UserCheck size={20} className="text-amber-500" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <div className="flex items-center px-4 pt-4 gap-1">
            <button
              onClick={() => setActiveTab('row')}
              className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'row'
                  ? 'bg-white text-emerald-700 border border-gray-200 border-b-white -mb-px'
                  : 'text-gray-500 hover:text-gray-700 bg-gray-50'
              }`}
            >
              <Filter size={16} className="inline mr-1.5 -mt-0.5" />
              行级权限
            </button>
            <button
              onClick={() => setActiveTab('column')}
              className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'column'
                  ? 'bg-white text-emerald-700 border border-gray-200 border-b-white -mb-px'
                  : 'text-gray-500 hover:text-gray-700 bg-gray-50'
              }`}
            >
              <EyeOff size={16} className="inline mr-1.5 -mt-0.5" />
              列级权限
            </button>
            <div className="flex-1" />
            <Button onClick={activeTab === 'row' ? handleAddRowPolicy : handleAddColumnPolicy}>
              <Plus size={16} className="mr-1" />
              新增策略
            </Button>
          </div>
        </div>

        {activeTab === 'row' && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">策略名称</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">关联角色</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">关联指标</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">过滤条件</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {rowPolicies.map((policy) => (
                  <tr key={policy.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{policy.name}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{policy.createTime}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status="info">{policy.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status="success">{policy.metric}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <code className="text-sm bg-gray-100 px-2 py-1 rounded font-mono text-gray-700">
                        {policy.filterField} {policy.filterOperator} {policy.filterValue}
                      </code>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={policy.status === 'active' ? 'success' : 'warning'}>
                        {policy.status === 'active' ? '生效' : '未生效'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="text"
                          size="sm"
                          onClick={() => togglePolicyStatus(policy.id, 'row')}
                        >
                          {policy.status === 'active' ? (
                            <ToggleRight size={18} className="text-emerald-500" />
                          ) : (
                            <ToggleLeft size={18} className="text-gray-400" />
                          )}
                        </Button>
                        <Button variant="text" size="sm" onClick={() => handleEditRowPolicy(policy)}>
                          <Edit2 size={16} />
                        </Button>
                        <Button
                          variant="text"
                          size="sm"
                          onClick={() => setDeleteConfirmId({ id: policy.id, type: 'row' })}
                        >
                          <Trash2 size={16} className="text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {rowPolicies.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                      暂无行级权限策略
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'column' && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">策略名称</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">关联角色</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">关联指标</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">脱敏字段</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">脱敏规则</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {columnPolicies.map((policy) => (
                  <tr key={policy.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{policy.name}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{policy.createTime}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status="info">{policy.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status="success">{policy.metric}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-700">{policy.field}</span>
                        <span className="text-gray-400">→</span>
                        <code className="text-sm bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-mono">
                          {policy.preview}
                        </code>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={policy.maskRule === 'cover' ? 'info' : policy.maskRule === 'hash' ? 'warning' : 'default'}>
                        {maskRuleLabel[policy.maskRule] || policy.maskRule}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={policy.status === 'active' ? 'success' : 'warning'}>
                        {policy.status === 'active' ? '生效' : '未生效'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="text"
                          size="sm"
                          onClick={() => togglePolicyStatus(policy.id, 'column')}
                        >
                          {policy.status === 'active' ? (
                            <ToggleRight size={18} className="text-emerald-500" />
                          ) : (
                            <ToggleLeft size={18} className="text-gray-400" />
                          )}
                        </Button>
                        <Button variant="text" size="sm" onClick={() => handleEditColumnPolicy(policy)}>
                          <Edit2 size={16} />
                        </Button>
                        <Button
                          variant="text"
                          size="sm"
                          onClick={() => setDeleteConfirmId({ id: policy.id, type: 'column' })}
                        >
                          <Trash2 size={16} className="text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {columnPolicies.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                      暂无列级权限策略
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={rowModalOpen}
        onClose={() => setRowModalOpen(false)}
        title={editingRowPolicy ? '编辑行级权限策略' : '新增行级权限策略'}
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              策略名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={rowFormData.name}
              onChange={(e) => setRowFormData({ ...rowFormData, name: e.target.value })}
              placeholder="如：华东基地销售数据隔离"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                关联角色 <span className="text-red-500">*</span>
              </label>
              <Select
                value={rowFormData.role}
                onChange={(val) => setRowFormData({ ...rowFormData, role: val as string })}
                options={roleOptions}
                placeholder="选择角色"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                关联指标 <span className="text-red-500">*</span>
              </label>
              <Select
                value={rowFormData.metric}
                onChange={(val) => setRowFormData({ ...rowFormData, metric: val as string })}
                options={metricOptions}
                placeholder="选择指标"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              过滤条件 <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <Select
                  value={rowFormData.filterField}
                  onChange={(val) => setRowFormData({ ...rowFormData, filterField: val as string })}
                  options={filterFieldOptions}
                  placeholder="字段"
                />
              </div>
              <div className="w-32">
                <Select
                  value={rowFormData.filterOperator}
                  onChange={(val) => setRowFormData({ ...rowFormData, filterOperator: val as string })}
                  options={operatorOptions}
                />
              </div>
              <div className="flex-1">
                <Input
                  value={rowFormData.filterValue}
                  onChange={(e) => setRowFormData({ ...rowFormData, filterValue: e.target.value })}
                  placeholder="值"
                />
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              示例：销售部角色只能看到"组织 = 华东基地"的销售额指标数据
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
            <Select
              value={rowFormData.status}
              onChange={(val) => setRowFormData({ ...rowFormData, status: val as 'active' | 'inactive' })}
              options={[
                { value: 'active', label: '启用' },
                { value: 'inactive', label: '禁用' },
              ]}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setRowModalOpen(false)}>取消</Button>
          <Button onClick={handleRowSubmit}>{editingRowPolicy ? '保存' : '创建'}</Button>
        </div>
      </Modal>

      <Modal
        open={columnModalOpen}
        onClose={() => setColumnModalOpen(false)}
        title={editingColumnPolicy ? '编辑列级权限策略' : '新增列级权限策略'}
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              策略名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={columnFormData.name}
              onChange={(e) => setColumnFormData({ ...columnFormData, name: e.target.value })}
              placeholder="如：手机号脱敏策略"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                关联角色 <span className="text-red-500">*</span>
              </label>
              <Select
                value={columnFormData.role}
                onChange={(val) => setColumnFormData({ ...columnFormData, role: val as string })}
                options={roleOptions}
                placeholder="选择角色"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                关联指标 <span className="text-red-500">*</span>
              </label>
              <Select
                value={columnFormData.metric}
                onChange={(val) => setColumnFormData({ ...columnFormData, metric: val as string })}
                options={metricOptions}
                placeholder="选择指标"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                脱敏字段 <span className="text-red-500">*</span>
              </label>
              <Select
                value={columnFormData.field}
                onChange={(val) => setColumnFormData({ ...columnFormData, field: val as string })}
                options={columnFieldOptions}
                placeholder="选择字段"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                脱敏规则 <span className="text-red-500">*</span>
              </label>
              <Select
                value={columnFormData.maskRule}
                onChange={(val) => setColumnFormData({ ...columnFormData, maskRule: val as 'cover' | 'hash' | 'replace' })}
                options={maskRuleOptions}
              />
            </div>
          </div>
          {columnFormData.maskRule === 'replace' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                替换值 <span className="text-red-500">*</span>
              </label>
              <Input
                value={columnFormData.replaceValue}
                onChange={(e) => setColumnFormData({ ...columnFormData, replaceValue: e.target.value })}
                placeholder="输入固定替换值，如：***"
              />
            </div>
          )}
          {currentPreview && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Eye size={16} className="text-gray-500" />
                <span className="text-sm font-medium text-gray-700">脱敏预览</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-sm text-gray-500">原始值：</div>
                <div className="text-sm font-mono bg-white px-3 py-1.5 rounded border border-gray-200">
                  {columnFormData.field === '手机号'
                    ? '13812341234'
                    : columnFormData.field === '身份证号'
                    ? '310101199001011234'
                    : columnFormData.field === '邮箱'
                    ? 'zhang@example.com'
                    : columnFormData.field === '薪资'
                    ? '25000'
                    : columnFormData.field === '家庭住址'
                    ? '上海市浦东新区XX小区'
                    : columnFormData.field === '银行卡号'
                    ? '6222021234561234'
                    : '示例数据'}
                </div>
                <span className="text-gray-400">→</span>
                <div className="text-sm font-mono bg-purple-50 text-purple-700 px-3 py-1.5 rounded border border-purple-200">
                  {currentPreview}
                </div>
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
            <Select
              value={columnFormData.status}
              onChange={(val) => setColumnFormData({ ...columnFormData, status: val as 'active' | 'inactive' })}
              options={[
                { value: 'active', label: '启用' },
                { value: 'inactive', label: '禁用' },
              ]}
            />
          </div>
          <p className="text-xs text-gray-400">
            示例：普通分析师角色查看用户指标时，手机号字段自动脱敏为 138****1234
          </p>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setColumnModalOpen(false)}>取消</Button>
          <Button onClick={handleColumnSubmit}>{editingColumnPolicy ? '保存' : '创建'}</Button>
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="确认删除"
      >
        <p className="text-gray-600">确定要删除该策略吗？此操作无法撤销。</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>取消</Button>
          <Button variant="danger" onClick={handleDelete}>删除</Button>
        </div>
      </Modal>
    </div>
  );
};
