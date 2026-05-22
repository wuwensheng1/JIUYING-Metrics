import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Role } from './permissionStore';

export interface SystemUser {
  id: number;
  username: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  role: Role;
  status: 'active' | 'inactive' | 'locked';
  lastLoginTime?: string;
  createTime: string;
  avatar?: string;
}

interface UserState {
  users: SystemUser[];
  currentUser: SystemUser | null;
  addUser: (user: Omit<SystemUser, 'id' | 'createTime'>) => void;
  updateUser: (id: number, user: Partial<SystemUser>) => void;
  deleteUser: (id: number) => void;
  getUserById: (id: number) => SystemUser | undefined;
  setCurrentUser: (user: SystemUser | null) => void;
  getUsersByRole: (role: Role) => SystemUser[];
  getActiveUsers: () => SystemUser[];
}

const initialUsers: SystemUser[] = [
  {
    id: 1,
    username: 'admin',
    name: '张三',
    email: 'zhangsan@company.com',
    phone: '13800138001',
    department: '数据部门',
    role: 'super_admin',
    status: 'active',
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
    role: 'data_admin',
    status: 'active',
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
    role: 'analyst',
    status: 'active',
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
    role: 'business_user',
    status: 'active',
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
    role: 'business_user',
    status: 'inactive',
    createTime: '2023-05-15 00:00:00',
  },
  {
    id: 6,
    username: 'user6',
    name: '孙八',
    email: 'sunba@company.com',
    phone: '13800138006',
    department: '技术部门',
    role: 'analyst',
    status: 'active',
    lastLoginTime: '2024-01-22 11:30:00',
    createTime: '2023-06-20 00:00:00',
  },
];

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      users: initialUsers,
      currentUser: null,

      addUser: (user) => {
        const newUser: SystemUser = {
          ...user,
          id: Date.now(),
          createTime: new Date().toLocaleString('zh-CN'),
        };
        set((state) => ({ users: [...state.users, newUser] }));
      },

      updateUser: (id, userData) => {
        set((state) => ({
          users: state.users.map((user) =>
            user.id === id ? { ...user, ...userData } : user
          ),
        }));
      },

      deleteUser: (id) => {
        set((state) => ({
          users: state.users.filter((user) => user.id !== id),
        }));
      },

      getUserById: (id) => {
        return get().users.find((user) => user.id === id);
      },

      setCurrentUser: (user) => {
        set({ currentUser: user });
      },

      getUsersByRole: (role) => {
        return get().users.filter((user) => user.role === role);
      },

      getActiveUsers: () => {
        return get().users.filter((user) => user.status === 'active');
      },
    }),
    {
      name: 'user-storage',
    }
  )
);
