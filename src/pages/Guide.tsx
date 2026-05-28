import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import {
  PenTool,
  FlaskConical,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  Circle,
  ChevronRight,
  Compass,
  Layers,
  Atom,
  GitBranch,
  Grid3x3,
  Tags,
  FolderTree,
  Network,
  Users,
  Database,
  HardDrive,
  ArrowLeftRight,
  RefreshCw,
  Table2,
  Sparkles,
  BookOpen,
  Activity,
  Bell,
  ClipboardCheck,
  FileText,
  GitCompare,
  Search,
  BarChart3,
  LayoutGrid,
  Workflow,
  Clock,
  Brain,
  Settings,
  Lightbulb,
  LayoutDashboard,
  Target,
  LineChart,
  UserCog,
} from 'lucide-react';

interface StageAction {
  icon: React.ElementType;
  label: string;
  description: string;
  path: string;
}

interface LifecycleStage {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  borderColor: string;
  iconBg: string;
  dotColor: string;
  goal: string;
  actions: StageAction[];
  nextStage: string;
  nextAction: string;
}

interface PersonaFlow {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  gradientFrom: string;
  gradientTo: string;
  stages: { label: string; path: string }[];
}

export const Guide: React.FC = () => {
  const navigate = useNavigate();
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('guide_completed_steps');
      if (saved) return new Set(JSON.parse(saved));
    } catch { /* ignore */ }
    return new Set<string>();
  });

  const toggleStep = (stepId: string) => {
    const newSet = new Set(completedSteps);
    if (newSet.has(stepId)) newSet.delete(stepId);
    else newSet.add(stepId);
    setCompletedSteps(newSet);
    localStorage.setItem('guide_completed_steps', JSON.stringify([...newSet]));
  };

  const stages: LifecycleStage[] = [
    {
      id: 'define',
      number: 1,
      title: '定义指标',
      subtitle: '明确业务口径，建立指标体系',
      icon: PenTool,
      color: 'text-emerald-700',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      iconBg: 'bg-emerald-100',
      dotColor: 'bg-emerald-400',
      goal: '让每个指标有唯一、清晰的定义，消除口径歧义',
      actions: [
        { icon: FolderTree, label: '指标目录', description: '浏览和搜索全部指标，发现已有定义', path: '/metric/catalog' },
        { icon: Atom, label: '原始指标', description: '创建原子指标，绑定数据源和SQL', path: '/metric/atomic' },
        { icon: GitBranch, label: '衍生指标', description: '定义计算公式，派生新指标', path: '/metric/derived' },
        { icon: Grid3x3, label: '指标维度', description: '定义分析维度（时间/组织/业务域）', path: '/metric/dimension' },
        { icon: Tags, label: '指标标签', description: '分类打标，便于检索和管理', path: '/metric/tag' },
        { icon: Users, label: '组织架构', description: '管理组织层级，绑定指标归属', path: '/metric/organization' },
        { icon: Network, label: '指标模型', description: '可视化指标间关系和流向', path: '/metric/model' },
      ],
      nextStage: '开发接入',
      nextAction: '配置数据源，让指标有数据可查',
    },
    {
      id: 'develop',
      number: 2,
      title: '开发接入',
      subtitle: '连接数据源，让指标有数据支撑',
      icon: FlaskConical,
      color: 'text-blue-700',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      iconBg: 'bg-blue-100',
      dotColor: 'bg-blue-400',
      goal: '让定义好的指标能真正查到数据，从"定义"变成"可用"',
      actions: [
        { icon: Database, label: '数据源管理', description: '连接MySQL/Doris/ClickHouse', path: '/datasource' },
        { icon: ArrowLeftRight, label: '动态数据源', description: '运行时动态切换数据源', path: '/datasource/dynamic' },
        { icon: HardDrive, label: 'Doris管理', description: 'Doris OLAP建表和数据导入', path: '/datasource/doris' },
        { icon: RefreshCw, label: '语义同步', description: '同步指标元数据到SuperSonic', path: '/ai/semantic-sync' },
        { icon: Table2, label: 'Schema映射', description: '中台与SuperSonic字段映射', path: '/ai/schema-mapper' },
        { icon: Sparkles, label: '指标解析', description: 'AI辅助解析指标定义', path: '/ai/metric-parser' },
      ],
      nextStage: '治理管控',
      nextAction: '制定标准、监控质量，保障指标可信',
    },
    {
      id: 'govern',
      number: 3,
      title: '治理管控',
      subtitle: '保障指标质量，确保数据可信',
      icon: ShieldCheck,
      color: 'text-amber-700',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      iconBg: 'bg-amber-100',
      dotColor: 'bg-amber-400',
      goal: '让指标从"可用"变成"可信"，质量可度量、异常可感知',
      actions: [
        { icon: BookOpen, label: '指标标准', description: '制定命名/计算/口径规范', path: '/metric/standard' },
        { icon: Activity, label: '质量监控', description: '配置质量规则，查看检测结果', path: '/metric/quality' },
        { icon: Bell, label: '告警规则', description: '异常自动告警，钉钉/企微推送', path: '/metric/alert' },
        { icon: ClipboardCheck, label: '审批管理', description: '变更审批，多部门一票否决', path: '/metric/approval' },
        { icon: FileText, label: '指标申请', description: '申请使用指标，审批后授权', path: '/metric/apply' },
        { icon: GitCompare, label: '血缘追踪', description: '追踪数据来源和影响范围', path: '/metric/lineage' },
      ],
      nextStage: '消费分析',
      nextAction: '让可信指标真正被业务使用',
    },
    {
      id: 'consume',
      number: 4,
      title: '消费分析',
      subtitle: '让指标真正被业务使用',
      icon: TrendingUp,
      color: 'text-violet-700',
      bgColor: 'bg-violet-50',
      borderColor: 'border-violet-200',
      iconBg: 'bg-violet-100',
      dotColor: 'bg-violet-400',
      goal: '让指标从"可信"变成"有用"，驱动业务决策',
      actions: [
        { icon: Search, label: '智能问数', description: '自然语言查询指标数据', path: '/ask' },
        { icon: BarChart3, label: '根因分析', description: '4层诊断定位异常根因', path: '/analysis' },
        { icon: Layers, label: '指标市场', description: '浏览、申请、评价指标', path: '/metric/market' },
        { icon: LayoutGrid, label: '我的看板', description: '自定义指标监控看板', path: '/my-dashboard' },
        { icon: GitCompare, label: '对标分析', description: '横向/纵向/趋势对比', path: '/metric/comparison' },
        { icon: FileText, label: '指标报告', description: '自动生成日报/周报/月报', path: '/metric/report' },
      ],
      nextStage: '',
      nextAction: '',
    },
  ];

  const personas: PersonaFlow[] = [
    {
      icon: UserCog,
      title: '指标管理员',
      subtitle: '规划指标体系，制定标准，保障质量',
      gradientFrom: 'from-emerald-500',
      gradientTo: 'to-teal-600',
      stages: [
        { label: '定义指标体系', path: '/metric/atomic' },
        { label: '制定指标标准', path: '/metric/standard' },
        { label: '配置质量规则', path: '/metric/quality' },
        { label: '审批变更申请', path: '/metric/approval' },
        { label: '监控告警处理', path: '/metric/alert' },
      ],
    },
    {
      icon: LineChart,
      title: '数据分析师',
      subtitle: '发现指标、智能分析、驱动决策',
      gradientFrom: 'from-blue-500',
      gradientTo: 'to-indigo-600',
      stages: [
        { label: '发现可用指标', path: '/metric/market' },
        { label: '申请使用权限', path: '/metric/apply' },
        { label: '智能问数查询', path: '/ask' },
        { label: '根因分析诊断', path: '/analysis' },
        { label: '生成分析报告', path: '/metric/report' },
      ],
    },
    {
      icon: Target,
      title: '业务决策者',
      subtitle: '关注核心指标，快速响应异常',
      gradientFrom: 'from-amber-500',
      gradientTo: 'to-orange-600',
      stages: [
        { label: '查看核心看板', path: '/dashboard' },
        { label: '接收异常告警', path: '/metric/alert' },
        { label: '对标分析对比', path: '/metric/comparison' },
        { label: '订阅指标报告', path: '/metric/report' },
      ],
    },
  ];

  const getStageProgress = (stageId: string) => {
    const stage = stages.find(s => s.id === stageId);
    if (!stage) return 0;
    const completed = stage.actions.filter(a => completedSteps.has(a.path)).length;
    return Math.round((completed / stage.actions.length) * 100);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="bg-gradient-to-r from-primary/10 via-emerald-50 to-teal-50 rounded-xl p-6 border border-primary/20">
        <div className="flex items-center gap-3 mb-2">
          <Compass size={28} className="text-primary" />
          <h1 className="text-2xl font-bold text-gray-900">指标导航</h1>
        </div>
        <p className="text-gray-600 mb-4">
          围绕指标生命周期，从定义到消费，每一步都有明确的操作和下一步引导
        </p>
        <div className="flex items-center gap-2">
          {stages.map((stage, idx) => (
            <React.Fragment key={stage.id}>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/80 border border-gray-200">
                <div className={`w-2.5 h-2.5 rounded-full ${stage.dotColor}`}></div>
                <span className="text-sm font-medium text-gray-700">{stage.title}</span>
                {getStageProgress(stage.id) === 100 && (
                  <CheckCircle2 size={14} className="text-green-500" />
                )}
              </div>
              {idx < stages.length - 1 && (
                <ArrowRight size={16} className="text-gray-300 flex-shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        {stages.map((stage, stageIdx) => {
          const progress = getStageProgress(stage.id);
          return (
            <div key={stage.id} className="relative">
              <div className={`${stage.bgColor} rounded-xl border ${stage.borderColor} p-6`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 ${stage.iconBg} rounded-lg flex items-center justify-center`}>
                      <stage.icon size={22} className={stage.color} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold ${stage.color} bg-white/80 px-2 py-0.5 rounded`}>
                          第{stage.number}步
                        </span>
                        <h2 className={`text-lg font-bold ${stage.color}`}>{stage.title}</h2>
                      </div>
                      <p className="text-sm text-gray-600 mt-0.5">{stage.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-white/60 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${stage.dotColor}`}
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                    <span className="text-xs text-gray-500 font-mono">{progress}%</span>
                  </div>
                </div>

                <p className="text-sm text-gray-700 mb-4 flex items-center gap-1.5">
                  <Lightbulb size={14} className={stage.color} />
                  <span className="font-medium">目标：</span>{stage.goal}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {stage.actions.map((action) => {
                    const isDone = completedSteps.has(action.path);
                    return (
                      <div
                        key={action.label}
                        className={`bg-white rounded-lg p-3 border transition-all duration-200 cursor-pointer group hover:shadow-md hover:-translate-y-0.5 ${
                          isDone ? 'border-green-200 bg-green-50/50' : 'border-gray-100'
                        }`}
                        onClick={() => {
                          toggleStep(action.path);
                          navigate(action.path);
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 ${stage.iconBg} rounded-lg flex items-center justify-center flex-shrink-0`}>
                            {isDone ? (
                              <CheckCircle2 size={16} className="text-green-500" />
                            ) : (
                              <action.icon size={16} className={stage.color} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium text-gray-900">{action.label}</span>
                              <ChevronRight size={14} className="text-gray-300 group-hover:text-primary transition-colors" />
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5 truncate">{action.description}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {stage.nextStage && (
                  <div className="mt-4 pt-4 border-t border-gray-200/60 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <ArrowRight size={14} />
                      <span>下一步：<strong className="text-gray-700">{stage.nextStage}</strong> — {stage.nextAction}</span>
                    </div>
                    {stageIdx < stages.length - 1 && (
                      <Button
                        size="sm"
                        variant="text"
                        className="!px-0 !py-0"
                        onClick={() => {
                          const nextStage = stages[stageIdx + 1];
                          if (nextStage) navigate(nextStage.actions[0].path);
                        }}
                      >
                        前往 {stage.nextStage} <ArrowRight size={12} className="ml-1" />
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {stageIdx < stages.length - 1 && (
                <div className="flex justify-center -my-1 relative z-10">
                  <div className="w-8 h-8 bg-white rounded-full border-2 border-gray-200 flex items-center justify-center">
                    <ArrowRight size={16} className="text-gray-400" />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">按角色快速入门</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {personas.map((persona) => (
            <div
              key={persona.title}
              className="rounded-xl overflow-hidden border border-gray-200 hover:shadow-lg transition-shadow duration-200"
            >
              <div className={`bg-gradient-to-r ${persona.gradientFrom} ${persona.gradientTo} p-5 text-white`}>
                <div className="flex items-center gap-3 mb-2">
                  <persona.icon size={24} />
                  <h3 className="font-bold text-lg">{persona.title}</h3>
                </div>
                <p className="text-sm text-white/80">{persona.subtitle}</p>
              </div>
              <div className="p-5 bg-white">
                <div className="space-y-2">
                  {persona.stages.map((step, idx) => (
                    <div
                      key={step.label}
                      className="flex items-center gap-3 p-2.5 rounded-lg bg-gray-50 hover:bg-gray-100 cursor-pointer transition-colors group"
                      onClick={() => navigate(step.path)}
                    >
                      <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600 group-hover:bg-primary group-hover:text-white transition-colors flex-shrink-0">
                        {idx + 1}
                      </div>
                      <span className="text-sm font-medium text-gray-700 flex-1">{step.label}</span>
                      <ArrowRight size={14} className="text-gray-300 group-hover:text-primary transition-colors" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Lightbulb size={20} className="text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">核心思想</h3>
              <p className="text-sm text-gray-500">
                JIUYING Metrics 以指标为第一公民 — 定义→开发→治理→消费，每一步都围绕指标服务
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => navigate('/ask')}>
              <Search size={14} className="mr-1" />
              智能问数
            </Button>
            <Button size="sm" onClick={() => navigate('/dashboard')}>
              <LayoutDashboard size={14} className="mr-1" />
              返回工作台
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
