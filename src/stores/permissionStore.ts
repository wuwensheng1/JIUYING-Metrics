import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Role = 'super_admin' | 'data_admin' | 'analyst' | 'business_user';

export interface Permission {
  id: string;
  name: string;
  code: string;
  type: 'page' | 'button' | 'data';
  description: string;
}

export interface RolePermission {
  role: Role;
  roleName: string;
  permissions: string[];
}

const rolePermissions: RolePermission[] = [
  {
    role: 'super_admin',
    roleName: '超级管理员',
    permissions: [
      'user:manage', 'user:view', 'role:manage', 'role:assign',
      'metric:create', 'metric:edit', 'metric:delete', 'metric:audit',
      'metric:view', 'metric:export', 'datasource:manage', 'datasource:test',
      'schedule:manage', 'schedule:execute', 'ask:query', 'ask:save',
      'analysis:all', 'dashboard:manage', 'dashboard:share', 'message:manage',
      'system:config',
    ],
  },
  {
    role: 'data_admin',
    roleName: '数据管理员',
    permissions: [
      'user:view', 'metric:create', 'metric:edit', 'metric:delete',
      'metric:audit', 'metric:view', 'metric:export', 'datasource:manage',
      'datasource:test', 'schedule:manage', 'schedule:execute', 'ask:query',
      'ask:save', 'analysis:all', 'dashboard:manage', 'dashboard:share',
      'message:manage',
    ],
  },
  {
    role: 'analyst',
    roleName: '分析师',
    permissions: [
      'metric:view', 'metric:export', 'ask:query', 'ask:save',
      'analysis:all', 'dashboard:manage', 'dashboard:share', 'message:view',
    ],
  },
  {
    role: 'business_user',
    roleName: '业务用户',
    permissions: [
      'metric:view', 'ask:query', 'dashboard:view', 'dashboard:manage', 'message:view',
    ],
  },
];

export const usePermissionStore = create<{
  permissions: RolePermission[];
  getRolePermissions: (role: Role) => string[];
  hasPermission: (role: Role, permission: string) => boolean;
  getAllPermissions: () => Permission[];
  getRoles: () => RolePermission[];
}>()(
  persist(
    (set, get) => ({
      permissions: rolePermissions,
      getRolePermissions: (role: Role) => {
        const roleData = rolePermissions.find((r) => r.role === role);
        return roleData?.permissions || [];
      },
      hasPermission: (role: Role, permission: string) => {
        const roleData = rolePermissions.find((r) => r.role === role);
        return roleData?.permissions.includes(permission) || false;
      },
      getAllPermissions: () => {
        return [
          { id: '1', name: '用户管理', code: 'user:manage', type: 'page', description: '管理系统用户' },
          { id: '2', name: '用户查看', code: 'user:view', type: 'page', description: '查看用户列表' },
          { id: '3', name: '角色管理', code: 'role:manage', type: 'page', description: '管理系统角色' },
          { id: '4', name: '角色分配', code: 'role:assign', type: 'button', description: '分配用户角色' },
          { id: '5', name: '指标创建', code: 'metric:create', type: 'button', description: '创建新指标' },
          { id: '6', name: '指标编辑', code: 'metric:edit', type: 'button', description: '编辑指标' },
          { id: '7', name: '指标删除', code: 'metric:delete', type: 'button', description: '删除指标' },
          { id: '8', name: '指标审核', code: 'metric:audit', type: 'page', description: '审核指标' },
          { id: '9', name: '指标查看', code: 'metric:view', type: 'page', description: '查看指标' },
          { id: '10', name: '指标导出', code: 'metric:export', type: 'button', description: '导出指标' },
          { id: '11', name: '数据源管理', code: 'datasource:manage', type: 'page', description: '管理数据源' },
          { id: '12', name: '数据源测试', code: 'datasource:test', type: 'button', description: '测试连接' },
          { id: '13', name: '调度管理', code: 'schedule:manage', type: 'page', description: '管理调度任务' },
          { id: '14', name: '任务执行', code: 'schedule:execute', type: 'button', description: '执行任务' },
          { id: '15', name: '智能问数', code: 'ask:query', type: 'page', description: '使用智能问数' },
          { id: '16', name: '保存查询', code: 'ask:save', type: 'button', description: '保存查询结果' },
          { id: '17', name: '根因分析', code: 'analysis:all', type: 'page', description: '使用根因分析' },
          { id: '18', name: '看板管理', code: 'dashboard:manage', type: 'page', description: '管理个人看板' },
          { id: '19', name: '看板分享', code: 'dashboard:share', type: 'button', description: '分享看板' },
          { id: '20', name: '消息管理', code: 'message:manage', type: 'page', description: '管理消息' },
          { id: '21', name: '消息查看', code: 'message:view', type: 'page', description: '查看消息' },
          { id: '22', name: '系统配置', code: 'system:config', type: 'page', description: '系统配置' },
        ];
      },
      getRoles: () => rolePermissions,
    }),
    { name: 'permission-storage' }
  )
);
