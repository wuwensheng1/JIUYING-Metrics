import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Star, Edit2, GitBranch, Clock, ShieldCheck, BarChart3,
  TrendingUp, Users, Database, AlertTriangle, Eye, Download, Share2,
  Bell, FileText, ChevronRight, Activity, CheckCircle2, XCircle
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { catalogApi, metricApi, MetricProfileDTO, MetricVersionDTO } from '@/services/metricApi';
import { qualityApi, QualityRuleDTO } from '@/services/qualityApi';
import { alertApi, AlertRecentDTO } from '@/services/alertApi';
import { QueryWidget } from '@/components/common/QueryWidget';
import toast from 'react-hot-toast';

interface VersionDetail extends MetricVersionDTO {
  changeDescription?: string;
  description?: string;
}

type LifecycleStatus = 'planning' | 'developing' | 'testing' | 'published' | 'running' | 'deprecated';

interface MetricProfile {
  id: string;
  code: string;
  name: string;
  alias: string;
  type: 'atomic' | 'derived';
  lifecycle: LifecycleStatus;
  description: string;
  businessDomain: string;
  organization: string;
  timePeriod: string;
  unit: string;
  tags: string[];
  qualityScore: number;
  qualityLevel: 'high' | 'medium' | 'low';
  referenceCount: number;
  viewCount: number;
  subscribeCount: number;
  businessOwner: string;
  technicalOwner: string;
  dataSteward: string;
  department: string;
  createTime: string;
  updateTime: string;
  currentVersion: string;
  sql?: string;
  formula?: string;
  upstreamMetrics: string[];
  downstreamMetrics: string[];
  relatedModels: string[];
  qualityRules: { name: string; status: 'pass' | 'fail' | 'warning' }[];
  recentAlerts: { time: string; level: 'critical' | 'warning' | 'info'; message: string }[];
  consumptionTrend: number[];
  lifecycleHistory: { status: LifecycleStatus; time: string; operator: string }[];
}

const mapProfileDTOToMetricProfile = (dto: MetricProfileDTO): MetricProfile => ({
  id: String(dto.id),
  code: dto.metricCode,
  name: dto.metricName,
  alias: dto.aliasName || '',
  type: (dto.metricType === 'derived' ? 'derived' : 'atomic') as 'atomic' | 'derived',
  lifecycle: dto.lifecycle as LifecycleStatus,
  description: dto.description || '',
  businessDomain: dto.businessDomain,
  organization: dto.organization || '',
  timePeriod: dto.timePeriod || '',
  unit: dto.unit || '',
  tags: dto.tagNames || [],
  qualityScore: dto.qualityScore ?? 0,
  qualityLevel: (dto.dataReliability || 'high') as 'high' | 'medium' | 'low',
  referenceCount: dto.viewCount,
  viewCount: dto.viewCount,
  subscribeCount: dto.subscribeCount,
  businessOwner: dto.businessOwner || '',
  technicalOwner: dto.technicalOwner || '',
  dataSteward: dto.dataSteward || '',
  department: '',
  createTime: dto.createdAt,
  updateTime: dto.updatedAt || '',
  currentVersion: dto.currentVersion || '',
  sql: dto.sqlQuery || undefined,
  formula: dto.sqlCalculate || undefined,
  upstreamMetrics: dto.lineages?.filter(l => l.relationType === 'upstream').map(l => l.metricName) || [],
  downstreamMetrics: dto.lineages?.filter(l => l.relationType === 'downstream').map(l => l.metricName) || [],
  relatedModels: [],
  qualityRules: [],
  recentAlerts: [],
  consumptionTrend: [],
  lifecycleHistory: dto.versions?.map(v => ({
    status: dto.lifecycle as LifecycleStatus,
    time: v.createdAt,
    operator: v.operator,
  })) || [],
});

const lifecycleConfig: Record<LifecycleStatus, { label: string; color: string; bgColor: string }> = {
  planning: { label: '规划中', color: 'text-gray-600', bgColor: 'bg-gray-100' },
  developing: { label: '开发中', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  testing: { label: '测试中', color: 'text-yellow-600', bgColor: 'bg-yellow-100' },
  published: { label: '已发布', color: 'text-purple-600', bgColor: 'bg-purple-100' },
  running: { label: '运行中', color: 'text-emerald-600', bgColor: 'bg-emerald-100' },
  deprecated: { label: '已下线', color: 'text-red-600', bgColor: 'bg-red-100' },
};

export const MetricProfile: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<MetricProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [showVersionCompare, setShowVersionCompare] = useState(false);
  const [selectedVersions, setSelectedVersions] = useState<VersionDetail[]>([]);
  const [versions, setVersions] = useState<VersionDetail[]>([]);
  const [consumptionScenes, setConsumptionScenes] = useState<{ scene: string; count: number; percent: number; link: string }[]>([]);

  const fetchMetricDetail = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await catalogApi.getProfile(Number(id));
      const mapped = mapProfileDTOToMetricProfile(data);

      const [rulesRes, alertsRes, trendRes, versionsRes] = await Promise.allSettled([
        qualityApi.getRulesByMetric(Number(id)),
        alertApi.getRecent({ metricCode: data.metricCode, limit: 5 }),
        metricApi.getTrend(Number(id)),
        metricApi.getVersions(Number(id)),
      ]);

      if (rulesRes.status === 'fulfilled') {
        const rulesData = rulesRes.value as { records: QualityRuleDTO[] };
        mapped.qualityRules = (rulesData.records || []).map((r) => ({
          name: r.ruleName || r.ruleName,
          status: r.status === 'pass' ? 'pass' : r.status === 'warning' ? 'warning' : 'fail',
        }));
      }

      if (alertsRes.status === 'fulfilled') {
        mapped.recentAlerts = ((alertsRes.value as AlertRecentDTO[]) || []).map((a) => ({
          time: a.alertTime,
          level: a.level === 'critical' ? 'critical' as const : a.level === 'warning' ? 'warning' as const : 'info' as const,
          message: a.ruleName,
        }));
      }

      if (trendRes.status === 'fulfilled') {
        mapped.consumptionTrend = trendRes.value as number[];
      }

      if (versionsRes.status === 'fulfilled') {
        const versionsData = versionsRes.value as { versions: VersionDetail[]; currentVersion: string };
        setVersions(versionsData.versions || []);
      }

      if (data.consumption) {
        const c = data.consumption;
        const total = c.viewCount + c.subscribeCount + c.apiCallCount + c.reportCount;
        const scenes: { scene: string; count: number; percent: number; link: string }[] = [];
        if (c.apiCallCount > 0) scenes.push({ scene: 'API调用', count: c.apiCallCount, percent: total > 0 ? Math.round((c.apiCallCount / total) * 100) : 0, link: '' });
        if (c.reportCount > 0) scenes.push({ scene: '指标报告', count: c.reportCount, percent: total > 0 ? Math.round((c.reportCount / total) * 100) : 0, link: '' });
        if (c.viewCount > 0) scenes.push({ scene: '智能问数', count: c.viewCount, percent: total > 0 ? Math.round((c.viewCount / total) * 100) : 0, link: '/ask' });
        if (c.subscribeCount > 0) scenes.push({ scene: '看板展示', count: c.subscribeCount, percent: total > 0 ? Math.round((c.subscribeCount / total) * 100) : 0, link: '' });
        setConsumptionScenes(scenes);
      }

      setProfile(mapped);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '获取指标画像失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetricDetail();
  }, [id]);

  if (loading || !profile) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <div className="text-gray-400">加载中...</div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: '概览', icon: <Eye size={16} /> },
    { id: 'lineage', label: '血缘', icon: <GitBranch size={16} /> },
    { id: 'quality', label: '质量', icon: <ShieldCheck size={16} /> },
    { id: 'version', label: '版本', icon: <Clock size={16} /> },
    { id: 'consumption', label: '消费', icon: <BarChart3 size={16} /> },
  ];

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">基本信息</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500">指标编码</label>
                <p className="font-mono text-sm text-gray-900">{profile.code}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">指标类型</label>
                <p>{profile.type === 'atomic' ? <Badge status="info">原始指标</Badge> : <Badge status="default">衍生指标</Badge>}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">业务域</label>
                <p className="text-sm text-gray-900">{profile.businessDomain}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">组织维度</label>
                <p className="text-sm text-gray-900">{profile.organization}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">时间周期</label>
                <p className="text-sm text-gray-900">{profile.timePeriod}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">计量单位</label>
                <p className="text-sm text-gray-900">{profile.unit}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">别名</label>
                <p className="text-sm text-gray-900">{profile.alias}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">当前版本</label>
                <p className="text-sm text-gray-900 font-mono">{profile.currentVersion}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">指标描述</h3>
            <p className="text-sm text-gray-600 leading-relaxed">{profile.description}</p>
          </div>

          {profile.type === 'atomic' && profile.sql && (
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">数据SQL</h3>
              <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm font-mono overflow-x-auto">
                {profile.sql}
              </pre>
            </div>
          )}

          {profile.type === 'derived' && profile.formula && (
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">计算公式</h3>
              <div className="bg-blue-50 p-4 rounded-lg font-mono text-sm text-blue-800">
                {profile.formula}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">生命周期</h3>
            <div className="space-y-3">
              {(profile.lifecycleHistory || []).map((item, idx) => {
                const config = lifecycleConfig[item.status] || { bgColor: 'bg-gray-100', color: 'text-gray-600', label: item.status || '未知' };
                const isCurrent = item.status === profile.lifecycle;
                return (
                  <div key={idx} className="flex items-start gap-3">
                    <div className={`w-3 h-3 rounded-full mt-1 flex-shrink-0 ${isCurrent ? 'bg-emerald-500 ring-2 ring-emerald-200' : 'bg-gray-300'}`} />
                    <div>
                      <span className={`text-xs px-2 py-0.5 rounded ${config.bgColor} ${config.color}`}>
                        {config.label}
                      </span>
                      <div className="text-xs text-gray-400 mt-1">{item.time} · {item.operator}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">责任人</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <Users size={14} className="text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{profile.businessOwner}</p>
                  <p className="text-xs text-gray-500">业务责任人</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                  <Database size={14} className="text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{profile.technicalOwner}</p>
                  <p className="text-xs text-gray-500">技术责任人</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                  <ShieldCheck size={14} className="text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{profile.dataSteward}</p>
                  <p className="text-xs text-gray-500">数据管家</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">标签</h3>
            <div className="flex flex-wrap gap-2">
              {(profile.tags || []).map(tag => (
                <span key={tag} className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-sm">{tag}</span>
              ))}
            </div>
          </div>

          <QueryWidget
            metricName={profile.name}
            metricCode={profile.code}
            businessDomain={profile.businessDomain}
          />

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">快捷操作</h3>
            <div className="space-y-2">
              <button onClick={() => navigate('/metric/comparison')} className="w-full flex items-center gap-3 p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">
                <BarChart3 size={16} className="text-blue-600" />
                <span className="text-sm font-medium text-blue-800">对标分析</span>
                <ChevronRight size={16} className="text-blue-400 ml-auto" />
              </button>
              <button onClick={() => navigate('/metric/alert')} className="w-full flex items-center gap-3 p-3 bg-yellow-50 rounded-lg hover:bg-yellow-100 transition-colors">
                <Bell size={16} className="text-yellow-600" />
                <span className="text-sm font-medium text-yellow-800">配置告警</span>
                <ChevronRight size={16} className="text-yellow-400 ml-auto" />
              </button>
              <button onClick={() => navigate('/metric/report')} className="w-full flex items-center gap-3 p-3 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors">
                <FileText size={16} className="text-purple-600" />
                <span className="text-sm font-medium text-purple-800">查看报告</span>
                <ChevronRight size={16} className="text-purple-400 ml-auto" />
              </button>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-700">最近告警</h3>
              <button onClick={() => navigate('/metric/alert')} className="text-sm text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
                查看全部告警 <ChevronRight size={14} />
              </button>
            </div>
            {(profile.recentAlerts || []).length > 0 ? (
              <div className="space-y-2">
                {(profile.recentAlerts || []).map((alert, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <AlertTriangle size={14} className={alert.level === 'critical' ? 'text-red-500' : alert.level === 'warning' ? 'text-yellow-500' : 'text-blue-500'} />
                    <div>
                      <p className="text-xs text-gray-700">{alert.message}</p>
                      <p className="text-xs text-gray-400">{alert.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">暂无告警</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderLineage = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <TrendingUp size={16} className="text-blue-500" /> 上游依赖
          </h3>
          <div className="space-y-2">
            {(profile.upstreamMetrics || []).map(m => (
              <div key={m} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors" onClick={() => navigate('/metric/lineage')}>
                <span className="text-sm font-medium text-blue-800">{m}</span>
                <ChevronRight size={16} className="text-blue-400" />
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <TrendingUp size={16} className="text-emerald-500" /> 下游影响
          </h3>
          <div className="space-y-2">
            {(profile.downstreamMetrics || []).map(m => (
              <div key={m} className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg cursor-pointer hover:bg-emerald-100 transition-colors" onClick={() => navigate('/metric/lineage')}>
                <span className="text-sm font-medium text-emerald-800">{m}</span>
                <ChevronRight size={16} className="text-emerald-400" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <Activity size={16} className="text-purple-500" /> 关联AI模型
        </h3>
        <div className="space-y-2">
          {(profile.relatedModels || []).map(m => (
            <div key={m} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
              <span className="text-sm font-medium text-purple-800">{m}</span>
              <Badge status="info">查看</Badge>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">影响范围</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">{(profile.downstreamMetrics || []).length}</p>
            <p className="text-sm text-gray-500">下游指标</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">{(profile.relatedModels || []).length}</p>
            <p className="text-sm text-gray-500">关联模型</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">{profile.referenceCount}</p>
            <p className="text-sm text-gray-500">引用次数</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderQuality = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
          <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full ${
            profile.qualityLevel === 'high' ? 'bg-emerald-100' : profile.qualityLevel === 'medium' ? 'bg-yellow-100' : 'bg-red-100'
          }`}>
            <span className={`text-3xl font-bold ${
              profile.qualityLevel === 'high' ? 'text-emerald-600' : profile.qualityLevel === 'medium' ? 'text-yellow-600' : 'text-red-600'
            }`}>{profile.qualityScore}</span>
          </div>
          <p className="mt-3 text-sm font-medium text-gray-900">综合质量评分</p>
          <Badge status={profile.qualityLevel === 'high' ? 'success' : profile.qualityLevel === 'medium' ? 'warning' : 'error'} className="mt-2">
            {profile.qualityLevel === 'high' ? '高可信' : profile.qualityLevel === 'medium' ? '中可信' : '低可信'}
          </Badge>
        </div>

        <div className="md:col-span-2 bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">质量规则检测结果</h3>
          <div className="space-y-3">
            {(profile.qualityRules || []).map((rule, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                <div className="flex items-center gap-3">
                  {rule.status === 'pass' ? (
                    <CheckCircle2 size={18} className="text-emerald-500" />
                  ) : rule.status === 'warning' ? (
                    <AlertTriangle size={18} className="text-yellow-500" />
                  ) : (
                    <XCircle size={18} className="text-red-500" />
                  )}
                  <span className="text-sm text-gray-700">{rule.name}</span>
                </div>
                <Badge status={rule.status === 'pass' ? 'success' : rule.status === 'warning' ? 'warning' : 'error'}>
                  {rule.status === 'pass' ? '通过' : rule.status === 'warning' ? '警告' : '异常'}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderVersion = () => (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700">版本历史</h3>
          <Button variant="secondary" size="sm" onClick={() => { if (versions.length >= 2) { setSelectedVersions([]); setShowVersionCompare(true); } else { toast('至少需要2个版本才能对比'); } }}>对比版本</Button>
        </div>
        <div className="space-y-4">
          {versions.length === 0 ? (
            <div className="text-center py-8 text-gray-400">暂无版本记录</div>
          ) : (
          versions.map((v, idx) => (
            <div key={idx} className={`flex items-start gap-4 p-4 rounded-lg ${v.isCurrent ? 'bg-emerald-50 border border-emerald-200' : 'bg-gray-50'}`}>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${v.isCurrent ? 'bg-emerald-500 text-white' : 'bg-gray-200 text-gray-500'}`}>
                <FileText size={18} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-medium text-gray-900">{v.version}</span>
                  {v.isCurrent && <Badge status="success">当前版本</Badge>}
                </div>
                <p className="text-sm text-gray-600 mt-1">{v.comment || v.operation}</p>
                <p className="text-xs text-gray-400 mt-1">{v.createdAt} · {(typeof v.operator === 'object' ? v.operator?.name : v.operator) || ''}</p>
              </div>
              {!v.isCurrent && (
                <Button variant="text" size="sm" onClick={() => { metricApi.rollback(Number(profile.id), v.version).then(() => { toast.success('回滚成功'); fetchMetricDetail(); }).catch(() => toast.error('回滚失败')); }}>回滚</Button>
              )}
            </div>
          ))
          )}
        </div>
      </div>
    </div>
  );

  const renderConsumption = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
          <Eye size={24} className="mx-auto text-blue-500 mb-2" />
          <p className="text-2xl font-bold text-gray-900">{profile.viewCount}</p>
          <p className="text-sm text-gray-500">查看次数</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
          <Share2 size={24} className="mx-auto text-emerald-500 mb-2" />
          <p className="text-2xl font-bold text-gray-900">{profile.referenceCount}</p>
          <p className="text-sm text-gray-500">引用次数</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
          <Bell size={24} className="mx-auto text-purple-500 mb-2" />
          <p className="text-2xl font-bold text-gray-900">{profile.subscribeCount}</p>
          <p className="text-sm text-gray-500">订阅人数</p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">近7天消费趋势</h3>
        <div className="flex items-end gap-3 h-40">
          {(profile.consumptionTrend || []).map((val, idx) => {
            const maxVal = Math.max(...(profile.consumptionTrend || [0]));
            const height = (val / maxVal) * 100;
            const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs text-gray-500">{val}</span>
                <div
                  className="w-full bg-emerald-400 rounded-t-md transition-all"
                  style={{ height: `${height}%` }}
                />
                <span className="text-xs text-gray-400">{days[idx]}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">主要消费场景</h3>
        <div className="space-y-2">
          {consumptionScenes.length === 0 ? (
            <p className="text-sm text-gray-400">暂无消费数据</p>
          ) : (
          consumptionScenes.map((item, idx) => (
            <div key={idx} className={`flex items-center gap-3 ${item.link ? 'cursor-pointer' : ''}`} onClick={() => item.link && navigate(item.link)}>
              <span className={`text-sm w-20 ${item.link ? 'text-emerald-600 hover:text-emerald-700' : 'text-gray-700'}`}>{item.scene}</span>
              <div className="flex-1 bg-gray-100 rounded-full h-2">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${item.percent}%` }} />
              </div>
              <span className="text-sm text-gray-500 w-16 text-right">{item.count}次</span>
            </div>
          ))
          )}
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'overview': return renderOverview();
      case 'lineage': return renderLineage();
      case 'quality': return renderQuality();
      case 'version': return renderVersion();
      case 'consumption': return renderConsumption();
      default: return null;
    }
  };

  const lc = lifecycleConfig[profile.lifecycle] || { bgColor: 'bg-gray-100', color: 'text-gray-600', label: profile.lifecycle || '未知' };

  return (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={20} className="text-gray-600" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{profile.name}</h1>
            <Badge status={profile.type === 'atomic' ? 'info' : 'default'}>
              {profile.type === 'atomic' ? '原始指标' : '衍生指标'}
            </Badge>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${lc.bgColor} ${lc.color}`}>
              {lc.label}
            </span>
          </div>
          <p className="text-sm text-gray-500 font-mono mt-1">{profile.code} · {profile.businessDomain} · {profile.timePeriod}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={isSubscribed ? 'primary' : 'secondary'}
            size="sm"
            onClick={async () => {
              try {
                if (isSubscribed) {
                  await catalogApi.unsubscribe(Number(id));
                  toast.success('已取消订阅');
                } else {
                  await catalogApi.subscribe(Number(id));
                  toast.success('订阅成功');
                }
                setIsSubscribed(!isSubscribed);
              } catch {
                toast.error('操作失败');
              }
            }}
          >
            <Bell size={16} className="mr-1" />
            {isSubscribed ? '已订阅' : '订阅'}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => { const data = JSON.stringify(profile, null, 2); const blob = new Blob([data], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `metric-${profile.code}.json`; a.click(); URL.revokeObjectURL(url); toast.success('导出成功'); }}>
            <Download size={16} className="mr-1" />
            导出
          </Button>
          <Button size="sm" onClick={() => navigate('/metric/catalog')}>
            <Edit2 size={16} className="mr-1" />
            编辑
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-emerald-500 text-emerald-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
        <div className="p-6">
          {renderContent()}
        </div>
      </div>

      <Modal
        open={showVersionCompare}
        onClose={() => setShowVersionCompare(false)}
        title="版本对比"
        size="lg"
      >
        <div className="space-y-4">
          <div className="text-sm text-gray-500 mb-2">选择两个版本进行对比：</div>
          <div className="grid grid-cols-2 gap-4">
            {versions.length >= 2 && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">版本 A</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    value={selectedVersions[0]?.version || ''}
                    onChange={(e) => {
                      const v = versions.find(vv => vv.version === e.target.value);
                      if (v) setSelectedVersions([v, selectedVersions[1] || versions[1]]);
                    }}
                  >
                    {versions.map(v => (
                      <option key={v.version} value={v.version}>{v.version}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">版本 B</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    value={selectedVersions[1]?.version || ''}
                    onChange={(e) => {
                      const v = versions.find(vv => vv.version === e.target.value);
                      if (v) setSelectedVersions([selectedVersions[0] || versions[0], v]);
                    }}
                  >
                    {versions.map(v => (
                      <option key={v.version} value={v.version}>{v.version}</option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>
          {selectedVersions.length === 2 && (
            <div className="grid grid-cols-2 gap-4 mt-4">
              {selectedVersions.map((v, idx) => (
                <div key={idx} className="p-4 bg-gray-50 rounded-lg border">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono font-medium text-gray-900">{v.version}</span>
                    <span className="text-xs text-gray-500">{v.createdAt}</span>
                  </div>
                  <p className="text-sm text-gray-600">{v.changeDescription || v.description || '无描述'}</p>
                  <p className="text-xs text-gray-400 mt-1">操作人: {v.operator?.name || '-'}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setShowVersionCompare(false)}>
            关闭
          </Button>
        </div>
      </Modal>
    </div>
  );
};
