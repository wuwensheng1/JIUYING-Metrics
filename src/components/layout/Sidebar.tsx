import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  Gauge,
  Layers,
  Database,
  Clock,
  ChevronLeft,
  ChevronRight,
  Settings,
  ClipboardCheck,
  Brain,
  ShieldCheck,
  BarChart3,
  FileText,
  Monitor,
  GitCompare,
  Compass,
  Kanban,
  Sailboat,
  Bell,
  Users,
  UserCog,
  Lock,
  Server,
  FileSearch,
  Activity,
  Tags,
  Network,
  Workflow,
  GitBranch,
  Zap,
  HardDrive,
  Table2,
  Link2,
  LayoutGrid,
  ArrowLeftRight,
} from 'lucide-react';
import { usePermission } from '../../stores/authStore';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

interface MenuItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  children?: { path: string; label: string; permission?: string }[];
  permission?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const location = useLocation();
  const { hasPermission, hasRole } = usePermission();
  const [expandedMenus, setExpandedMenus] = React.useState<string[]>(() => {
    const pathname = location.pathname;
    const expanded: string[] = [];
    if (pathname.startsWith('/metric/catalog') || pathname.startsWith('/metric/atomic') || pathname.startsWith('/metric/derived') || pathname.startsWith('/metric/dimension') || pathname.startsWith('/metric/tag') || pathname.startsWith('/metric/organization') || pathname.startsWith('/metric/model') || pathname.startsWith('/metric/market')) {
      expanded.push('/metric');
    }
    if (pathname.startsWith('/metric/standard') || pathname.startsWith('/metric/quality') || pathname.startsWith('/metric/alert') || pathname.startsWith('/metric/approval') || pathname.startsWith('/metric/apply') || pathname.startsWith('/metric/lineage')) {
      expanded.push('/metric-governance');
    }
    if (pathname === '/my-dashboard' || pathname.startsWith('/metric/comparison') || pathname.startsWith('/metric/report')) {
      expanded.push('/metric-consumption');
    }
    if (pathname.startsWith('/datasource')) {
      expanded.push('/datasource-group');
    }
    if (pathname.startsWith('/system')) {
      expanded.push('/system');
    }
    if (pathname.startsWith('/ai')) {
      expanded.push('/ai');
    }
    return expanded;
  });

  const isActive = (path: string) => {
    if (path === '/metric') {
      return location.pathname === '/metric' || location.pathname.startsWith('/metric/catalog') || location.pathname.startsWith('/metric/atomic') || location.pathname.startsWith('/metric/derived') || location.pathname.startsWith('/metric/dimension') || location.pathname.startsWith('/metric/tag') || location.pathname.startsWith('/metric/organization') || location.pathname.startsWith('/metric/model') || location.pathname.startsWith('/metric/market');
    }
    if (path === '/metric-governance') {
      return location.pathname.startsWith('/metric/standard') || location.pathname.startsWith('/metric/quality') || location.pathname.startsWith('/metric/alert') || location.pathname.startsWith('/metric/approval') || location.pathname.startsWith('/metric/apply') || location.pathname.startsWith('/metric/lineage');
    }
    if (path === '/metric-consumption') {
      return location.pathname === '/my-dashboard' || location.pathname.startsWith('/metric/comparison') || location.pathname.startsWith('/metric/report');
    }
    if (path === '/datasource-group') {
      return location.pathname.startsWith('/datasource');
    }
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const toggleMenu = (path: string) => {
    setExpandedMenus(prev => 
      prev.includes(path) 
        ? prev.filter(p => p !== path) 
        : [...prev, path]
    );
  };

  const menuItems: MenuItem[] = [
    {
      path: '/dashboard',
      label: '工作台',
      icon: <LayoutDashboard size={20} />,
    },
    {
      path: '/guide',
      label: '功能导航',
      icon: <Compass size={20} />,
    },
    {
      path: '/ask',
      label: '智能问数',
      icon: <Search size={20} />,
    },
    {
      path: '/analysis',
      label: '根因分析',
      icon: <Gauge size={20} />,
    },
    {
      path: '/metric',
      label: '指标管理',
      icon: <Layers size={20} />,
      children: [
        { path: '/metric/catalog', label: '指标目录' },
        { path: '/metric/atomic', label: '原始指标' },
        { path: '/metric/derived', label: '衍生指标' },
        { path: '/metric/dimension', label: '指标维度' },
        { path: '/metric/tag', label: '指标标签' },
        { path: '/metric/organization', label: '组织管理' },
        { path: '/metric/model', label: '指标模型' },
        { path: '/metric/market', label: '指标市场' },
      ],
    },
    {
      path: '/metric-governance',
      label: '指标治理',
      icon: <ShieldCheck size={20} />,
      children: [
        { path: '/metric/standard', label: '指标标准' },
        { path: '/metric/quality', label: '质量监控' },
        { path: '/metric/alert', label: '告警规则' },
        { path: '/metric/approval', label: '审批管理' },
        { path: '/metric/apply', label: '指标申请' },
        { path: '/metric/lineage', label: '血缘关系' },
      ],
    },
    {
      path: '/metric-consumption',
      label: '指标消费',
      icon: <BarChart3 size={20} />,
      children: [
        { path: '/my-dashboard', label: '我的看板' },
        { path: '/metric/comparison', label: '对标分析' },
        { path: '/metric/report', label: '指标报告' },
      ],
    },
    {
      path: '/datasource-group',
      label: '数据源',
      icon: <Database size={20} />,
      children: [
        { path: '/datasource', label: '数据源管理' },
        { path: '/datasource/dynamic', label: '动态数据源' },
        { path: '/datasource/doris', label: 'Doris管理' },
      ],
    },
    {
      path: '/schedule',
      label: '调度管理',
      icon: <Clock size={20} />,
      children: [
        { path: '/schedule', label: '任务调度' },
        { path: '/pipeline', label: '数据管道' },
        { path: '/schedule/dolphin', label: 'DS集成' },
      ],
    },
    {
      path: '/ai',
      label: 'AI 平台',
      icon: <Brain size={20} />,
      children: [
        { path: '/ai/training', label: '训练任务管理' },
        { path: '/ai/models', label: '模型注册中心' },
        { path: '/ai/semantic-sync', label: '语义同步管理' },
        { path: '/ai/schema-mapper', label: 'Schema映射' },
        { path: '/ai/metric-parser', label: '指标解析' },
      ],
    },
    {
      path: '/messages',
      label: '消息通知',
      icon: <Bell size={20} />,
    },
    {
      path: '/profile',
      label: '个人中心',
      icon: <UserCog size={20} />,
    },
  ];

  const adminMenuItems: MenuItem[] = [
    {
      path: '/system',
      label: '系统管理',
      icon: <Settings size={20} />,
      children: [
        { path: '/system/users', label: '用户管理' },
        { path: '/system/roles', label: '角色管理' },
        { path: '/system/permissions', label: '权限管理' },
        { path: '/system/data-permission', label: '数据权限' },
        { path: '/system/user-mapping', label: '用户映射' },
        { path: '/system/config', label: '系统配置' },
        { path: '/system/audit', label: '审计日志' },
        { path: '/system/monitor', label: '系统监控' },
        { path: '/dashboard/manage', label: '看板管理' },
      ],
    },
  ];

  const canAccessAdminMenu = hasRole('admin');

  const allMenuItems = [...menuItems, ...(canAccessAdminMenu ? adminMenuItems : [])];

  return (
    <aside
      className={`${
        collapsed ? 'w-16' : 'w-64'
      } fixed left-0 top-0 bg-gray-900 text-white transition-all duration-300 flex flex-col h-screen z-40`}
    >
      <div className="h-16 flex items-center justify-center border-b border-gray-700">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Layers size={18} />
            </div>
            <span className="font-bold text-lg">指标中台</span>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Layers size={18} />
          </div>
        )}
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-1 px-2">
          {allMenuItems.map((item) => {
            const hasAccess = !item.permission || hasPermission(item.permission) || hasRole('admin');
            
            if (!hasAccess) return null;

            const isExpanded = expandedMenus.includes(item.path);

            return (
              <li key={item.path}>
                {item.children ? (
                  <button
                    type="button"
                    onClick={() => toggleMenu(item.path)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-left ${
                      isActive(item.path)
                        ? 'bg-primary text-white'
                        : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                    }`}
                  >
                    <span className="flex-shrink-0">{item.icon}</span>
                    {!collapsed && (
                      <>
                        <span className="flex-1">{item.label}</span>
                        <ChevronRight
                          size={16}
                          className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                        />
                      </>
                    )}
                  </button>
                ) : (
                  <NavLink
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                      isActive(item.path)
                        ? 'bg-primary text-white'
                        : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                    }`}
                  >
                    <span className="flex-shrink-0">{item.icon}</span>
                    {!collapsed && (
                      <span className="flex-1">{item.label}</span>
                    )}
                  </NavLink>
                )}

                {!collapsed && item.children && isExpanded && (
                  <ul className="mt-1 ml-6 space-y-1 border-l border-gray-600">
                    {item.children.map((child) => {
                      const canAccessChild = !child.permission || hasPermission(child.permission) || hasRole('admin');
                      if (!canAccessChild) return null;
                      return (
                        <li key={child.path}>
                          <NavLink
                            to={child.path}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-colors ${
                              location.pathname === child.path
                                ? 'bg-primary/20 text-primary font-medium'
                                : 'text-gray-400 hover:text-white hover:bg-gray-800'
                            }`}
                          >
                            <div className="w-1 h-1 bg-current rounded-full"></div>
                            <span>{child.label}</span>
                          </NavLink>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-2 border-t border-gray-700">
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
        >
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          {!collapsed && <span className="text-sm">收起</span>}
        </button>
      </div>
    </aside>
  );
};
