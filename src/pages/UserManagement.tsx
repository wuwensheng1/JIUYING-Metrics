import React, { useState, useEffect } from 'react';
import { useUserStore, SystemUser } from '../stores/userStore';
import { usePermissionStore, Role } from '../stores/permissionStore';
import { useAuthStore, getRoleDisplayName } from '../stores/authStore';
import { userApi, UserDTO } from '../services/systemApi';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Search, Plus, Edit2, Trash2, User as UserIcon, Shield, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

function mapUserDTO(dto: UserDTO): SystemUser {
  const statusMap: Record<number, 'active' | 'inactive' | 'locked'> = {
    0: 'inactive',
    1: 'active',
    2: 'locked',
  };
  return {
    id: dto.id,
    username: dto.username,
    name: dto.name,
    email: dto.email || '',
    phone: dto.phone || '',
    department: dto.department || '',
    role: (dto.roles && dto.roles.length > 0 ? dto.roles[0] : 'business_user') as Role,
    status: statusMap[dto.status] || 'active',
    createTime: dto.createdAt,
    avatar: dto.avatar || undefined,
  };
}

export const UserManagement: React.FC = () => {
  const { getRoles } = usePermissionStore();
  const { user: currentUser } = useAuthStore();

  const [users, setUsers] = useState<SystemUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterRole, setFilterRole] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    username: '',
    name: '',
    password: '',
    email: '',
    phone: '',
    department: '',
    role: 'business_user' as Role,
    status: 'active' as 'active' | 'inactive' | 'locked',
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const result = await userApi.list(1, 100);
      setUsers(result.records.map(mapUserDTO));
      setTotal(result.total);
    } catch (err: unknown) {
      toast.error('获取用户列表失败');
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const matchKeyword =
      !searchKeyword ||
      (user.name || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (user.username || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (user.email || '').toLowerCase().includes(searchKeyword.toLowerCase());

    const matchRole = !filterRole || user.role === filterRole;
    const matchStatus = !filterStatus || user.status === filterStatus;

    return matchKeyword && matchRole && matchStatus;
  });

  const handleAdd = () => {
    setEditingUser(null);
    setFormData({
      username: '',
      name: '',
      password: '',
      email: '',
      phone: '',
      department: '',
      role: 'business_user',
      status: 'active',
    });
    setModalOpen(true);
  };

  const handleEdit = (user: SystemUser) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      name: user.name,
      password: '',
      email: user.email,
      phone: user.phone,
      department: user.department,
      role: user.role,
      status: user.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.username || !formData.name || !formData.email) {
      toast.error('请填写必填项');
      return;
    }

    try {
      if (editingUser) {
        await userApi.update(editingUser.id, {
          username: formData.username,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          department: formData.department,
          role: formData.role,
          status: formData.status === 'active' ? 1 : formData.status === 'inactive' ? 0 : 2,
        });
        toast.success('用户更新成功');
      } else {
        await userApi.create({
          username: formData.username,
          name: formData.name,
          password: formData.password || '123456',
          email: formData.email,
          phone: formData.phone,
          department: formData.department,
          role: formData.role,
          status: formData.status === 'active' ? 1 : formData.status === 'inactive' ? 0 : 2,
        });
        toast.success('用户创建成功');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err: unknown) {
      toast.error(editingUser ? '更新用户失败' : '创建用户失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await userApi.delete(id);
      toast.success('用户删除成功');
      fetchUsers();
    } catch (err: unknown) {
      toast.error('删除用户失败');
    }
    setDeleteConfirmId(null);
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, 'success' | 'warning' | 'error'> = {
      active: 'success',
      inactive: 'warning',
      locked: 'error',
    };
    const labelMap: Record<string, string> = {
      active: '正常',
      inactive: '停用',
      locked: '锁定',
    };
    return <Badge status={statusMap[status]}>{labelMap[status]}</Badge>;
  };

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">用户管理</h1>
        <p className="text-sm text-gray-500 mt-1">管理系统用户和权限分配</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="搜索用户名、姓名、邮箱..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <Select
                value={filterRole}
                onChange={(val) => setFilterRole(val as string)}
                options={[
                  { value: '', label: '全部角色' },
                  ...getRoles().map((r) => ({ value: r.role, label: r.roleName })),
                ]}
              />
              <Select
                value={filterStatus}
                onChange={(val) => setFilterStatus(val as string)}
                options={[
                  { value: '', label: '全部状态' },
                  { value: 'active', label: '正常' },
                  { value: 'inactive', label: '停用' },
                  { value: 'locked', label: '锁定' },
                ]}
              />
            </div>
            {isAdmin && (
              <Button onClick={handleAdd}>
                <Plus size={18} className="mr-1" />
                新增用户
              </Button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw size={32} className="animate-spin text-gray-400" />
            </div>
          ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">用户</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">角色</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">部门</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">最后登录</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-medium">
                        {user.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{user.name}</div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge status={user.role === 'super_admin' ? 'error' : 'info'}>
                      {getRoleDisplayName(user.role)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{user.department}</td>
                  <td className="px-4 py-3">{getStatusBadge(user.status)}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {user.lastLoginTime || '从未登录'}
                  </td>
                  <td className="px-4 py-3">
                    {isAdmin && (
                      <div className="flex items-center gap-2">
                        <Button variant="text" size="sm" onClick={() => handleEdit(user)}>
                          <Edit2 size={16} />
                        </Button>
                        <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(user.id)}>
                          <Trash2 size={16} className="text-red-500" />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>

        {!loading && filteredUsers.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <UserIcon size={48} className="mx-auto mb-3 text-gray-300" />
            <p>暂无用户数据</p>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? '编辑用户' : '新增用户'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              用户名 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              placeholder="请输入用户名"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              姓名 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="请输入姓名"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              邮箱 <span className="text-red-500">*</span>
            </label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="请输入邮箱"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">手机号</label>
            <Input
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="请输入手机号"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">部门</label>
            <Input
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="请输入部门"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">角色</label>
            <Select
              value={formData.role}
              onChange={(val) => setFormData({ ...formData, role: val as Role })}
              options={getRoles().map((r) => ({ value: r.role, label: r.roleName }))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
            <Select
                value={formData.status}
                onChange={(val: string | number) => setFormData({ ...formData, status: val as 'active' | 'inactive' | 'locked' })}
                options={[
                  { value: 'active', label: '正常' },
                  { value: 'inactive', label: '停用' },
                  { value: 'locked', label: '锁定' },
                ]}
              />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSubmit}>{editingUser ? '保存' : '创建'}</Button>
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="确认删除"
      >
        <p className="text-gray-600">确定要删除该用户吗？此操作无法撤销。</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>
            取消
          </Button>
          <Button onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)} className="bg-red-500 hover:bg-red-600">
            删除
          </Button>
        </div>
      </Modal>
    </div>
  );
};
