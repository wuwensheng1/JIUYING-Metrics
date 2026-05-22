import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import {
  BookOpen,
  Database,
  RefreshCw,
  ShieldCheck,
  BarChart3,
  Search,
  Gauge,
  LayoutDashboard,
  Layers,
  GitCompare,
  FileText,
  Bell,
  ClipboardCheck,
  Network,
  FolderTree,
  Atom,
  GitBranch,
  Grid3x3,
  Brain,
  Clock,
  Settings,
  ChevronRight,
  CheckCircle2,
  ArrowRight,
  UserCog,
  LineChart,
  AlertTriangle,
  Lightbulb,
  Target,
  Compass,
  Sparkles,
} from 'lucide-react';

interface FlowStep {
  stepId: string;
  icon: React.ElementType;
  title: string;
  description: string;
  path: string;
  completed: boolean;
}

interface FeatureItem {
  icon: React.ElementType;
  name: string;
  description: string;
  path: string;
}

interface FeatureLayer {
  title: string;
  color: string;
  bgColor: string;
  borderColor: string;
  iconBgColor: string;
  features: FeatureItem[];
}

interface ScenarioStep {
  title: string;
  path: string;
}

interface Scenario {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  steps: ScenarioStep[];
  gradientFrom: string;
  gradientTo: string;
}

export const Guide: React.FC = () => {
  const navigate = useNavigate();
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('guide_completed_steps');
      if (saved) return new Set(JSON.parse(saved));
    } catch { /* ignore parse error */ }
    return new Set<string>();
  });

  const flowSteps: FlowStep[] = [
    {
      stepId: 'define_metric',
      icon: BookOpen,
      title: '定义指标',
      description: '创建原子指标和衍生指标，明确业务口径',
      path: '/metric/atomic',
      completed: completedSteps.has('define_metric'),
    },
    {
      stepId: 'config_datasource',
      icon: Database,
      title: '配置数据源',
      description: '连接数据库，配置数据采集规则',
      path: '/datasource',
      completed: completedSteps.has('config_datasource'),
    },
    {
      stepId: 'sync_semantic',
      icon: RefreshCw,
      title: '同步语义层',
      description: '将指标元数据同步至SuperSonic语义层',
      path: '/ai/semantic-sync',
      completed: completedSteps.has('sync_semantic'),
    },
    {
      stepId: 'quality_governance',
      icon: ShieldCheck,
      title: '质量治理',
      description: '配置质量规则，监控数据质量',
      path: '/metric/quality',
      completed: completedSteps.has('quality_governance'),
    },
    {
      stepId: 'consume_analysis',
      icon: BarChart3,
      title: '消费分析',
      description: '智能问数、对标分析、指标报告',
      path: '/ask',
      completed: completedSteps.has('consume_analysis'),
    },
    {
      stepId: 'root_cause',
      icon: Search,
      title: '根因诊断',
      description: '异常检测、维度拆解、根因定位',
      path: '/analysis',
      completed: completedSteps.has('root_cause'),
    },
  ];

  const featureLayers: FeatureLayer[] = [
    {
      title: '指标消费层',
      color: 'text-blue-700',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      iconBgColor: 'bg-blue-100',
      features: [
        { icon: Search, name: '智能问数', description: '自然语言查询指标数据', path: '/ask' },
        { icon: Gauge, name: '根因分析', description: '异常指标智能诊断定位', path: '/analysis' },
        { icon: Layers, name: '指标市场', description: '浏览和订阅已发布指标', path: '/metric/market' },
        { icon: LayoutDashboard, name: '个人看板', description: '自定义指标监控看板', path: '/dashboard' },
      ],
    },
    {
      title: '指标治理层',
      color: 'text-amber-700',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      iconBgColor: 'bg-amber-100',
      features: [
        { icon: BookOpen, name: '指标标准', description: '命名规范和计算口径标准', path: '/metric/standard' },
        { icon: ShieldCheck, name: '质量监控', description: '数据质量规则和检测结果', path: '/metric/quality' },
        { icon: Bell, name: '告警规则', description: '指标异常自动告警通知', path: '/metric/alert' },
        { icon: ClipboardCheck, name: '审批流程', description: '指标变更审批管理', path: '/metric/approval' },
        { icon: Network, name: '血缘追踪', description: '指标数据血缘关系图谱', path: '/metric/catalog' },
      ],
    },
    {
      title: '指标管理层',
      color: 'text-emerald-700',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      iconBgColor: 'bg-emerald-100',
      features: [
        { icon: FolderTree, name: '指标目录', description: '指标分类目录树管理', path: '/metric/catalog' },
        { icon: Atom, name: '原始指标', description: '原子指标定义和SQL配置', path: '/metric/atomic' },
        { icon: GitBranch, name: '衍生指标', description: '派生指标计算公式配置', path: '/metric/derived' },
        { icon: Grid3x3, name: '指标维度', description: '分析维度定义和管理', path: '/metric/dimension' },
        { icon: UserCog, name: '组织架构', description: '组织层级和归属管理', path: '/metric/organization' },
        { icon: Brain, name: '指标模型', description: 'AI模型绑定和训练', path: '/metric/model' },
      ],
    },
    {
      title: '基础支撑层',
      color: 'text-purple-700',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200',
      iconBgColor: 'bg-purple-100',
      features: [
        { icon: Database, name: '数据源管理', description: '数据库连接和配置管理', path: '/datasource' },
        { icon: Clock, name: '任务调度', description: '定时任务和调度管理', path: '/schedule' },
        { icon: Sparkles, name: 'AI平台', description: '模型训练和语义同步', path: '/ai/training' },
        { icon: Settings, name: '系统管理', description: '用户权限和系统配置', path: '/system/users' },
      ],
    },
  ];

  const scenarios: Scenario[] = [
    {
      icon: UserCog,
      title: '我是指标管理员',
      subtitle: '负责指标体系的规划和治理',
      gradientFrom: 'from-emerald-500',
      gradientTo: 'to-teal-600',
      steps: [
        { title: '定义指标', path: '/metric/atomic' },
        { title: '配置规范', path: '/metric/standard' },
        { title: '质量治理', path: '/metric/quality' },
        { title: '发布运行', path: '/metric/approval' },
      ],
    },
    {
      icon: LineChart,
      title: '我是数据分析师',
      subtitle: '通过数据洞察驱动业务决策',
      gradientFrom: 'from-blue-500',
      gradientTo: 'to-indigo-600',
      steps: [
        { title: '发现指标', path: '/metric/market' },
        { title: '智能问数', path: '/ask' },
        { title: '根因分析', path: '/analysis' },
      ],
    },
    {
      icon: Target,
      title: '我是业务决策者',
      subtitle: '关注核心指标和异常告警',
      gradientFrom: 'from-amber-500',
      gradientTo: 'to-orange-600',
      steps: [
        { title: '看板查看', path: '/dashboard' },
        { title: '告警处理', path: '/metric/alert' },
        { title: '报告生成', path: '/metric/report' },
      ],
    },
  ];

  const handleStepClick = (stepId: string) => {
    const newSet = new Set(completedSteps);
    if (newSet.has(stepId)) {
      newSet.delete(stepId);
    } else {
      newSet.add(stepId);
    }
    setCompletedSteps(newSet);
    localStorage.setItem('guide_completed_steps', JSON.stringify([...newSet]));
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="bg-gradient-to-r from-primary/10 via-emerald-50 to-teal-50 rounded-xl p-6 border border-primary/20">
        <div className="flex items-center gap-3 mb-2">
          <Compass size={28} className="text-primary" />
          <h1 className="text-2xl font-bold text-gray-900">功能导航</h1>
        </div>
        <p className="text-gray-600">
          了解指标中台的核心业务流程和功能模块，快速找到您需要的功能入口
        </p>
      </div>

      <Card title="核心业务流程">
        <p className="text-sm text-gray-500 mb-6">
          从指标定义到消费分析，了解指标管理的完整生命周期
        </p>
        <div className="flex items-start gap-2 overflow-x-auto pb-4">
          {flowSteps.map((step, index) => (
            <React.Fragment key={step.title}>
              <div
                className={`flex-shrink-0 w-48 p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer hover:shadow-lg hover:-translate-y-1 ${
                  step.completed
                    ? 'border-green-300 bg-green-50'
                    : 'border-gray-200 bg-white hover:border-primary/50'
                }`}
                onClick={() => handleStepClick(step.stepId)}
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      step.completed ? 'bg-green-100' : 'bg-gray-100'
                    }`}
                  >
                    {step.completed ? (
                      <CheckCircle2 size={20} className="text-green-600" />
                    ) : (
                      <step.icon size={20} className="text-gray-600" />
                    )}
                  </div>
                  <span className="text-xs text-gray-400 font-mono">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h4 className="font-semibold text-gray-900 mb-1">{step.title}</h4>
                <p className="text-xs text-gray-500 mb-3 leading-relaxed">
                  {step.description}
                </p>
                <div className="flex items-center gap-1">
                  {step.completed ? (
                    <Badge status="success" size="sm">已完成</Badge>
                  ) : (
                    <Button size="sm" variant="text" className="!px-0 !py-0 text-xs" onClick={() => navigate(step.path)}>
                      开始 <ArrowRight size={12} className="ml-1" />
                    </Button>
                  )}
                </div>
              </div>
              {index < flowSteps.length - 1 && (
                <div className="flex-shrink-0 flex items-center pt-8">
                  <ChevronRight size={20} className="text-gray-300" />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </Card>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">功能模块矩阵</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {featureLayers.map((layer) => (
            <div
              key={layer.title}
              className={`rounded-xl border ${layer.borderColor} ${layer.bgColor} p-5`}
            >
              <h3 className={`font-bold text-base mb-4 ${layer.color}`}>
                {layer.title}
              </h3>
              <div className="space-y-3">
                {layer.features.map((feature) => (
                  <div
                    key={feature.name}
                    className="bg-white rounded-lg p-3 border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200 cursor-pointer group"
                    onClick={() => navigate(feature.path)}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${layer.iconBgColor}`}
                      >
                        <feature.icon
                          size={16}
                          className={layer.color}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-900">
                            {feature.name}
                          </span>
                          <ChevronRight
                            size={14}
                            className="text-gray-300 group-hover:text-primary transition-colors"
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 truncate">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">快速入门</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {scenarios.map((scenario) => (
            <div
              key={scenario.title}
              className="rounded-xl overflow-hidden border border-gray-200 hover:shadow-lg transition-shadow duration-200"
            >
              <div
                className={`bg-gradient-to-r ${scenario.gradientFrom} ${scenario.gradientTo} p-5 text-white`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <scenario.icon size={24} />
                  <h3 className="font-bold text-lg">{scenario.title}</h3>
                </div>
                <p className="text-sm text-white/80">{scenario.subtitle}</p>
              </div>
              <div className="p-5 bg-white">
                <div className="space-y-3">
                  {scenario.steps.map((step, idx) => (
                    <div
                      key={step.title}
                      className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 cursor-pointer transition-colors group"
                      onClick={() => navigate(step.path)}
                    >
                      <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600 group-hover:bg-primary group-hover:text-white transition-colors">
                        {idx + 1}
                      </div>
                      <span className="text-sm font-medium text-gray-700 flex-1">
                        {step.title}
                      </span>
                      <ArrowRight
                        size={14}
                        className="text-gray-300 group-hover:text-primary transition-colors"
                      />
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
              <h3 className="font-semibold text-gray-900">需要帮助？</h3>
              <p className="text-sm text-gray-500">
                如果您在使用过程中遇到问题，可以随时联系管理员或查阅文档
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
