import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Select } from '@/components/common/Select';
import { catalogApi, MetricDTO, metricApi } from '@/services/metricApi';
import { metricApplyApi, MetricApplyDTO } from '@/services/metricApplyApi';
import {
  Search,
  Star,
  TrendingUp,
  ShoppingCart,
  CheckCircle,
  Clock,
  Flame,
  Grid,
  List,
  Send,
  Eye,
  MessageSquare,
  ThumbsUp,
  BookOpen,
  BarChart3,
  Users,
  ArrowRight,
  X,
  Lock,
} from 'lucide-react';
import toast from 'react-hot-toast';

type ApplicationStatus = 'pending' | 'approved' | 'rejected';

interface MarketMetric {
  id: number;
  name: string;
  code: string;
  domain: string;
  category: string;
  description: string;
  hotScore: number;
  rating: number;
  ratingCount: number;
  applyCount: number;
  owner: string;
  tags: string[];
  accessLevel: 'public' | 'restricted';
}

interface AppliedMetric {
  id: number;
  metricId: number;
  metricName: string;
  metricCode: string;
  domain: string;
  applyTime: string;
  status: ApplicationStatus;
  reason: string;
}

interface MetricRating {
  id: number;
  metricId: number;
  metricName: string;
  score: number;
  comment: string;
  rater: string;
  time: string;
}

const domainConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  finance: { label: '财务域', color: 'bg-blue-100 text-blue-700', icon: <BarChart3 size={16} /> },
  user: { label: '用户域', color: 'bg-green-100 text-green-700', icon: <Users size={16} /> },
  risk: { label: '风控域', color: 'bg-red-100 text-red-700', icon: <TrendingUp size={16} /> },
  operation: { label: '运营域', color: 'bg-purple-100 text-purple-700', icon: <BookOpen size={16} /> },
  product: { label: '产品域', color: 'bg-orange-100 text-orange-700', icon: <ShoppingCart size={16} /> },
};

const applicationStatusConfig: Record<ApplicationStatus, { label: string; status: 'success' | 'warning' | 'error' | 'info' | 'default' }> = {
  pending: { label: '审批中', status: 'warning' },
  approved: { label: '已通过', status: 'success' },
  rejected: { label: '已拒绝', status: 'error' },
};

const mapDTOToMarketMetric = (dto: MetricDTO): MarketMetric => ({
  id: dto.id,
  name: dto.metricName,
  code: dto.metricCode,
  domain: dto.businessDomain,
  category: dto.category || '',
  description: dto.description || '',
  hotScore: dto.viewCount,
  rating: dto.rating ?? 0,
  ratingCount: dto.ratingCount ?? 0,
  applyCount: dto.subscribeCount,
  owner: dto.businessOwner || '',
  tags: dto.tagNames || [],
  accessLevel: dto.status === 1 ? 'public' : 'restricted',
});



const domainOptions = [
  { value: '', label: '全部业务域' },
  { value: 'finance', label: '财务域' },
  { value: 'user', label: '用户域' },
  { value: 'risk', label: '风控域' },
  { value: 'operation', label: '运营域' },
  { value: 'product', label: '产品域' },
];

export const MetricsMarket: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'market' | 'applied' | 'ratings'>('market');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterDomain, setFilterDomain] = useState<string>('');
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<MarketMetric | null>(null);
  const [applyReason, setApplyReason] = useState('');
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [marketMetrics, setMarketMetrics] = useState<MarketMetric[]>([]);
  const [appliedMetrics, setAppliedMetrics] = useState<AppliedMetric[]>([]);
  const [ratings, setRatings] = useState<MetricRating[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const data = await metricApi.list({ page: 1, size: 100 });
        setMarketMetrics((data.records || []).map(mapDTOToMarketMetric));
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '获取指标市场数据失败');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (activeTab !== 'applied') return;
    metricApplyApi.listMyApplies(1, 100).then(res => {
      setAppliedMetrics((res.records || []).map((dto: MetricApplyDTO) => ({
        id: dto.id,
        metricId: 0,
        metricName: dto.metricName || '',
        metricCode: dto.metricCode || '',
        domain: '',
        applyTime: dto.createdAt,
        status: (dto.status === 'approved' ? 'approved' : dto.status === 'rejected' ? 'rejected' : 'pending') as ApplicationStatus,
        reason: dto.reason || '',
      })));
    }).catch(() => { toast.error('获取申请记录失败'); });
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'ratings') return;
    metricApi.getMyRatings().then(res => {
      setRatings((res || []).map((r) => ({
        id: r.id as number,
        metricId: r.metricId as number,
        metricName: (r.metricName as string) || '',
        score: r.score as number,
        comment: (r.comment as string) || '',
        rater: (r.rater as string) || '',
        time: (r.createdAt as string) || '',
      })));
    }).catch(() => { toast.error('获取评价记录失败'); });
  }, [activeTab]);

  const filteredMetrics = useMemo(() => {
    return marketMetrics.filter((m) => {
      const matchKeyword =
        !searchKeyword ||
        (m.name || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (m.code || '').toLowerCase().includes(searchKeyword.toLowerCase());

      const matchDomain = !filterDomain || m.domain === filterDomain;

      return matchKeyword && matchDomain;
    });
  }, [searchKeyword, filterDomain, marketMetrics]);

  const hotMetrics = useMemo(() => {
    return [...marketMetrics].sort((a, b) => b.hotScore - a.hotScore).slice(0, 5);
  }, [marketMetrics]);

  const handleApply = (metric: MarketMetric) => {
    setSelectedMetric(metric);
    setApplyReason('');
    setApplyModalOpen(true);
  };

  const handleSubmitApply = async () => {
    if (!applyReason.trim()) {
      toast.error('请填写申请理由');
      return;
    }
    try {
      if (selectedMetric) {
        await metricApi.subscribe(selectedMetric.id);
      }
      toast.success(`指标「${selectedMetric?.name}」申请已提交`);
      setApplyModalOpen(false);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '申请提交失败');
    }
  };

  const handleViewDetail = (metric: MarketMetric) => {
    setSelectedMetric(metric);
    setDetailModalOpen(true);
  };

  const handleRate = (metric: MarketMetric) => {
    setSelectedMetric(metric);
    setRatingScore(5);
    setRatingComment('');
    setRatingModalOpen(true);
  };

  const handleSubmitRating = async () => {
    if (!ratingComment.trim()) {
      toast.error('请填写评价内容');
      return;
    }
    try {
      if (selectedMetric) {
        await metricApi.submitRating(selectedMetric.id, {
          score: ratingScore,
          comment: ratingComment,
        });
      }
      toast.success(`指标「${selectedMetric?.name}」评价已提交`);
      setRatingModalOpen(false);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '评价提交失败');
    }
  };

  const renderStars = (score: number, interactive = false) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            disabled={!interactive}
            onClick={() => interactive && setRatingScore(star)}
            className={`${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'} transition-transform`}
          >
            <Star
              size={interactive ? 20 : 14}
              className={star <= score ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}
            />
          </button>
        ))}
      </div>
    );
  };

  const tabs = [
    { key: 'market' as const, label: '指标市场', icon: <Grid size={16} /> },
    { key: 'applied' as const, label: '我的申请', icon: <ShoppingCart size={16} /> },
    { key: 'ratings' as const, label: '我的评价', icon: <MessageSquare size={16} /> },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">指标市场</h1>
          <p className="text-sm text-gray-500 mt-1">浏览、申请和评价平台指标</p>
        </div>
      </div>

      <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'market' && (
        <>
          <div className="grid grid-cols-5 gap-4">
            <Card className="col-span-3">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="搜索指标名称或编码..."
                      value={searchKeyword}
                      onChange={(e) => setSearchKeyword(e.target.value)}
                      className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-64"
                    />
                  </div>
                  <Select
                    value={filterDomain}
                    onChange={(val) => setFilterDomain(val as string)}
                    options={domainOptions}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {filteredMetrics.map((metric) => (
                  <div
                    key={metric.id}
                    className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => handleViewDetail(metric)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="font-medium text-gray-900">{metric.name}</div>
                          {metric.accessLevel === 'restricted' ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs bg-red-50 text-red-600">
                              <Lock size={10} />
                              受限
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-green-50 text-green-600">
                              公开
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-400 font-mono">{metric.code}</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-xs ${domainConfig[metric.domain]?.color || 'bg-gray-100 text-gray-700'}`}>
                        {domainConfig[metric.domain]?.label || metric.domain}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mb-3 line-clamp-2">{metric.description}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          {renderStars(metric.rating)}
                          <span className="text-xs text-gray-500">{metric.rating}</span>
                        </div>
                        <span className="text-xs text-gray-400">({metric.ratingCount}人评价)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="text"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); handleRate(metric); }}
                        >
                          <ThumbsUp size={14} />
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); navigate(`/metric/profile/${metric.id}`); }}
                        >
                          <Eye size={14} className="mr-1" />
                          查看详情
                        </Button>
                        <Button
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); handleApply(metric); }}
                        >
                          <Send size={14} className="mr-1" />
                          申请
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {(metric.tags || []).map((tag) => (
                        <Badge key={tag} status="default" size="sm">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {filteredMetrics.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <Search size={48} className="mx-auto mb-3" />
                  <p>未找到匹配的指标</p>
                </div>
              )}
            </Card>

            <div className="col-span-2 space-y-4">
              <Card title="热门指标">
                <div className="space-y-3">
                  {hotMetrics.map((metric, index) => (
                    <div
                      key={metric.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => handleViewDetail(metric)}
                    >
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                        index === 0 ? 'bg-red-100 text-red-600' :
                        index === 1 ? 'bg-orange-100 text-orange-600' :
                        index === 2 ? 'bg-yellow-100 text-yellow-600' :
                        'bg-gray-100 text-gray-500'
                      }`}>
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 text-sm truncate">{metric.name}</div>
                        <div className="text-xs text-gray-400">{metric.code}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Flame size={14} className="text-orange-400" />
                        <span className="text-sm font-medium text-orange-600">{metric.hotScore}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card title="业务域分类">
                <div className="space-y-2">
                  {Object.entries(domainConfig).map(([key, config]) => {
                    const count = marketMetrics.filter((m) => m.domain === key).length;
                    return (
                      <div
                        key={key}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => setFilterDomain(key)}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${config.color}`}>
                          {config.icon}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-gray-900 text-sm">{config.label}</div>
                        </div>
                        <Badge status="info" size="sm">{count} 个指标</Badge>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}

      {activeTab === 'applied' && (
        <Card title="我的已申请指标">
          <div className="space-y-3">
            {appliedMetrics.map((item) => (
              <div key={item.id} className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${domainConfig[item.domain]?.color || 'bg-gray-100'}`}>
                  {domainConfig[item.domain]?.icon || <BarChart3 size={16} />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{item.metricName}</span>
                    <span className="text-xs text-gray-400 font-mono">{item.metricCode}</span>
                    <Badge status={applicationStatusConfig[item.status]?.status || 'default'}>
                      {applicationStatusConfig[item.status]?.label || item.status}
                    </Badge>
                  </div>
                  <div className="text-sm text-gray-500 mt-1">申请理由：{item.reason}</div>
                </div>
                <div className="text-sm text-gray-400">{item.applyTime}</div>
              </div>
            ))}
          </div>

          {appliedMetrics.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <ShoppingCart size={48} className="mx-auto mb-3" />
              <p>暂无申请记录</p>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'ratings' && (
        <Card title="我的评价">
          <div className="space-y-3">
            {ratings.map((item) => (
              <div key={item.id} className="p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{item.metricName}</span>
                  </div>
                  {renderStars(item.score)}
                </div>
                <p className="text-sm text-gray-600">{item.comment}</p>
                <div className="text-xs text-gray-400 mt-2">{item.time}</div>
              </div>
            ))}
          </div>

          {ratings.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <MessageSquare size={48} className="mx-auto mb-3" />
              <p>暂无评价记录</p>
            </div>
          )}
        </Card>
      )}

      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="指标详情"
        size="lg"
      >
        {selectedMetric && (
          <div className="space-y-5">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${domainConfig[selectedMetric.domain]?.color || 'bg-gray-100'}`}>
                  {domainConfig[selectedMetric.domain]?.icon || <BarChart3 size={16} />}
                </div>
                <div>
                  <div className="font-semibold text-gray-900">{selectedMetric.name}</div>
                  <div className="text-sm text-gray-500 font-mono">{selectedMetric.code}</div>
                </div>
                <span className={`px-2 py-1 rounded text-xs ${domainConfig[selectedMetric.domain]?.color || 'bg-gray-100 text-gray-700'}`}>
                  {domainConfig[selectedMetric.domain]?.label || selectedMetric.domain}
                </span>
              </div>
              <p className="text-sm text-gray-600">{selectedMetric.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">评分</div>
                <div className="flex items-center gap-2">
                  {renderStars(selectedMetric.rating)}
                  <span className="text-lg font-bold text-gray-900">{selectedMetric.rating}</span>
                  <span className="text-sm text-gray-400">({selectedMetric.ratingCount}人)</span>
                </div>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">热度</div>
                <div className="flex items-center gap-1">
                  <Flame size={18} className="text-orange-400" />
                  <span className="text-lg font-bold text-orange-600">{selectedMetric.hotScore}</span>
                </div>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">申请次数</div>
                <div className="flex items-center gap-1">
                  <Users size={16} className="text-gray-400" />
                  <span className="text-lg font-bold text-gray-900">{selectedMetric.applyCount}</span>
                </div>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">负责人</div>
                <span className="text-gray-900">{selectedMetric.owner}</span>
              </div>
            </div>

            <div>
              <div className="text-xs text-gray-500 mb-2">标签</div>
              <div className="flex flex-wrap gap-2">
                {(selectedMetric.tags || []).map((tag) => (
                  <Badge key={tag} status="info">{tag}</Badge>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <Button onClick={() => { setDetailModalOpen(false); handleApply(selectedMetric); }} className="flex-1">
                <Send size={16} className="mr-1" />
                申请使用
              </Button>
              <Button variant="secondary" onClick={() => { setDetailModalOpen(false); handleRate(selectedMetric); }} className="flex-1">
                <ThumbsUp size={16} className="mr-1" />
                评价指标
              </Button>
              <Button variant="secondary" onClick={() => { setDetailModalOpen(false); navigate(`/metric/profile/${selectedMetric.id}`); }} className="flex-1">
                <Eye size={16} className="mr-1" />
                查看完整画像
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title="申请使用指标"
      >
        <div className="space-y-4">
          {selectedMetric && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900">{selectedMetric.name}</span>
                <span className="text-xs text-gray-400 font-mono">{selectedMetric.code}</span>
              </div>
              <div className="text-sm text-gray-500 mt-1">{selectedMetric.description}</div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              申请理由 <span className="text-red-500">*</span>
            </label>
            <textarea
              value={applyReason}
              onChange={(e) => setApplyReason(e.target.value)}
              placeholder="请说明申请使用该指标的理由和用途"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              rows={4}
            />
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setApplyModalOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmitApply}>
              <Send size={16} className="mr-1" />
              提交申请
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={ratingModalOpen}
        onClose={() => setRatingModalOpen(false)}
        title="评价指标"
      >
        <div className="space-y-4">
          {selectedMetric && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="font-medium text-gray-900">{selectedMetric.name}</div>
              <div className="text-sm text-gray-500">{selectedMetric.code}</div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">评分</label>
            {renderStars(ratingScore, true)}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              评价内容 <span className="text-red-500">*</span>
            </label>
            <textarea
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder="请分享您对该指标的使用体验和建议"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              rows={4}
            />
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setRatingModalOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmitRating}>
              <ThumbsUp size={16} className="mr-1" />
              提交评价
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
