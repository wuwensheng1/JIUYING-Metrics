import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  PenTool,
  FlaskConical,
  ShieldCheck,
  TrendingUp,
  Search,
  Database,
  Settings,
  ChevronLeft,
  ChevronRight,
  Layers,
  Atom,
  GitBranch,
  Grid3x3,
  Tags,
  FolderTree,
  Network,
  BookOpen,
  Activity,
  Bell,
  ClipboardCheck,
  GitCompare,
  FileText,
  BarChart3,
  LayoutGrid,
  Clock,
  Brain,
  HardDrive,
  Table2,
  RefreshCw,
  Users,
  UserCog,
  Lock,
  Monitor,
  FileSearch,
  ArrowLeftRight,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { usePermission } from '../../stores/authStore';
import { MetricLogo } from '../common/MetricLogo';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

interface MenuItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  children?: { path: string; label: string; icon?: React.ReactNode; permission?: string }[];
  permission?: string;
  badge?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const location = useLocation();
  const { hasPermission, hasRole } = usePermission();
  const [expandedMenus, setExpandedMenus] = React.useState<string[]>(() => {
    const pathname = location.pathname;
    const expanded: string[] = [];
    const groups: Record<string, string[]> = {
      '/lifecycle/define': ['/metric/catalog', '/metric/atomic', '/metric/derived', '/metric/dimension', '/metric/tag', '/metric/organization', '/metric/model'],
      '/lifecycle/develop': ['/datasource', '/datasource/dynamic', '/datasource/doris', '/ai/semantic-sync', '/ai/schema-mapper', '/ai/metric-parser'],
      '/lifecycle/govern': ['/metric/standard', '/metric/quality', '/metric/alert', '/metric/approval', '/metric/apply', '/metric/lineage'],
      '/lifecycle/consume': ['/ask', '/analysis', '/metric/market', '/my-dashboard', '/metric/comparison', '/metric/report'],
      '/infra': ['/schedule', '/pipeline', '/schedule/dolphin', '/ai/training', '/ai/models'],
      '/system': ['/system/users', '/system/roles', '/system/permissions', '/system/data-permission', '/system/user-mapping', '/system/config', '/system/audit', '/system/monitor', '/dashboard/manage'],
    };
    for (const [group, paths] of Object.entries(groups)) {
      if (paths.some(p => pathname.startsWith(p))) {
        expanded.push(group);
      }
    }
    return expanded;
  });

  const isActive = (path: string) => {
    if (path === '/lifecycle/define') {
      return ['/metric/catalog', '/metric/atomic', '/metric/derived', '/metric/dimension', '/metric/tag', '/metric/organization', '/metric/model'].some(p => location.pathname.startsWith(p));
    }
    if (path === '/lifecycle/develop') {
      return ['/datasource', '/ai/semantic-sync', '/ai/schema-mapper', '/ai/metric-parser'].some(p => location.pathname.startsWith(p));
    }
    if (path === '/lifecycle/govern') {
      return ['/metric/standard', '/metric/quality', '/metric/alert', '/metric/approval', '/metric/apply', '/metric/lineage'].some(p => location.pathname.startsWith(p));
    }
    if (path === '/lifecycle/consume') {
      return ['/ask', '/analysis', '/metric/market', '/my-dashboard', '/metric/comparison', '/metric/report'].some(p => location.pathname.startsWith(p));
    }
    if (path === '/infra') {
      return ['/schedule', '/pipeline', '/ai/training', '/ai/models'].some(p => location.pathname.startsWith(p));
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
      label: '指标导航',
      icon: <Compass size={20} />,
    },
    {
      path: '/lifecycle/define',
      label: '① 定义指标',
      icon: <PenTool size={20} />,
      badge: '定义',
      children: [
        { path: '/metric/catalog', label: '指标目录', icon: <FolderTree size={14} /> },
        { path: '/metric/atomic', label: '原始指标', icon: <Atom size={14} /> },
        { path: '/metric/derived', label: '衍生指标', icon: <GitBranch size={14} /> },
        { path: '/metric/dimension', label: '指标维度', icon: <Grid3x3 size={14} /> },
        { path: '/metric/tag', label: '指标标签', icon: <Tags size={14} /> },
        { path: '/metric/organization', label: '组织架构', icon: <Users size={14} /> },
        { path: '/metric/model', label: '指标模型', icon: <Network size={14} /> },
      ],
    },
    {
      path: '/lifecycle/develop',
      label: '② 开发接入',
      icon: <FlaskConical size={20} />,
      badge: '开发',
      children: [
        { path: '/datasource', label: '数据源管理', icon: <Database size={14} /> },
        { path: '/datasource/dynamic', label: '动态数据源', icon: <ArrowLeftRight size={14} /> },
        { path: '/datasource/doris', label: 'Doris管理', icon: <HardDrive size={14} /> },
        { path: '/ai/semantic-sync', label: '语义同步', icon: <RefreshCw size={14} /> },
        { path: '/ai/schema-mapper', label: 'Schema映射', icon: <Table2 size={14} /> },
        { path: '/ai/metric-parser', label: '指标解析', icon: <Sparkles size={14} /> },
      ],
    },
    {
      path: '/lifecycle/govern',
      label: '③ 治理管控',
      icon: <ShieldCheck size={20} />,
      badge: '治理',
      children: [
        { path: '/metric/standard', label: '指标标准', icon: <BookOpen size={14} /> },
        { path: '/metric/quality', label: '质量监控', icon: <Activity size={14} /> },
        { path: '/metric/alert', label: '告警规则', icon: <Bell size={14} /> },
        { path: '/metric/approval', label: '审批管理', icon: <ClipboardCheck size={14} /> },
        { path: '/metric/apply', label: '指标申请', icon: <FileText size={14} /> },
        { path: '/metric/lineage', label: '血缘追踪', icon: <GitCompare size={14} /> },
      ],
    },
    {
      path: '/lifecycle/consume',
      label: '④ 消费分析',
      icon: <TrendingUp size={20} />,
      badge: '消费',
      children: [
        { path: '/ask', label: '智能问数', icon: <Search size={14} /> },
        { path: '/analysis', label: '根因分析', icon: <BarChart3 size={14} /> },
        { path: '/metric/market', label: '指标市场', icon: <Layers size={14} /> },
        { path: '/my-dashboard', label: '我的看板', icon: <LayoutGrid size={14} /> },
        { path: '/metric/comparison', label: '对标分析', icon: <GitCompare size={14} /> },
        { path: '/metric/report', label: '指标报告', icon: <FileText size={14} /> },
      ],
    },
    {
      path: '/infra',
      label: '基础设施',
      icon: <Workflow size={20} />,
      children: [
        { path: '/schedule', label: '任务调度', icon: <Clock size={14} /> },
        { path: '/pipeline', label: '数据管道', icon: <ArrowLeftRight size={14} /> },
        { path: '/schedule/dolphin', label: 'DS集成', icon: <Workflow size={14} /> },
        { path: '/ai/training', label: 'AI训练', icon: <Brain size={14} /> },
        { path: '/ai/models', label: '模型注册', icon: <Brain size={14} /> },
      ],
    },
  ];

  const adminMenuItems: MenuItem[] = [
    {
      path: '/system',
      label: '系统管理',
      icon: <Settings size={20} />,
      children: [
        { path: '/system/users', label: '用户管理', icon: <Users size={14} /> },
        { path: '/system/roles', label: '角色管理', icon: <UserCog size={14} /> },
        { path: '/system/permissions', label: '权限管理', icon: <Lock size={14} /> },
        { path: '/system/data-permission', label: '数据权限', icon: <Lock size={14} /> },
        { path: '/system/user-mapping', label: '用户映射', icon: <UserCog size={14} /> },
        { path: '/system/config', label: '系统配置', icon: <Settings size={14} /> },
        { path: '/system/audit', label: '审计日志', icon: <FileSearch size={14} /> },
        { path: '/system/monitor', label: '系统监控', icon: <Monitor size={14} /> },
        { path: '/dashboard/manage', label: '看板管理', icon: <LayoutGrid size={14} /> },
      ],
    },
  ];

  const canAccessAdminMenu = hasRole('admin');

  const allMenuItems = [...menuItems, ...(canAccessAdminMenu ? adminMenuItems : [])];

  const getStageColor = (path: string) => {
    if (path === '/lifecycle/define') return { bg: 'bg-emerald-500', text: 'text-emerald-400', light: 'bg-emerald-500/10' };
    if (path === '/lifecycle/develop') return { bg: 'bg-blue-500', text: 'text-blue-400', light: 'bg-blue-500/10' };
    if (path === '/lifecycle/govern') return { bg: 'bg-amber-500', text: 'text-amber-400', light: 'bg-amber-500/10' };
    if (path === '/lifecycle/consume') return { bg: 'bg-violet-500', text: 'text-violet-400', light: 'bg-violet-500/10' };
    return null;
  };

  return (
    <aside
      className={`${
        collapsed ? 'w-16' : 'w-64'
      } fixed left-0 top-0 bg-gray-900 text-white transition-all duration-300 flex flex-col h-screen z-40`}
    >
      <div className="h-16 flex items-center justify-center border-b border-gray-700">
        {!collapsed && (
          <MetricLogo size={36} showText variant="dark" />
        )}
        {collapsed && (
          <MetricLogo size={32} variant="dark" />
        )}
      </div>

      <nav className="flex-1 py-3 overflow-y-auto">
        {!collapsed && (
          <div className="px-3 mb-3">
            <div className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-gray-800/60">
              <div className="flex items-center gap-0.5 flex-1">
                <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                <div className="w-4 h-0.5 bg-gray-600"></div>
                <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                <div className="w-4 h-0.5 bg-gray-600"></div>
                <div className="w-2 h-2 rounded-full bg-amber-400"></div>
                <div className="w-4 h-0.5 bg-gray-600"></div>
                <div className="w-2 h-2 rounded-full bg-violet-400"></div>
              </div>
              <span className="text-[10px] text-gray-500">生命周期</span>
            </div>
          </div>
        )}

        <ul className="space-y-0.5 px-2">
          {allMenuItems.map((item) => {
            const hasAccess = !item.permission || hasPermission(item.permission) || hasRole('admin');
            if (!hasAccess) return null;

            const isExpanded = expandedMenus.includes(item.path);
            const stageColor = getStageColor(item.path);
            const isLifecycleItem = item.path.startsWith('/lifecycle/');

            return (
              <li key={item.path}>
                {item.children ? (
                  <button
                    type="button"
                    onClick={() => toggleMenu(item.path)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-left group ${
                      isActive(item.path)
                        ? isLifecycleItem && stageColor
                          ? `${stageColor.light} ${stageColor.text}`
                          : 'bg-primary text-white'
                        : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                    }`}
                  >
                    <span className="flex-shrink-0">{item.icon}</span>
                    {!collapsed && (
                      <>
                        <span className="flex-1 text-sm">{item.label}</span>
                        {isLifecycleItem && stageColor && !isActive(item.path) && (
                          <span className={`w-1.5 h-1.5 rounded-full ${stageColor.bg} opacity-50`}></span>
                        )}
                        <ChevronRight
                          size={14}
                          className={`transition-transform ${isExpanded ? 'rotate-90' : ''} text-gray-500 group-hover:text-gray-300`}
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
                      <span className="flex-1 text-sm">{item.label}</span>
                    )}
                  </NavLink>
                )}

                {!collapsed && item.children && isExpanded && (
                  <ul className="mt-0.5 ml-4 space-y-0.5 border-l border-gray-700/50">
                    {item.children.map((child) => {
                      const canAccessChild = !child.permission || hasPermission(child.permission) || hasRole('admin');
                      if (!canAccessChild) return null;
                      return (
                        <li key={child.path}>
                          <NavLink
                            to={child.path}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-colors ${
                              location.pathname === child.path
                                ? isLifecycleItem && stageColor
                                  ? `${stageColor.light} ${stageColor.text} font-medium`
                                  : 'bg-primary/20 text-primary font-medium'
                                : 'text-gray-400 hover:text-white hover:bg-gray-800'
                            }`}
                          >
                            {child.icon ? (
                              <span className="opacity-60">{child.icon}</span>
                            ) : (
                              <div className="w-1 h-1 bg-current rounded-full opacity-40"></div>
                            )}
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
