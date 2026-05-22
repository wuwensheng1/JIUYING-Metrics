import React, { useState, useEffect } from 'react';
import { Search, GitBranch, ArrowUp, ArrowDown, AlertTriangle, RefreshCw } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { lineageService, LineageNode, LineageLevel, LineageType, ImpactAnalysis } from '@/services/lineageService';
import toast from 'react-hot-toast';

const levelBadgeMap: Record<LineageLevel, { status: 'info' | 'success' | 'warning' | 'default'; className: string }> = {
  ODS: { status: 'info', className: '' },
  DWD: { status: 'success', className: '' },
  DWS: { status: 'warning', className: '' },
  ADS: { status: 'default', className: 'bg-purple-100 text-purple-800' },
};

const typeLabelMap: Record<LineageType, string> = {
  table: '数据表',
  metric: '指标',
  report: '报表',
  task: '任务',
};

const LevelBadge: React.FC<{ level: LineageLevel }> = ({ level }) => {
  const config = levelBadgeMap[level];
  if (level === 'ADS') {
    return <span className={`inline-flex items-center rounded-full font-medium px-2.5 py-1 text-xs ${config.className}`}>{level}</span>;
  }
  return <Badge status={config.status}>{level}</Badge>;
};

const LineageNodeCard: React.FC<{ node: LineageNode; direction: 'upstream' | 'downstream' }> = ({ node, direction }) => {
  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-mono text-gray-500">{node.code}</span>
        <LevelBadge level={node.level} />
      </div>
      <div className="text-base font-semibold text-gray-900 mb-1">{node.name}</div>
      <div className="flex items-center gap-2 mb-2">
        <Badge status="default" size="sm">{typeLabelMap[node.type]}</Badge>
      </div>
      {node.description && (
        <p className="text-sm text-gray-500 line-clamp-2">{node.description}</p>
      )}
    </div>
  );
};

export const LineagePage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ code: string; name: string }>>([]);
  const [selectedMetric, setSelectedMetric] = useState<{ code: string; name: string } | null>(null);
  const [upstreamNodes, setUpstreamNodes] = useState<LineageNode[]>([]);
  const [downstreamNodes, setDownstreamNodes] = useState<LineageNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [impactModalOpen, setImpactModalOpen] = useState(false);
  const [impactAnalysis, setImpactAnalysis] = useState<ImpactAnalysis | null>(null);
  const [impactLoading, setImpactLoading] = useState(false);

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      toast.error('请输入搜索关键词');
      return;
    }
    try {
      const results = await lineageService.searchMetrics(searchQuery.trim());
      setSearchResults(results);
      if (results.length === 0) {
        toast('未找到匹配的指标', { icon: '🔍' });
      }
    } catch {
      toast.error('搜索失败');
    }
  };

  const handleSelectMetric = async (metric: { code: string; name: string }) => {
    setSelectedMetric(metric);
    setLoading(true);
    try {
      const [upstream, downstream] = await Promise.all([
        lineageService.getUpstreamDependencies(metric.code),
        lineageService.getDownstreamImpacts(metric.code),
      ]);
      setUpstreamNodes(upstream);
      setDownstreamNodes(downstream);
    } catch {
      toast.error('获取血缘数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleImpactAnalysis = async () => {
    if (!selectedMetric) return;
    setImpactLoading(true);
    setImpactModalOpen(true);
    try {
      const result = await lineageService.analyzeImpact(selectedMetric.code);
      setImpactAnalysis(result);
    } catch {
      toast.error('影响分析失败');
    } finally {
      setImpactLoading(false);
    }
  };

  const handleRefresh = () => {
    if (selectedMetric) {
      handleSelectMetric(selectedMetric);
    }
  };

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">指标血缘关系</h1>
        <p className="text-sm text-gray-500 mt-1">追踪指标的上游依赖与下游影响，分析数据血缘链路</p>
      </div>

      <div className="space-y-4">
        <Card title="搜索指标">
          <div className="flex items-center gap-3">
            <div className="flex-1" onKeyDown={(e: React.KeyboardEvent) => {
              if (e.key === 'Enter') handleSearch();
            }}>
              <Input
                placeholder="输入指标编码或名称搜索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                prefix={<Search size={16} />}
              />
            </div>
            <Button onClick={handleSearch}>
              <Search size={16} className="mr-1" />
              搜索
            </Button>
          </div>

          {searchResults.length > 0 && (
            <div className="mt-3 border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-48 overflow-y-auto">
              {searchResults.map((item) => (
                <div
                  key={item.code}
                  className={`px-4 py-2.5 cursor-pointer hover:bg-blue-50 transition-colors flex items-center justify-between ${
                    selectedMetric?.code === item.code ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => handleSelectMetric(item)}
                >
                  <div>
                    <span className="text-sm font-medium text-gray-900">{item.name}</span>
                    <span className="ml-2 text-xs text-gray-500 font-mono">{item.code}</span>
                  </div>
                  {selectedMetric?.code === item.code && (
                    <Badge status="info" size="sm">当前</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {selectedMetric && (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitBranch className="text-blue-600" size={20} />
                <h2 className="text-lg font-semibold text-gray-900">
                  {selectedMetric.name}
                  <span className="ml-2 text-sm font-normal text-gray-500 font-mono">{selectedMetric.code}</span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={handleRefresh}>
                  <RefreshCw size={14} className="mr-1" />
                  刷新
                </Button>
                <Button size="sm" onClick={handleImpactAnalysis}>
                  <AlertTriangle size={14} className="mr-1" />
                  影响分析
                </Button>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-48">
                <div className="text-gray-500">加载血缘数据...</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card
                  title={
                    <span className="flex items-center gap-2">
                      <ArrowUp size={18} className="text-blue-600" />
                      上游依赖
                      <Badge status="info" size="sm">{upstreamNodes.length}</Badge>
                    </span>
                  }
                >
                  {upstreamNodes.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <ArrowUp size={32} className="mx-auto mb-2 opacity-30" />
                      <p>暂无上游依赖</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {upstreamNodes.map((node) => (
                        <LineageNodeCard key={node.id} node={node} direction="upstream" />
                      ))}
                    </div>
                  )}
                </Card>

                <Card
                  title={
                    <span className="flex items-center gap-2">
                      <ArrowDown size={18} className="text-orange-600" />
                      下游影响
                      <Badge status="warning" size="sm">{downstreamNodes.length}</Badge>
                    </span>
                  }
                >
                  {downstreamNodes.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <ArrowDown size={32} className="mx-auto mb-2 opacity-30" />
                      <p>暂无下游影响</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {downstreamNodes.map((node) => (
                        <LineageNodeCard key={node.id} node={node} direction="downstream" />
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}
          </>
        )}

        {!selectedMetric && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <GitBranch size={48} className="mb-4 opacity-30" />
            <p className="text-lg">请搜索并选择一个指标查看血缘关系</p>
          </div>
        )}
      </div>

      <Modal
        open={impactModalOpen}
        onClose={() => setImpactModalOpen(false)}
        title="影响分析"
        size="lg"
      >
        {impactLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-500">分析中...</div>
          </div>
        ) : impactAnalysis ? (
          <div className="space-y-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="text-sm text-gray-500 mb-1">分析指标</div>
              <div className="text-lg font-semibold text-gray-900">
                {impactAnalysis.metricName}
                <span className="ml-2 text-sm font-normal text-gray-500 font-mono">{impactAnalysis.metricCode}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-blue-600">{impactAnalysis.impactMetrics}</div>
                <div className="text-xs text-gray-500 mt-1">影响指标</div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-green-600">{impactAnalysis.impactReports}</div>
                <div className="text-xs text-gray-500 mt-1">影响报表</div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-orange-600">{impactAnalysis.impactTasks}</div>
                <div className="text-xs text-gray-500 mt-1">影响任务</div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-purple-600">{impactAnalysis.dataSources}</div>
                <div className="text-xs text-gray-500 mt-1">数据源</div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">影响评分</span>
                <span className={`text-2xl font-bold ${
                  impactAnalysis.impactScore >= 80 ? 'text-red-600' :
                  impactAnalysis.impactScore >= 50 ? 'text-orange-600' :
                  'text-green-600'
                }`}>
                  {impactAnalysis.impactScore}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className={`h-2.5 rounded-full transition-all duration-500 ${
                    impactAnalysis.impactScore >= 80 ? 'bg-red-500' :
                    impactAnalysis.impactScore >= 50 ? 'bg-orange-500' :
                    'bg-green-500'
                  }`}
                  style={{ width: `${Math.min(impactAnalysis.impactScore, 100)}%` }}
                />
              </div>
            </div>

            {impactAnalysis.keyPaths.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-700 mb-3">关键路径</h4>
                <div className="space-y-2">
                  {impactAnalysis.keyPaths.map((path, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm">
                      <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-medium">
                        {index + 1}
                      </span>
                      <span className="font-medium text-gray-900">{path.name}</span>
                      <span className="text-gray-400 font-mono text-xs">{path.code}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {impactAnalysis.criticalPaths.length > 0 && (
              <div className="bg-white border border-red-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-red-700 mb-3 flex items-center gap-1">
                  <AlertTriangle size={14} />
                  关键风险路径
                </h4>
                <div className="space-y-2">
                  {impactAnalysis.criticalPaths.map((path, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm">
                      <span className="w-5 h-5 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-medium">
                        {index + 1}
                      </span>
                      <span className="font-medium text-gray-900">{path.name}</span>
                      <span className="text-gray-400 font-mono text-xs">{path.code}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
