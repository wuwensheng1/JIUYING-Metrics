import React, { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Table } from '@/components/common/Table';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Send,
  Code,
  Sparkles,
  Plus,
  Save,
  BarChart3,
  Bell,
  TrendingUp,
  MessageCircle,
  CheckCircle,
  Loader2,
  AlertCircle,
  RefreshCw,
  Trash2,
  Lightbulb,
  ThumbsUp,
  ThumbsDown,
  Shield,
  Search,
  Link2,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ChartRenderer, ChartTypeSelector, ChartType } from '@/components/common/Charts';
import { useMessageStore } from '@/stores/messageStore';
import { aiApi, Nl2SqlResponse, ParseInfo, AgentInfo, DiagnosisResult } from '@/services/aiApi';
import { dashboardApi } from '@/services/dashboardApi';
import { pushService } from '@/services/pushService';
import { SuggestInput } from '@/components/common/SuggestInput';

interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: string;
  response?: Nl2SqlResponse;
}

interface Conversation {
  id: string;
  chatId?: number;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
}

interface QueryHistory {
  id: number;
  question: string;
  sql: string;
  createdAt: string;
  result?: Record<string, unknown>;
}

interface SavedChart {
  id: string;
  question: string;
  sql: string;
  chartType: ChartType;
  data: Record<string, unknown>;
  createdAt: string;
  linkedFilters?: string[];
}

interface StepItem {
  step: string;
  status: string;
  detail?: string;
  icon: string;
}

interface SqlInfo {
  sql: string;
  confidence: number;
  explanation: string;
  executionTime: number;
}

interface QueryResultData {
  columns: string[];
  rows: Record<string, unknown>[];
  total: number;
  executionTime: number;
}

const DiagnosisCard: React.FC<{
  diagnosis: DiagnosisResult;
  onFollowUp: (q: string) => void;
}> = ({ diagnosis, onFollowUp }) => {
  const [expandedLayers, setExpandedLayers] = useState<Record<string, boolean>>({
    anomaly: true,
    rootCause: true,
    correlation: true,
    recommendation: true,
  });
  const [feedbackGiven, setFeedbackGiven] = useState<'helpful' | 'unhelpful' | null>(null);

  const toggleLayer = (layer: string) => {
    setExpandedLayers(prev => ({ ...prev, [layer]: !prev[layer] }));
  };

  const handleFeedback = async (helpful: boolean) => {
    if (!diagnosis.recordId || diagnosis.recordId < 0) {
      toast.error('无法提交反馈');
      return;
    }
    try {
      await aiApi.submitDiagnosisFeedback({
        recordId: diagnosis.recordId!,
        helpful,
      });
      setFeedbackGiven(helpful ? 'helpful' : 'unhelpful');
      toast.success('感谢您的反馈');
    } catch {
      toast.error('反馈提交失败');
    }
  };

  const { anomaly, rootCause, correlation, recommendation } = diagnosis;

  return (
    <div className="space-y-3">
      <div className="border border-amber-200 rounded-lg overflow-hidden bg-gradient-to-br from-amber-50 to-orange-50">
        <div className="px-4 py-3 bg-amber-100/60 border-b border-amber-200 flex items-center gap-2">
          <Search size={18} className="text-amber-700" />
          <span className="font-semibold text-amber-900">根因诊断报告</span>
          {anomaly?.anomaly && (
            <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
              {anomaly.type === 'spike' ? '↑ 上升异常' : '↓ 下降异常'}
            </span>
          )}
        </div>

        <div className="divide-y divide-amber-100">
          <div>
            <button
              onClick={() => toggleLayer('anomaly')}
              className="w-full px-4 py-3 flex items-center gap-2 hover:bg-amber-50/50 transition-colors"
            >
              {expandedLayers.anomaly ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              <Shield size={16} className="text-blue-600" />
              <span className="font-medium text-sm text-gray-800">① 异常确认</span>
              <span className="ml-auto text-xs text-gray-500">
                {anomaly?.anomaly ? `显著性 ${anomaly.significance?.toFixed(1)}σ` : '未检测到异常'}
              </span>
            </button>
            {expandedLayers.anomaly && anomaly && (
              <div className="px-4 pb-3 pl-10">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-500">当前值：</span>
                    <span className="font-medium">{anomaly.current?.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">基线值：</span>
                    <span className="font-medium">{anomaly.baseline?.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">变化率：</span>
                    <span className={`font-medium ${(anomaly.changeRate ?? 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      {((anomaly.changeRate ?? 0) * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">置信度：</span>
                    <span className="font-medium">{((anomaly.confidence ?? 0) * 100).toFixed(0)}%</span>
                  </div>
                  <div>
                    <span className="text-gray-500">策略：</span>
                    <span className="font-medium">{anomaly.strategy}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">数据点：</span>
                    <span className="font-medium">{anomaly.dataPoints}天</span>
                  </div>
                </div>
                {anomaly.meanReversion && (
                  <div className="mt-2 text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded">
                    ⚠️ 检测到均值回归现象
                  </div>
                )}
                {anomaly.warning && (
                  <div className="mt-2 text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded">
                    ⚠️ {anomaly.warning}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <button
              onClick={() => toggleLayer('rootCause')}
              className="w-full px-4 py-3 flex items-center gap-2 hover:bg-amber-50/50 transition-colors"
            >
              {expandedLayers.rootCause ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              <Search size={16} className="text-purple-600" />
              <span className="font-medium text-sm text-gray-800">② 根因定位</span>
              <span className="ml-auto text-xs text-gray-500">
                {rootCause ? `PS=${rootCause.ps?.toFixed(2)}` : '—'}
              </span>
            </button>
            {expandedLayers.rootCause && rootCause && (
              <div className="px-4 pb-3 pl-10 space-y-3">
                <div className="text-sm">
                  <span className="text-gray-500">定位结果：</span>
                  <span className="font-semibold text-purple-800">{rootCause.rootCause}</span>
                  <span className="ml-2 text-xs text-gray-400">
                    ({rootCause.strategy === 'mcts' ? 'MCTS搜索' : rootCause.strategy === 'exhaustive' ? '穷举搜索' : rootCause.strategy})
                  </span>
                </div>

                {rootCause.singleDimensions && rootCause.singleDimensions.length > 0 && (
                  <div>
                    <div className="text-xs text-gray-500 mb-1">维度贡献度（瀑布图）</div>
                    <div className="space-y-1">
                      {rootCause.singleDimensions.map((dim, di) => (
                        <div key={di}>
                          <div className="text-xs font-medium text-gray-600 mb-0.5">{dim.dimension}</div>
                          {dim.values.slice(0, 5).map((v, vi) => {
                            const maxAbs = Math.max(...dim.values.map(d => Math.abs(d.excessContribution)));
                            const width = maxAbs > 0 ? Math.abs(v.excessContribution) / maxAbs * 100 : 0;
                            return (
                              <div key={vi} className="flex items-center gap-2 text-xs mb-0.5">
                                <span className="w-20 truncate text-gray-600">{v.value}</span>
                                <div className="flex-1 h-4 bg-gray-100 rounded overflow-hidden relative">
                                  <div
                                    className={`h-full rounded ${v.excessContribution > 0 ? 'bg-red-400' : 'bg-emerald-400'}`}
                                    style={{ width: `${Math.max(width, 2)}%` }}
                                  />
                                </div>
                                <span className={`w-16 text-right ${v.excessContribution > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                                  {((v.excessContribution ?? 0) * 100).toFixed(1)}%
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {rootCause.candidates && rootCause.candidates.length > 0 && (
                  <div>
                    <div className="text-xs text-gray-500 mb-1">候选根因 TOP{Math.min(rootCause.candidates.length, 5)}</div>
                    <div className="space-y-1">
                      {rootCause.candidates.slice(0, 5).map((c, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold ${i === 0 ? 'bg-purple-600' : 'bg-gray-400'}`}>
                            {i + 1}
                          </span>
                          <span className="flex-1 truncate">{c.combo}</span>
                          <span className="text-purple-600 font-medium">PS={c.ps?.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {rootCause.mctsStats && (
                  <div className="text-xs text-gray-400">
                    MCTS: {rootCause.mctsStats.iterations}次迭代, {rootCause.mctsStats.candidatesEvaluated}个候选, {rootCause.mctsStats.converged ? '已收敛' : '未收敛'}
                  </div>
                )}

                {rootCause.warning && (
                  <div className="text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded">
                    ⚠️ {rootCause.warning}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <button
              onClick={() => toggleLayer('correlation')}
              className="w-full px-4 py-3 flex items-center gap-2 hover:bg-amber-50/50 transition-colors"
            >
              {expandedLayers.correlation ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              <Link2 size={16} className="text-teal-600" />
              <span className="font-medium text-sm text-gray-800">③ 跨指标关联</span>
              <span className="ml-auto text-xs text-gray-500">
                {correlation ? `${correlation.relatedMetrics?.length || 0}个关联` : '—'}
              </span>
            </button>
            {expandedLayers.correlation && correlation && (
              <div className="px-4 pb-3 pl-10 space-y-3">
                {correlation.relatedMetrics && correlation.relatedMetrics.length > 0 && (
                  <div>
                    <div className="text-xs text-gray-500 mb-1">同期关联指标</div>
                    <div className="space-y-1">
                      {correlation.relatedMetrics.map((rm, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs p-1.5 bg-white/60 rounded">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                            rm.direction === 'up' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            {rm.direction === 'up' ? '↑' : '↓'}
                          </span>
                          <span className="font-medium">{rm.metricName}</span>
                          <span className="text-gray-500">{(Math.abs(rm.changeRate ?? 0) * 100).toFixed(1)}%</span>
                          <span className="ml-auto text-gray-400">关联度={rm.correlationStrength?.toFixed(2)}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                            rm.plausibility === 'high' ? 'bg-green-100 text-green-700' :
                            rm.plausibility === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-gray-100 text-gray-600'
                          }`}>
                            {rm.plausibility === 'high' ? '高合理性' : rm.plausibility === 'medium' ? '中合理性' : '低合理性'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {correlation.laggedCorrelations && correlation.laggedCorrelations.length > 0 && (
                  <div>
                    <div className="text-xs text-gray-500 mb-1">
                      <Clock size={12} className="inline mr-1" />
                      时滞关联（±3天窗口）
                    </div>
                    <div className="space-y-1">
                      {correlation.laggedCorrelations.map((lc, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs p-1.5 bg-blue-50/60 rounded border border-blue-100">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-700">
                            {lc.lagDays}天前
                          </span>
                          <span className="font-medium">{lc.metricName}</span>
                          <span className={`text-[10px] ${lc.direction === 'same' ? 'text-blue-600' : 'text-orange-600'}`}>
                            {lc.direction === 'same' ? '同向' : '反向'}
                          </span>
                          <span className="text-gray-500">r={lc.correlation?.toFixed(2)}</span>
                          <span className="ml-auto text-gray-400 text-[10px]">{lc.interpretation}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {correlation.externalFactorHint && (
                  <div className="text-xs text-orange-700 bg-orange-50 px-2 py-1.5 rounded border border-orange-200">
                    🔍 未找到显著的维度归因或跨指标关联，可能由外部因素导致（政策变化/市场波动/数据异常/业务操作）
                  </div>
                )}

                {correlation.hypothesis && (
                  <div className="text-xs text-gray-600 bg-white/40 px-2 py-1.5 rounded">
                    💡 {correlation.hypothesis}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <button
              onClick={() => toggleLayer('recommendation')}
              className="w-full px-4 py-3 flex items-center gap-2 hover:bg-amber-50/50 transition-colors"
            >
              {expandedLayers.recommendation ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              <Zap size={16} className="text-orange-600" />
              <span className="font-medium text-sm text-gray-800">④ 行动建议</span>
              <span className="ml-auto text-xs text-gray-500">
                {recommendation ? `${recommendation.recommendations?.length || 0}条` : '—'}
              </span>
            </button>
            {expandedLayers.recommendation && recommendation && (
              <div className="px-4 pb-3 pl-10 space-y-2">
                {recommendation.recommendations?.map((rec, i) => (
                  <div key={i} className="p-2 bg-white/60 rounded border border-gray-100">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        rec.priority === '紧急' ? 'bg-red-100 text-red-700' :
                        rec.priority === '重要' ? 'bg-amber-100 text-amber-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {rec.priority}
                      </span>
                      <span className="text-sm font-medium text-gray-800">{rec.action}</span>
                    </div>
                    <div className="text-xs text-gray-500">
                      依据：{rec.evidence}
                      {rec.responsibleTeam && <span className="ml-2">| 负责：{rec.responsibleTeam}</span>}
                      {rec.speculative && <span className="ml-2 text-orange-500">⚠️ 推测性建议</span>}
                    </div>
                  </div>
                ))}
                <div className="text-[10px] text-gray-400 mt-1">
                  建议由{recommendation.generatedBy === 'llm' ? '大模型' : '规则模板'}生成
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-2.5 bg-amber-50/40 border-t border-amber-100 flex items-center justify-between">
          <span className="text-[10px] text-gray-400">
            ⚠️ {diagnosis.disclaimer}
          </span>
          <div className="flex items-center gap-1">
            {feedbackGiven === null ? (
              <>
                <span className="text-[10px] text-gray-400 mr-1">诊断有帮助？</span>
                <button
                  onClick={() => handleFeedback(true)}
                  className="p-1 hover:bg-green-50 rounded transition-colors"
                  title="有帮助"
                >
                  <ThumbsUp size={14} className="text-gray-400 hover:text-green-600" />
                </button>
                <button
                  onClick={() => handleFeedback(false)}
                  className="p-1 hover:bg-red-50 rounded transition-colors"
                  title="没帮助"
                >
                  <ThumbsDown size={14} className="text-gray-400 hover:text-red-600" />
                </button>
              </>
            ) : (
              <span className="text-[10px] text-gray-500">
                {feedbackGiven === 'helpful' ? '👍 感谢反馈' : '📝 已记录，将持续改进'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const Ask: React.FC = () => {
  const { addPushRule } = useMessageStore();

  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState<StepItem[]>([]);
  const [sql, setSql] = useState<SqlInfo | null>(null);
  const [result, setResult] = useState<QueryResultData | null>(null);
  const [interpretation, setInterpretation] = useState('');

  const [question, setQuestion] = useState('');
  const [showSql, setShowSql] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const saved = localStorage.getItem('ask-conversations');
    return saved ? JSON.parse(saved) : [];
  });
  const [activeConvId, setActiveConvId] = useState<string>(() => {
    return localStorage.getItem('ask-active-conv') || '';
  });
  const [chartType, setChartType] = useState<ChartType>('table');
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pushConfigOpen, setPushConfigOpen] = useState(false);
  const [pushForm, setPushForm] = useState({
    field: '',
    operator: 'gt' as 'gt' | 'lt' | 'eq' | 'gte' | 'lte' | 'neq',
    value: '',
  });
  const [recommendedQuestions, setRecommendedQuestions] = useState<string[]>([]);
  const [parseOptions, setParseOptions] = useState<ParseInfo[]>([]);
  const [selectedParseId, setSelectedParseId] = useState<number | null>(null);
  const [currentQueryId, setCurrentQueryId] = useState<number | null>(null);
  const [currentChatId, setCurrentChatId] = useState<number | null>(null);
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<number | undefined>(undefined);
  const [currentDiagnosis, setCurrentDiagnosis] = useState<DiagnosisResult | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeConv = conversations.find(c => c.id === activeConvId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages]);

  useEffect(() => {
    localStorage.setItem('ask-conversations', JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    localStorage.setItem('ask-active-conv', activeConvId);
  }, [activeConvId]);

  useEffect(() => {
    aiApi.listAgents().then(res => {
      if (res.agents && res.agents.length > 0) {
        setAgents(res.agents);
        if (!selectedAgentId) {
          setSelectedAgentId(res.agents[0].id);
        }
      }
    }).catch(() => { toast.error('获取Agent列表失败'); });
  }, []);

  const createNewConversation = () => {
    const newConv: Conversation = {
      id: `conv_${Date.now()}`,
      title: '新对话',
      messages: [],
      createdAt: new Date().toLocaleString('zh-CN'),
    };
    setConversations(prev => [newConv, ...prev]);
    setActiveConvId(newConv.id);
    setResult(null);
    setSql(null);
    setInterpretation('');
    setSteps([]);
    setParseOptions([]);
    setRecommendedQuestions([]);
    setCurrentQueryId(null);
    setCurrentDiagnosis(null);
    setQuestion('');
  };

  const deleteConversation = (convId: string) => {
    setConversations(prev => prev.filter(c => c.id !== convId));
    if (activeConvId === convId) {
      const remaining = conversations.filter(c => c.id !== convId);
      setActiveConvId(remaining.length > 0 ? remaining[0].id : '');
      setResult(null);
      setSql(null);
      setInterpretation('');
      setSteps([]);
    }
  };

  const handleQuery = async (queryQuestion?: string) => {
    const q = typeof queryQuestion === 'string' ? queryQuestion : question;
    if (!q.trim()) {
      toast.error('请输入查询问题');
      return;
    }

    if (!activeConvId) {
      createNewConversation();
    }

    setLoading(true);
    setSteps([
      { step: '意图识别', status: 'processing', icon: '🎯' },
      { step: 'SQL生成', status: 'pending', icon: '💻' },
      { step: '查询执行', status: 'pending', icon: '⚡' },
      { step: '结果解读', status: 'pending', icon: '📊' },
    ]);
    setSql(null);
    setResult(null);
    setInterpretation('');
    setParseOptions([]);

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      type: 'user',
      content: q,
      timestamp: new Date().toLocaleString('zh-CN'),
    };

    setConversations(prev => prev.map(c =>
      c.id === (activeConvId || conversations[0]?.id)
        ? {
            ...c,
            title: c.messages.length === 0 ? q.substring(0, 20) + (q.length > 20 ? '...' : '') : c.title,
            messages: [...c.messages, userMsg],
          }
        : c
    ));

    try {
      const response = await aiApi.nl2Sql({
        question: q,
        chatId: currentChatId || undefined,
        agentId: selectedAgentId,
      });

      if (response.queryState === 'FAILED') {
        setSteps([
          { step: '意图识别', status: 'completed', icon: '🎯', detail: `识别为${response.intent}类型` },
          { step: 'SQL生成', status: 'completed', icon: '💻', detail: 'SQL生成完成' },
          { step: '查询执行', status: 'error', icon: '⚡', detail: '查询执行失败' },
          { step: '结果解读', status: 'pending', icon: '📊' },
        ]);
      } else {
        setSteps([
          { step: '意图识别', status: 'completed', icon: '🎯', detail: `识别为${response.intent}类型` },
          { step: 'SQL生成', status: 'completed', icon: '💻', detail: 'SQL生成完成' },
          { step: '查询执行', status: 'completed', icon: '⚡', detail: `返回${response.result?.length || 0}条记录` },
          { step: '结果解读', status: 'completed', icon: '📊', detail: '解读完成' },
        ]);
      }

      if (response.chatId) {
        setCurrentChatId(response.chatId);
      }
      if (response.queryId) {
        setCurrentQueryId(response.queryId);
      }
      if (response.parseOptions && response.parseOptions.length > 0) {
        setParseOptions(response.parseOptions);
        setSelectedParseId(response.parseOptions[0].parseId);
      }
      if (response.recommendedQuestions) {
        setRecommendedQuestions(response.recommendedQuestions);
      }

      if (response.queryState === 'DIAGNOSIS_COMPLETE' && response.diagnosisResult) {
        setCurrentDiagnosis(response.diagnosisResult);
      } else {
        setCurrentDiagnosis(null);
      }

      setSql({
        sql: response.sql,
        confidence: response.queryState === 'SUCCESS' || response.queryState === 'COMPLETED' ? 95 : 60,
        explanation: '',
        executionTime: 0,
      });

      if (response.result && response.result.length > 0) {
        setResult({
          columns: response.columns,
          rows: response.result,
          total: response.result.length,
          executionTime: 0,
        });
      } else {
        setResult(null);
      }

      setInterpretation(response.interpretation);

      const assistantMsg: ChatMessage = {
        id: `msg_${Date.now()}_resp`,
        type: 'assistant',
        content: response.interpretation || `查询完成，返回${response.result?.length || 0}条记录`,
        timestamp: new Date().toLocaleString('zh-CN'),
        response,
      };

      setConversations(prev => prev.map(c =>
        c.id === (activeConvId || conversations[0]?.id)
          ? { ...c, messages: [...c.messages, assistantMsg] }
          : c
      ));

      toast.success('查询完成');
    } catch (error: unknown) {
      toast.error('查询失败，请重试');
      setSteps(prev => prev.map(s =>
        s.status === 'processing' ? { ...s, status: 'error' } : s
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchParse = async (parseId: number) => {
    setSelectedParseId(parseId);
    if (!currentQueryId) return;

    setLoading(true);
    try {
      const response = await aiApi.executeQuery({
        queryId: currentQueryId,
        parseId,
        chatId: currentChatId || undefined,
      });

      if (response.queryState === 'FAILED') {
        toast.error(response.interpretation || '查询执行失败');
        setLoading(false);
        return;
      }

      if (response.results && response.results.length > 0) {
        setResult({
          columns: response.columns?.map(c => c.name) || [],
          rows: response.results,
          total: response.results.length,
          executionTime: 0,
        });
      }
      if (response.querySql) {
        setSql(prev => prev ? { ...prev, sql: response.querySql } : null);
      }
      if (response.interpretation) {
        setInterpretation(response.interpretation);
      }
      toast.success('已切换解析结果');
    } catch (error: unknown) {
      toast.error('切换解析失败');
    } finally {
      setLoading(false);
    }
  };

  const handleRecommendedClick = (q: string) => {
    setQuestion(q);
    handleQuery(q);
  };

  const handleHistoryClick = (conv: Conversation) => {
    setActiveConvId(conv.id);
    const lastAssistantMsg = [...conv.messages].reverse().find(m => m.type === 'assistant' && m.response);
    if (lastAssistantMsg?.response) {
      const resp = lastAssistantMsg.response;
      if (resp.queryState === 'DIAGNOSIS_COMPLETE' && resp.diagnosisResult) {
        setCurrentDiagnosis(resp.diagnosisResult);
        setResult(null);
      } else {
        setCurrentDiagnosis(null);
        setResult({
          columns: resp.columns,
          rows: resp.result,
          total: resp.result?.length || 0,
          executionTime: 0,
        });
      }
      setSql({
        sql: resp.sql,
        confidence: 95,
        explanation: '',
        executionTime: 0,
      });
      setInterpretation(resp.interpretation);
    } else {
      setCurrentDiagnosis(null);
    }
  };

  const handleSaveToDashboard = () => {
    if (!result) {
      toast.error('请先执行查询');
      return;
    }
    setSaveModalOpen(true);
  };

  const handleConfirmSave = async () => {
    const newChart: SavedChart = {
      id: `chart_${Date.now()}`,
      question,
      sql: sql?.sql || '',
      chartType,
      data: (result ?? {}) as unknown as Record<string, unknown>,
      createdAt: new Date().toLocaleString('zh-CN'),
      linkedFilters: [],
    };

    try {
      await dashboardApi.create({
        name: question.substring(0, 50),
        description: question,
        cards: JSON.stringify(newChart),
      });
    } catch {
      const savedCharts = JSON.parse(localStorage.getItem('myDashboardCharts') || '[]');
      savedCharts.unshift(newChart);
      localStorage.setItem('myDashboardCharts', JSON.stringify(savedCharts));
    }

    setSaveModalOpen(false);
    toast.success('已保存到个人看板');
  };

  const handleSavePushRule = async () => {
    if (!pushForm.field || !pushForm.value) {
      toast.error('请填写完整的推送条件');
      return;
    }

    const ruleData = {
      ruleName: `${question.substring(0, 20)}... - ${pushForm.field}告警`,
      ruleType: 'ask',
      field: pushForm.field,
      operator: pushForm.operator,
      thresholdValue: pushForm.value,
      targetQuery: question,
      status: 'enabled',
    };

    addPushRule({
      name: ruleData.ruleName,
      type: 'ask',
      condition: {
        field: pushForm.field,
        operator: pushForm.operator,
        value: pushForm.value,
      },
      targetQuery: question,
      status: 'enabled',
    });

    try {
      await pushService.createPushRule(ruleData);
    } catch {
      toast.error('推送规则同步到服务端失败');
    }

    setPushConfigOpen(false);
    setPushForm({ field: '', operator: 'gt', value: '' });
    toast.success('推送规则已创建，可在消息中心查看和管理');
  };

  const getChartData = () => {
    if (!result) return null;

    const labels = (result.rows || []).map((row) => String(row[result.columns[0]]));
    const datasets = (result.columns || []).slice(1).map((col: string, idx: number) => ({
      label: col,
      data: (result.rows || []).map((row) => {
        const val = Object.values(row)[idx + 1] as string | number;
        return typeof val === 'number' ? val : parseFloat(String(val)) || 0;
      }),
      backgroundColor: [
        'rgba(16, 185, 129, 0.8)',
        'rgba(59, 130, 246, 0.8)',
        'rgba(245, 158, 11, 0.8)',
        'rgba(239, 68, 68, 0.8)',
        'rgba(139, 92, 246, 0.8)',
      ],
      borderColor: 'rgba(16, 185, 129, 1)',
    }));

    return { labels, datasets };
  };

  const resultColumns = result
    ? (result.columns || []).map((col: string) => ({
        key: col,
        title: col,
        render: (value: string | number | null) => {
            if (typeof value === 'number') {
              return <span className="font-medium">{value.toLocaleString('zh-CN')}</span>;
            }
            return String(value ?? '');
        },
      }))
    : [];

  const getStepIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle size={16} className="text-emerald-600" />;
      case 'processing':
        return <Loader2 size={16} className="text-blue-600 animate-spin" />;
      case 'error':
        return <AlertCircle size={16} className="text-red-600" />;
      default:
        return <div className="w-4 h-4 rounded-full border-2 border-gray-300" />;
    }
  };

  return (
    <div className="flex gap-6 h-[calc(100vh-140px)] animate-fade-in">
      <div className="w-64 flex-shrink-0 flex flex-col gap-4">
        <Button onClick={createNewConversation} className="w-full">
          <Plus size={16} className="mr-2" />
          新建对话
        </Button>

        <Card title="对话历史" className="flex-1 overflow-hidden">
          <div className="space-y-1 overflow-y-auto max-h-[calc(100vh-280px)]">
            {conversations.map((conv) => (
              <div
                key={conv.id}
                className={`group flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
                  activeConvId === conv.id ? 'bg-emerald-50 border border-emerald-200' : 'hover:bg-gray-50'
                }`}
                onClick={() => handleHistoryClick(conv)}
              >
                <MessageCircle size={14} className="text-gray-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700 truncate">{conv.title}</p>
                  <p className="text-xs text-gray-400">{conv.messages.length}条消息</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id); }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-50 rounded transition-all"
                >
                  <Trash2 size={12} className="text-red-400" />
                </button>
              </div>
            ))}
            {conversations.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <MessageCircle size={32} className="mx-auto mb-2" />
                <p className="text-sm">暂无对话</p>
                <p className="text-xs mt-1">点击上方按钮新建对话</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="flex-1 flex flex-col gap-4 overflow-hidden">
        <Card className="flex-shrink-0">
          <div className="flex gap-3">
            {agents.length > 0 && (
              <div className="flex-shrink-0 w-44">
                <Select
                  value={selectedAgentId || ''}
                  onChange={(val) => setSelectedAgentId(Number(val))}
                  options={agents.map(a => ({ value: a.id, label: a.name }))}
                  placeholder="选择Agent"
                />
              </div>
            )}
            <div className="flex-1 relative">
              <SuggestInput
                value={question}
                onChange={setQuestion}
                onSubmit={() => handleQuery()}
                placeholder="输入你的业务问题，如：今天销售额是多少？华东区的订单量？本月TOP3产品..."
              />
            </div>
            <div className="flex flex-col gap-2">
              <Button
                onClick={() => handleQuery()}
                loading={loading}
                className="px-6"
              >
                <Send size={18} className="mr-2" />
                查询
              </Button>
              {result && (
                <>
                  <Button variant="secondary" onClick={handleSaveToDashboard}>
                    <Save size={16} className="mr-1" />
                    保存
                  </Button>
                  <Button variant="secondary" onClick={() => setPushConfigOpen(true)}>
                    <Bell size={16} className="mr-1" />
                    推送
                  </Button>
                </>
              )}
            </div>
          </div>

          {recommendedQuestions.length > 0 && (
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <Lightbulb size={14} className="text-amber-500 flex-shrink-0" />
              <span className="text-xs text-gray-500">推荐问题：</span>
              {recommendedQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleRecommendedClick(q)}
                  className="text-xs px-3 py-1 bg-amber-50 text-amber-700 rounded-full hover:bg-amber-100 transition-colors border border-amber-200"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
            <span>💡 支持多轮对话，可指定时间、地区、聚合方式等</span>
            <span className="ml-auto">Ctrl + Enter 快速查询</span>
          </div>
        </Card>

        {steps.length > 0 && (
          <Card className="flex-shrink-0">
            <div className="flex items-center gap-4">
              {steps.map((step, idx) => (
                <React.Fragment key={idx}>
                  <div className="flex items-center gap-2">
                    {getStepIcon(step.status)}
                    <span className={`text-sm ${
                      step.status === 'completed' ? 'text-emerald-700' :
                      step.status === 'processing' ? 'text-blue-700' :
                      step.status === 'error' ? 'text-red-700' : 'text-gray-500'
                    }`}>
                      {step.step}
                    </span>
                    {step.detail && (
                      <span className="text-xs text-gray-400">({step.detail})</span>
                    )}
                  </div>
                  {idx < steps.length - 1 && (
                    <ChevronRight size={14} className="text-gray-300" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </Card>
        )}

        {parseOptions.length > 1 && (
          <Card className="flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 font-medium">解析结果：</span>
              {parseOptions.map((parse, idx) => (
                <button
                  key={parse.parseId}
                  onClick={() => handleSwitchParse(parse.parseId)}
                  className={`text-xs px-3 py-1.5 rounded-full transition-colors ${
                    selectedParseId === parse.parseId
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  {parse.name || `解析${idx + 1}`}
                  {parse.score !== undefined && (
                    <span className="ml-1 opacity-60">({(parse.score * 100).toFixed(0)}%)</span>
                  )}
                </button>
              ))}
            </div>
          </Card>
        )}

        <div className="flex-1 overflow-auto">
          {currentDiagnosis ? (
            <div className="space-y-4">
              {interpretation && (
                <Card className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
                  <div className="flex items-start gap-3">
                    <Search size={20} className="text-amber-600 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-amber-900 mb-2">🔍 诊断摘要</h3>
                      <div className="text-sm text-amber-800 whitespace-pre-wrap break-words">
                        {interpretation}
                      </div>
                    </div>
                  </div>
                </Card>
              )}

              <DiagnosisCard
                diagnosis={currentDiagnosis}
                onFollowUp={handleRecommendedClick}
              />

              {recommendedQuestions.length > 0 && (
                <Card>
                  <div className="flex items-center gap-2 mb-2">
                    <Lightbulb size={14} className="text-amber-500" />
                    <span className="text-sm font-medium text-gray-600">追问建议</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recommendedQuestions.map((q, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleRecommendedClick(q)}
                        className="text-xs px-3 py-1.5 bg-amber-50 text-amber-700 rounded-full hover:bg-amber-100 transition-colors border border-amber-200"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          ) : result ? (
            <div className="space-y-4">
              {interpretation && (
                <Card className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-100">
                  <div className="flex items-start gap-3">
                    <Sparkles size={20} className="text-blue-600 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-blue-900 mb-2">📊 智能解读</h3>
                      <div className="text-sm text-blue-800 whitespace-pre-wrap break-words overflow-x-auto">
                        {interpretation.includes('|') && interpretation.includes('---') ? (
                          <table className="text-xs border-collapse min-w-full">
                            <thead>
                              <tr>
                                {interpretation.split('\n').find(l => l.startsWith('|'))?.split('|').filter(Boolean).map((h, i) => (
                                  <th key={i} className="border border-blue-200 px-2 py-1 bg-blue-100 text-blue-900 font-medium">{h.trim()}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {interpretation.split('\n').filter(l => l.startsWith('|') && !l.includes('---')).slice(1).map((row, ri) => (
                                <tr key={ri}>
                                  {row.split('|').filter(Boolean).map((cell, ci) => (
                                    <td key={ci} className="border border-blue-200 px-2 py-1">{cell.trim()}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          interpretation
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              )}

              <Card
                title={
                  <div className="flex items-center justify-between w-full">
                    <span>查询结果</span>
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-gray-500">
                        共 {result.rows.length} 条记录，耗时 {result.executionTime}ms
                      </span>
                      <ChartTypeSelector
                        selectedType={chartType}
                        onChange={setChartType}
                      />
                    </div>
                  </div>
                }
              >
                {chartType === 'table' ? (
                  <Table columns={resultColumns} data={result.rows} />
                ) : (
                  getChartData() && <ChartRenderer type={chartType} data={getChartData()!} />
                )}
              </Card>

              {sql && (
                <Card
                  title={
                    <div className="flex items-center justify-between w-full">
                      <span className="flex items-center gap-2">
                        <Code size={18} />
                        生成的 SQL
                      </span>
                      <Badge status={sql.confidence >= 90 ? 'success' : sql.confidence >= 70 ? 'warning' : 'error'}>
                        置信度 {sql.confidence}%
                      </Badge>
                    </div>
                  }
                >
                  <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm font-mono">
                    {sql.sql}
                  </pre>
                  {sql.explanation && (
                    <div className="mt-3 p-3 bg-blue-50 rounded text-sm text-blue-800">
                      💡 {sql.explanation}
                    </div>
                  )}
                </Card>
              )}
            </div>
          ) : (
            <Card>
              <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                <MessageCircle size={64} className="mb-4" />
                <h3 className="text-lg font-medium text-gray-600 mb-2">开始你的数据分析之旅</h3>
                <p className="text-sm text-center max-w-md">
                  输入自然语言问题，系统将自动理解意图、生成SQL、执行查询，并给出智能解读
                </p>
                <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
                  <div
                    onClick={() => handleRecommendedClick('按业务域统计指标值')}
                    className="p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                  >
                    <div className="font-medium text-gray-700 mb-1">📈 指标总览</div>
                    <div className="text-gray-500">"按业务域统计指标值"</div>
                  </div>
                  <div
                    onClick={() => handleRecommendedClick('销售管理域的指标有哪些')}
                    className="p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                  >
                    <div className="font-medium text-gray-700 mb-1">🗺️ 业务域分析</div>
                    <div className="text-gray-500">"销售管理域的指标有哪些"</div>
                  </div>
                  <div
                    onClick={() => handleRecommendedClick('最近7天的指标数据')}
                    className="p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                  >
                    <div className="font-medium text-gray-700 mb-1">📅 趋势分析</div>
                    <div className="text-gray-500">"最近7天的指标数据"</div>
                  </div>
                  <div
                    onClick={() => handleRecommendedClick('生产产量最近一个月的环比变化')}
                    className="p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                  >
                    <div className="font-medium text-gray-700 mb-1">📊 环比分析</div>
                    <div className="text-gray-500">"生产产量最近一个月的环比变化"</div>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      <Modal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        title="保存到个人看板"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">查询问题</label>
            <div className="p-3 bg-gray-50 rounded text-sm">{question}</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">图表类型</label>
            <ChartTypeSelector selectedType={chartType} onChange={setChartType} />
          </div>
          <div className="p-4 bg-gray-50 rounded">
            <div className="text-sm text-gray-600 mb-2">预览</div>
            {getChartData() && <ChartRenderer type={chartType} data={getChartData()!} />}
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setSaveModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleConfirmSave}>确认保存</Button>
        </div>
      </Modal>

      <Modal
        open={pushConfigOpen}
        onClose={() => setPushConfigOpen(false)}
        title="配置推送规则"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">监控指标</label>
            <div className="p-3 bg-gray-50 rounded text-sm">{question}</div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">字段</label>
              <Select
                value={pushForm.field}
                onChange={(val) => setPushForm({ ...pushForm, field: val as string })}
                options={[
                  { value: '销售额', label: '销售额' },
                  { value: '订单数', label: '订单数' },
                  { value: '用户数', label: '用户数' },
                  { value: '转化率', label: '转化率' },
                ]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">条件</label>
              <Select
                value={pushForm.operator}
                onChange={(val) => setPushForm({ ...pushForm, operator: val as 'gt' | 'lt' | 'eq' | 'gte' | 'lte' | 'neq' })}
                options={[
                  { value: 'gt', label: '大于' },
                  { value: 'gte', label: '大于等于' },
                  { value: 'lt', label: '小于' },
                  { value: 'lte', label: '小于等于' },
                  { value: 'eq', label: '等于' },
                ]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">阈值</label>
              <Input
                type="number"
                value={pushForm.value}
                onChange={(e) => setPushForm({ ...pushForm, value: e.target.value })}
                placeholder="请输入数值"
              />
            </div>
          </div>

          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="text-sm text-blue-800">
              <div className="font-medium mb-2">📋 规则预览</div>
              <p>当 <span className="font-semibold">{pushForm.field || '字段'}</span> {pushForm.operator === 'gt' ? '>' : pushForm.operator === 'lt' ? '<' : pushForm.operator} <span className="font-semibold">{pushForm.value || '阈值'}</span> 时，发送通知</p>
            </div>
          </div>

          <div className="text-xs text-gray-500">
            <p>* 推送规则将保存到消息中心，可在消息中心管理和启停</p>
            <p>* 规则会按照配置的条件自动检测，符合条件时发送通知</p>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setPushConfigOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSavePushRule}>创建规则</Button>
        </div>
      </Modal>
    </div>
  );
};
