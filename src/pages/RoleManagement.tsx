import React, { useState, useEffect } from 'react';
import { usePermissionStore } from '../stores/permissionStore';
import { useAuthStore } from '../stores/authStore';
import { roleApi, RoleDTO } from '../services/systemApi';
import { Badge } from '../components/common/Badge';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Shield, Users, CheckCircle, RefreshCw, Plus, Edit2, Trash2, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';

interface RoleItem {
  id: number;
  role: string;
  roleName: string;
  description: string;
  permissions: string[];
}

function mapRoleDTO(dto: RoleDTO): RoleItem {
  return {
    id: dto.id,
    role: dto.roleCode,
    roleName: dto.roleName,
    description: dto.description || '',
    permissions: ((dto as unknown as Record<string, unknown>).permissions as string[]) || [],
  };
}

export const RoleManagement: React.FC = () => {
  const { user } = useAuthStore();
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const allPerms = usePermissionStore.getState().getAllPermissions();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [formData, setFormData] = useState({ roleCode: '', roleName: '', description: '' });

  const [permModalOpen, setPermModalOpen] = useState(false);
  const [permTargetRole, setPermTargetRole] = useState<RoleItem | null>(null);
  const [selectedPermIds, setSelectedPermIds] = useState<string[]>([]);

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    setLoading(true);
    try {
      const result = await roleApi.listAll();
      const mapped = result.map(mapRoleDTO);
      setRoles(mapped);
      if (mapped.length > 0 && !selectedRole) {
        setSelectedRole(mapped[0].role);
      }
    } catch (err: unknown) {
      toast.error('获取角色列表失败');
    } finally {
      setLoading(false);
    }
  };

  const currentRole = roles.find((r) => r.role === selectedRole);

  const handleAdd = () => {
    setEditingRole(null);
    setFormData({ roleCode: '', roleName: '', description: '' });
    setModalOpen(true);
  };

  const handleEdit = (role: RoleItem) => {
    setEditingRole(role);
    setFormData({ roleCode: role.role, roleName: role.roleName, description: role.description });
    setModalOpen(true);
  };

  const handleDelete = async (role: RoleItem) => {
    if (role.role === 'super_admin' || role.role === 'admin') {
      toast.error('无法删除系统内置角色');
      return;
    }
    try {
      await roleApi.delete(role.id);
      toast.success('删除成功');
      if (selectedRole === role.role) {
        setSelectedRole('');
      }
      fetchRoles();
    } catch {
      toast.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    if (!formData.roleCode || !formData.roleName) {
      toast.error('请填写角色编码和名称');
      return;
    }
    try {
      if (editingRole) {
        await roleApi.update(editingRole.id, {
          roleCode: formData.roleCode,
          roleName: formData.roleName,
          description: formData.description,
        });
        toast.success('角色更新成功');
      } else {
        await roleApi.create({
          roleCode: formData.roleCode,
          roleName: formData.roleName,
          description: formData.description,
        });
        toast.success('角色创建成功');
      }
      setModalOpen(false);
      setEditingRole(null);
      fetchRoles();
    } catch {
      toast.error(editingRole ? '更新角色失败' : '创建角色失败');
    }
  };

  const handleOpenPermModal = (role: RoleItem) => {
    setPermTargetRole(role);
    setSelectedPermIds(allPerms.filter(p => role.permissions.includes(p.code)).map(p => p.id));
    setPermModalOpen(true);
  };

  const handleSavePermissions = async () => {
    if (!permTargetRole) return;
    try {
      await roleApi.updatePermissions(permTargetRole.id, selectedPermIds.map(id => Number(id)));
      toast.success('权限分配成功');
      setPermModalOpen(false);
      fetchRoles();
    } catch {
      toast.error('权限分配失败');
    }
  };

  const togglePerm = (permId: string) => {
    setSelectedPermIds(prev =>
      prev.includes(permId) ? prev.filter(id => id !== permId) : [...prev, permId]
    );
  };

  const permissionGroups = {
    user: allPerms.filter((p) => p.code.startsWith('user:')),
    metric: allPerms.filter((p) => p.code.startsWith('metric:')),
    datasource: allPerms.filter((p) => p.code.startsWith('datasource:')),
    schedule: allPerms.filter((p) => p.code.startsWith('schedule:')),
    ask: allPerms.filter((p) => p.code.startsWith('ask:')),
    analysis: allPerms.filter((p) => p.code.startsWith('analysis:')),
    dashboard: allPerms.filter((p) => p.code.startsWith('dashboard:')),
    message: allPerms.filter((p) => p.code.startsWith('message:')),
    system: allPerms.filter((p) => p.code.startsWith('system:')),
  };

  const groupNames: Record<string, string> = {
    user: '用户管理',
    metric: '指标管理',
    datasource: '数据源',
    schedule: '任务调度',
    ask: '智能问数',
    analysis: '根因分析',
    dashboard: '看板管理',
    message: '消息中心',
    system: '系统设置',
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">角色权限管理</h1>
          <p className="text-sm text-gray-500 mt-1">查看和管理系统角色权限</p>
        </div>
        {isAdmin && (
          <Button onClick={handleAdd}>
            <Plus size={18} className="mr-1" />
            新建角色
          </Button>
        )}
      </div>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-3">
          <Card>
            <div className="p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3">角色列表</h3>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw size={24} className="animate-spin text-gray-400" />
                </div>
              ) : (
              <div className="space-y-2">
                {roles.map((role) => (
                  <div
                    key={role.role}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                      selectedRole === role.role
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <button
                      onClick={() => setSelectedRole(role.role)}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{role.roleName}</span>
                        <Badge status={role.role === 'super_admin' ? 'error' : 'info'} size="sm">
                          {role.permissions.length}项
                        </Badge>
                      </div>
                    </button>
                    {isAdmin && role.role !== 'super_admin' && (
                      <div className="flex items-center gap-1 mt-1" onClick={(e) => e.stopPropagation()}>
                        <Button variant="text" size="sm" onClick={() => handleEdit(role)}>
                          <Edit2 size={12} />
                        </Button>
                        <Button variant="text" size="sm" onClick={() => handleOpenPermModal(role)}>
                          <KeyRound size={12} />
                        </Button>
                        <Button variant="text" size="sm" onClick={() => handleDelete(role)}>
                          <Trash2 size={12} />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              )}
            </div>
          </Card>
        </div>

        <div className="col-span-9">
          {currentRole && (
            <Card>
              <div className="p-6">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
                  <div className="w-12 h-12 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Shield size={24} />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-gray-900">{currentRole.roleName}</h2>
                    <p className="text-sm text-gray-500">
                      拥有 {currentRole.permissions.length} 项权限
                    </p>
                  </div>
                  {isAdmin && currentRole.role !== 'super_admin' && (
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" size="sm" onClick={() => handleEdit(currentRole)}>
                        <Edit2 size={14} className="mr-1" />
                        编辑
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => handleOpenPermModal(currentRole)}>
                        <KeyRound size={14} className="mr-1" />
                        分配权限
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => handleDelete(currentRole)}>
                        <Trash2 size={14} className="mr-1" />
                        删除
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  {Object.entries(permissionGroups).map(([key, perms]) => {
                    const rolePerms = currentRole.permissions;
                    const hasAnyPerm = perms.some((p) => rolePerms.includes(p.code));

                    if (!hasAnyPerm && key !== 'user' && key !== 'system') return null;

                    return (
                      <div key={key}>
                        <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                          <Shield size={16} className="text-gray-400" />
                          {groupNames[key]}
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                          {perms.map((perm) => {
                            const hasPerm = rolePerms.includes(perm.code);
                            return (
                              <div
                                key={perm.id}
                                className={`p-3 rounded-lg border ${
                                  hasPerm
                                    ? 'bg-emerald-50 border-emerald-200'
                                    : 'bg-gray-50 border-gray-200'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  {hasPerm ? (
                                    <CheckCircle size={16} className="text-emerald-600" />
                                  ) : (
                                    <div className="w-4 h-4 rounded border-2 border-gray-300" />
                                  )}
                                  <span
                                    className={`font-medium ${
                                      hasPerm ? 'text-emerald-900' : 'text-gray-500'
                                    }`}
                                  >
                                    {perm.name}
                                  </span>
                                </div>
                                <p
                                  className={`text-xs mt-1 ${
                                    hasPerm ? 'text-emerald-600' : 'text-gray-400'
                                  }`}
                                >
                                  {perm.description}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {!isAdmin && (
                  <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-800">
                      ⚠️ 只有管理员才能修改角色权限。如需调整，请联系系统管理员。
                    </p>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingRole(null); }}
        title={editingRole ? '编辑角色' : '新建角色'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              角色编码 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.roleCode}
              onChange={(e) => setFormData({ ...formData, roleCode: e.target.value })}
              placeholder="请输入角色编码"
              disabled={!!editingRole}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              角色名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.roleName}
              onChange={(e) => setFormData({ ...formData, roleName: e.target.value })}
              placeholder="请输入角色名称"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="请输入角色描述"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              rows={3}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => { setModalOpen(false); setEditingRole(null); }}>
            取消
          </Button>
          <Button onClick={handleSubmit}>{editingRole ? '保存' : '创建'}</Button>
        </div>
      </Modal>

      <Modal
        open={permModalOpen}
        onClose={() => { setPermModalOpen(false); setPermTargetRole(null); }}
        title={`分配权限 - ${permTargetRole?.roleName || ''}`}
        size="lg"
      >
        <div className="space-y-6 max-h-[60vh] overflow-y-auto">
          {Object.entries(permissionGroups).map(([key, perms]) => (
            <div key={key}>
              <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <Shield size={16} className="text-gray-400" />
                {groupNames[key]}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {perms.map((perm) => {
                  const isSelected = selectedPermIds.includes(perm.id);
                  return (
                    <div
                      key={perm.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-emerald-50 border-emerald-200'
                          : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => togglePerm(perm.id)}
                    >
                      <div className="flex items-center gap-2">
                        {isSelected ? (
                          <CheckCircle size={16} className="text-emerald-600" />
                        ) : (
                          <div className="w-4 h-4 rounded border-2 border-gray-300" />
                        )}
                        <span className={`font-medium ${isSelected ? 'text-emerald-900' : 'text-gray-500'}`}>
                          {perm.name}
                        </span>
                      </div>
                      <p className={`text-xs mt-1 ${isSelected ? 'text-emerald-600' : 'text-gray-400'}`}>
                        {perm.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => { setPermModalOpen(false); setPermTargetRole(null); }}>
            取消
          </Button>
          <Button onClick={handleSavePermissions}>保存</Button>
        </div>
      </Modal>
    </div>
  );
};
