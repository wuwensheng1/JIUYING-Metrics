import React, { useState, useEffect } from 'react';
import { Shield, Lock, Unlock, Plus, Edit2, Trash2, Search, Users, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { roleApi } from '../services/systemApi';
import { permissionApi } from '../services/permissionApi';
import { usePermissionStore } from '../stores/permissionStore';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Badge } from '../components/common/Badge';
import toast from 'react-hot-toast';

interface Permission {
  id: number;
  code: string;
  name: string;
  module: string;
  description: string;
  status: 'active' | 'inactive';
  createTime: string;
}

interface RolePermission {
  id: number;
  roleId: number;
  roleName: string;
  permissions: number[];
}

const modules = ['全部模块', '用户管理', '角色管理', '指标管理', '数据源', 'AI平台', '系统管理'];

function buildPermissionsFromStore(): Permission[] {
  const storePerms = usePermissionStore.getState().getAllPermissions();
  const moduleMap: Record<string, string> = {
    'user': '用户管理',
    'role': '角色管理',
    'metric': '指标管理',
    'datasource': '数据源',
    'schedule': '任务调度',
    'ask': '智能问数',
    'analysis': '根因分析',
    'dashboard': '看板管理',
    'message': '消息中心',
    'system': '系统管理',
    'ai': 'AI平台',
  };
  return storePerms.map((p, idx) => {
    const prefix = p.code.split(':')[0];
    return {
      id: idx + 1,
      code: p.code,
      name: p.name,
      module: moduleMap[prefix] || prefix,
      description: p.description,
      status: 'active' as const,
      createTime: '2024-01-01',
    };
  });
}

export const PermissionManagement: React.FC = () => {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterModule, setFilterModule] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RolePermission | null>(null);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    module: '',
    description: '',
    status: 'active' as 'active' | 'inactive',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const perms = buildPermissionsFromStore();
      setPermissions(perms);
      const roles = await roleApi.listAll();
      const mapped: RolePermission[] = roles.map((r, idx) => ({
        id: idx + 1,
        roleId: r.id,
        roleName: r.roleName,
        permissions: [] as number[],
      }));
      setRolePermissions(mapped);
    } catch (err: unknown) {
      toast.error('获取数据失败');
      const perms = buildPermissionsFromStore();
      setPermissions(perms);
    } finally {
      setLoading(false);
    }
  };

  const filteredPermissions = permissions.filter((p) => {
    const matchKeyword =
      !searchKeyword ||
      (p.name || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (p.code || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(searchKeyword.toLowerCase());
    const matchModule = !filterModule || p.module === filterModule;
    const matchStatus = !filterStatus || p.status === filterStatus;
    return matchKeyword && matchModule && matchStatus;
  });

  const handleAdd = () => {
    setEditingPermission(null);
    setFormData({
      code: '',
      name: '',
      module: '',
      description: '',
      status: 'active',
    });
    setModalOpen(true);
  };

  const handleEdit = (permission: Permission) => {
    setEditingPermission(permission);
    setFormData({
      code: permission.code,
      name: permission.name,
      module: permission.module,
      description: permission.description,
      status: permission.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.code || !formData.name || !formData.module) {
      toast.error('请填写必填项');
      return;
    }

    try {
      if (editingPermission) {
        await permissionApi.update(editingPermission.id, {
          code: formData.code,
          name: formData.name,
          module: formData.module,
          description: formData.description,
          status: formData.status,
        });
        setPermissions(permissions.map(p => p.id === editingPermission.id ? { ...p, ...formData } : p));
        toast.success('权限更新成功');
      } else {
        await permissionApi.create({
          code: formData.code,
          name: formData.name,
          module: formData.module,
          description: formData.description,
          status: formData.status,
        });
        setPermissions([
          ...permissions,
          {
            ...formData,
            id: permissions.length + 1,
            createTime: new Date().toISOString().split('T')[0],
          },
        ]);
        toast.success('权限创建成功');
      }
      setModalOpen(false);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '操作失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await permissionApi.delete(id);
      setPermissions(permissions.filter(p => p.id !== id));
      toast.success('权限删除成功');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '删除失败');
    }
    setDeleteConfirmId(null);
  };

  const togglePermissionStatus = async (id: number, currentStatus: 'active' | 'inactive') => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      await permissionApi.update(id, { enabled: newStatus === 'active' });
      setPermissions(permissions.map(p => p.id === id ? { ...p, status: newStatus } : p));
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '更新权限状态失败');
    }
  };

  const openRolePermission = (role: RolePermission) => {
    setSelectedRole({ ...role });
    setRoleModalOpen(true);
  };

  const toggleRolePermission = (permissionId: number) => {
    if (!selectedRole) return;
    setSelectedRole({
      ...selectedRole,
      permissions: selectedRole.permissions.includes(permissionId)
        ? selectedRole.permissions.filter(id => id !== permissionId)
        : [...selectedRole.permissions, permissionId],
    });
  };

  const saveRolePermissions = async () => {
    if (!selectedRole) return;
    try {
      await roleApi.updatePermissions(selectedRole.roleId, selectedRole.permissions);
      setRolePermissions(rolePermissions.map(rp =>
        rp.id === selectedRole.id ? selectedRole : rp
      ));
      toast.success('角色权限配置保存成功');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '保存角色权限失败');
    }
    setRoleModalOpen(false);
  };

  const getModuleBadge = (module: string) => {
    const colorMap: Record<string, 'info' | 'success' | 'warning' | 'error'> = {
      '用户管理': 'info',
      '角色管理': 'info',
      '指标管理': 'success',
      '数据源': 'warning',
      'AI平台': 'error',
      '系统管理': 'info',
    };
    return <Badge status={colorMap[module] || 'info'}>{module}</Badge>;
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">权限管理</h1>
        <p className="text-sm text-gray-500 mt-1">管理系统权限配置和角色权限分配</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Shield className="text-emerald-600" size={20} />
                权限列表
              </h2>
              <Button onClick={handleAdd}>
                <Plus size={18} className="mr-1" />
                新增权限
              </Button>
            </div>
          </div>

          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="搜索权限名称、编码..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <Select
                value={filterModule}
                onChange={(val) => setFilterModule(val as string)}
                options={modules.map(m => ({ value: m === '全部模块' ? '' : m, label: m }))}
              />
              <Select
                value={filterStatus}
                onChange={(val) => setFilterStatus(val as string)}
                options={[
                  { value: '', label: '全部状态' },
                  { value: 'active', label: '启用' },
                  { value: 'inactive', label: '禁用' },
                ]}
              />
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw size={32} className="animate-spin text-gray-400" />
              </div>
            ) : (
            <table className="w-full">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">权限信息</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">模块</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredPermissions.map((permission) => (
                  <tr key={permission.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div>
                        <div className="font-medium text-gray-900">{permission.name}</div>
                        <div className="text-sm text-gray-500 font-mono">{permission.code}</div>
                        <div className="text-xs text-gray-400 mt-1">{permission.description}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3">{getModuleBadge(permission.module)}</td>
                    <td className="px-4 py-3">
                      <Badge status={permission.status === 'active' ? 'success' : 'warning'}>
                        {permission.status === 'active' ? '启用' : '禁用'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="text"
                          size="sm"
                          onClick={() => togglePermissionStatus(permission.id, permission.status)}
                        >
                          {permission.status === 'active' ? <Lock size={16} /> : <Unlock size={16} />}
                        </Button>
                        <Button variant="text" size="sm" onClick={() => handleEdit(permission)}>
                          <Edit2 size={16} />
                        </Button>
                        <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(permission.id)}>
                          <Trash2 size={16} className="text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Users className="text-emerald-600" size={20} />
              角色权限配置
            </h2>
          </div>

          <div className="p-4 space-y-3">
            {rolePermissions.map((role) => (
              <div key={role.id} className="border border-gray-200 rounded-lg p-4 hover:border-emerald-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-900">{role.roleName}</div>
                    <div className="text-sm text-gray-500">已分配 {role.permissions.length} 个权限</div>
                  </div>
                  <Button variant="secondary" onClick={() => openRolePermission(role)}>
                    配置权限
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPermission ? '编辑权限' : '新增权限'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              权限编码 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="如：user:read"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              权限名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="请输入权限名称"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              所属模块 <span className="text-red-500">*</span>
            </label>
            <Select
              value={formData.module}
              onChange={(val) => setFormData({ ...formData, module: val as string })}
              options={modules.filter(m => m !== '全部模块').map(m => ({ value: m, label: m }))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="请输入权限描述"
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
            <Select
              value={formData.status}
              onChange={(val) => setFormData({ ...formData, status: val as 'active' | 'inactive' })}
              options={[
                { value: 'active', label: '启用' },
                { value: 'inactive', label: '禁用' },
              ]}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>取消</Button>
          <Button onClick={handleSubmit}>{editingPermission ? '保存' : '创建'}</Button>
        </div>
      </Modal>

      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={`配置角色权限 - ${selectedRole?.roleName}`}
        size="lg"
      >
        <div className="max-h-96 overflow-y-auto">
          <div className="space-y-2">
            {permissions.map((permission) => (
              <label key={permission.id} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedRole?.permissions.includes(permission.id) || false}
                  onChange={() => toggleRolePermission(permission.id)}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{permission.name}</div>
                  <div className="text-sm text-gray-500 font-mono">{permission.code}</div>
                </div>
                {getModuleBadge(permission.module)}
              </label>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setRoleModalOpen(false)}>取消</Button>
          <Button onClick={saveRolePermissions}>保存配置</Button>
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="确认删除"
      >
        <p className="text-gray-600">确定要删除该权限吗？此操作无法撤销。</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>取消</Button>
          <Button onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)} className="bg-red-500 hover:bg-red-600">删除</Button>
        </div>
      </Modal>
    </div>
  );
};
