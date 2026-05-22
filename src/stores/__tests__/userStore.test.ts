import { describe, it, expect, beforeEach } from 'vitest';
import { useUserStore } from '../userStore';

const initialUsers = [
  {
    id: 1,
    username: 'admin',
    name: '张三',
    email: 'zhangsan@company.com',
    phone: '13800138001',
    department: '数据部门',
    role: 'super_admin' as const,
    status: 'active' as const,
    lastLoginTime: '2024-01-25 10:30:00',
    createTime: '2023-01-01 00:00:00',
    avatar: '',
  },
  {
    id: 2,
    username: 'data_admin',
    name: '李四',
    email: 'lisi@company.com',
    phone: '13800138002',
    department: '数据部门',
    role: 'data_admin' as const,
    status: 'active' as const,
    lastLoginTime: '2024-01-25 09:15:00',
    createTime: '2023-02-15 00:00:00',
  },
  {
    id: 3,
    username: 'analyst',
    name: '王五',
    email: 'wangwu@company.com',
    phone: '13800138003',
    department: '运营部门',
    role: 'analyst' as const,
    status: 'active' as const,
    lastLoginTime: '2024-01-24 16:45:00',
    createTime: '2023-03-20 00:00:00',
  },
  {
    id: 4,
    username: 'business',
    name: '赵六',
    email: 'zhaoliu@company.com',
    phone: '13800138004',
    department: '销售部门',
    role: 'business_user' as const,
    status: 'active' as const,
    lastLoginTime: '2024-01-23 14:20:00',
    createTime: '2023-04-10 00:00:00',
  },
  {
    id: 5,
    username: 'user5',
    name: '钱七',
    email: 'qianqi@company.com',
    phone: '13800138005',
    department: '市场部门',
    role: 'business_user' as const,
    status: 'inactive' as const,
    createTime: '2023-05-15 00:00:00',
  },
  {
    id: 6,
    username: 'user6',
    name: '孙八',
    email: 'sunba@company.com',
    phone: '13800138006',
    department: '技术部门',
    role: 'analyst' as const,
    status: 'active' as const,
    lastLoginTime: '2024-01-22 11:30:00',
    createTime: '2023-06-20 00:00:00',
  },
];

describe('userStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useUserStore.setState({ users: initialUsers, currentUser: null });
  });

  it('initial state has predefined users', () => {
    const { users } = useUserStore.getState();
    expect(users.length).toBeGreaterThan(0);
    expect(users[0].username).toBe('admin');
  });

  it('addUser adds a new user with auto-generated id and createTime', () => {
    const initialCount = useUserStore.getState().users.length;
    useUserStore.getState().addUser({
      username: 'newuser',
      name: 'New User',
      email: 'new@test.com',
      phone: '13900139000',
      department: 'Test Dept',
      role: 'analyst',
      status: 'active',
    });
    expect(useUserStore.getState().users.length).toBe(initialCount + 1);
    const added = useUserStore.getState().users.find(u => u.username === 'newuser');
    expect(added).toBeDefined();
    expect(added!.id).toBeDefined();
    expect(added!.createTime).toBeDefined();
  });

  it('updateUser updates a user by id', () => {
    useUserStore.getState().updateUser(1, { name: 'Updated Name' });
    const user = useUserStore.getState().getUserById(1);
    expect(user?.name).toBe('Updated Name');
  });

  it('deleteUser removes a user by id', () => {
    const initialCount = useUserStore.getState().users.length;
    useUserStore.getState().deleteUser(1);
    expect(useUserStore.getState().users.length).toBe(initialCount - 1);
    expect(useUserStore.getState().getUserById(1)).toBeUndefined();
  });

  it('getUserById returns the correct user', () => {
    const user = useUserStore.getState().getUserById(1);
    expect(user).toBeDefined();
    expect(user!.username).toBe('admin');
  });

  it('getUserById returns undefined for non-existent id', () => {
    const user = useUserStore.getState().getUserById(999);
    expect(user).toBeUndefined();
  });

  it('setCurrentUser sets the current user', () => {
    const user = useUserStore.getState().getUserById(1)!;
    useUserStore.getState().setCurrentUser(user);
    expect(useUserStore.getState().currentUser).toEqual(user);
  });

  it('setCurrentUser can set to null', () => {
    useUserStore.getState().setCurrentUser(useUserStore.getState().getUserById(1)!);
    useUserStore.getState().setCurrentUser(null);
    expect(useUserStore.getState().currentUser).toBeNull();
  });

  it('getUsersByRole returns users with the specified role', () => {
    const admins = useUserStore.getState().getUsersByRole('super_admin');
    expect(admins.length).toBeGreaterThan(0);
    expect(admins.every(u => u.role === 'super_admin')).toBe(true);
  });

  it('getUsersByRole returns empty for non-existent role', () => {
    const users = useUserStore.getState().getUsersByRole('nonexistent' as any);
    expect(users).toEqual([]);
  });

  it('getActiveUsers returns only active users', () => {
    const activeUsers = useUserStore.getState().getActiveUsers();
    expect(activeUsers.every(u => u.status === 'active')).toBe(true);
    expect(activeUsers.length).toBeLessThan(useUserStore.getState().users.length);
  });
});
