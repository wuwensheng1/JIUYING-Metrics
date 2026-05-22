import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { lineageService, LineageNode, LineageData, ImpactAnalysis, LineageLevel } from '@/services/lineageService';
import {
  GitBranch,
  Database,
  Table,
  LineChart,
  FileText,
  Activity,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  AlertTriangle,
  Layers,
  TrendingUp,
  Loader2,
} from 'lucide-react';

interface MetricLineageModalProps {
  metricCode: string;
  metricName: string;
  open: boolean;
  onClose: () => void;
}

type TabType = 'graph' | 'upstream' | 'downstream' | 'impact';

const LevelIcon: React.FC<{ level: string }> = ({ level }) => {
  const iconMap: Record<string, React.ReactNode> = {
    ODS: <Database size={14} className="text-blue-500" />,
    DWD: <Table size={14} className="text-green-500" />,
    DWS: <Layers size={14} className="text-purple-500" />,
    ADS: <TrendingUp size={14} className="text-orange-500" />,
  };
  return iconMap[level] || <Database size={14} />;
};

const TypeIcon: React.FC<{ type: string }> = ({ type }) => {
  const iconMap: Record<string, React.ReactNode> = {
    table: <Table size={16} className="text-blue-500" />,
    metric: <LineChart size={16} className="text-green-500" />,
    report: <FileText size={16} className="text-purple-500" />,
    task: <Activity size={16} className="text-orange-500" />,
  };
  return iconMap[type] || <Database size={16} />;
};

const getLevelBadge = (level: string) => {
  const config: Record<string, { status: 'info' | 'success' | 'warning' | 'error' | 'default'; label: string }> = {
    ODS: { status: 'info', label: 'ODS' },
    DWD: { status: 'success', label: 'DWD' },
    DWS: { status: 'warning', label: 'DWS' },
    ADS: { status: 'error', label: 'ADS' },
  };
  const { status, label } = config[level] || { status: 'default', label: level };
  return <Badge status={status} size="sm">{label}</Badge>;
};

const getTypeBadge = (type: string) => {
  const config: Record<string, { status: 'info' | 'success' | 'warning' | 'error' | 'default'; label: string }> = {
    table: { status: 'info', label: '表' },
    metric: { status: 'success', label: '指标' },
    report: { status: 'warning', label: '报表' },
    task: { status: 'error', label: '任务' },
  };
  const { status, label } = config[type] || { status: 'default', label: type };
  return <Badge status={status} size="sm">{label}</Badge>;
};

export const MetricLineageModal: React.FC<MetricLineageModalProps> = ({
  metricCode,
  metricName,
  open,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('graph');
  const [loading, setLoading] = useState(false);
  const [lineageData, setLineageData] = useState<LineageData | null>(null);
  const [impactAnalysis, setImpactAnalysis] = useState<ImpactAnalysis | null>(null);
  const [expandedUpstream, setExpandedUpstream] = useState<Record<string, boolean>>({});
  const [expandedDownstream, setExpandedDownstream] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (open && metricCode) {
      fetchLineageData();
    }
  }, [open, metricCode]);

  const fetchLineageData = async () => {
    setLoading(true);
    try {
      const [lineage, impact] = await Promise.all([
        lineageService.getLineageData(metricCode),
        lineageService.analyzeImpact(metricCode),
      ]);
      setLineageData(lineage);
      setImpactAnalysis(impact);
    } catch (error: unknown) {
      console.error('Failed to fetch lineage data:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleUpstreamExpand = (code: string) => {
    setExpandedUpstream((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const toggleDownstreamExpand = (code: string) => {
    setExpandedDownstream((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const groupedUpstream = useMemo(() => {
    if (!lineageData) return {};
    const groups: Record<string, LineageNode[]> = {};
    lineageData.upstream.forEach((node) => {
      if (!groups[node.level]) groups[node.level] = [];
      groups[node.level].push(node);
    });
    return groups;
  }, [lineageData]);

  const groupedDownstream = useMemo(() => {
    if (!lineageData) return {};
    const groups: Record<string, LineageNode[]> = {};
    lineageData.downstream.forEach((node) => {
      if (!groups[node.level]) groups[node.level] = [];
      groups[node.level].push(node);
    });
    return groups;
  }, [lineageData]);

  const renderLineageGraph = () => {
    if (!lineageData) return null;

    const upstreamByLevel = groupedUpstream;
    const downstreamByLevel = groupedDownstream;
    const levels: Array<{ key: string; label: string }> = [
      { key: 'ODS', label: '原始数据层' },
      { key: 'DWD', label: '明细数据层' },
      { key: 'DWS', label: '汇总数据层' },
      { key: 'ADS', label: '应用数据层' },
    ];

    const svgWidth = 800;
    const svgHeight = 500;
    const centerX = svgWidth / 2;
    const centerY = svgHeight / 2;

    const renderNodes = (nodes: LineageNode[], side: 'upstream' | 'downstream', startY: number) => {
      if (nodes.length === 0) return null;

      const nodeWidth = 120;
      const nodeHeight = 50;
      const gapX = 30;
      const gapY = 15;

      const totalHeight = nodes.length * nodeHeight + (nodes.length - 1) * gapY;
      const startYOffset = startY - totalHeight / 2 + nodeHeight / 2;

      return nodes.map((node, index) => {
        const y = startYOffset + index * (nodeHeight + gapY);
        const x = side === 'upstream' ? 100 : svgWidth - 100 - nodeWidth;

        return (
          <g key={`${side}-${node.code}`} transform={`translate(${x}, ${y})`}>
            <rect
              width={nodeWidth}
              height={nodeHeight}
              rx={6}
              fill={node.type === 'table' ? '#EFF6FF' : node.type === 'metric' ? '#F0FDF4' : node.type === 'report' ? '#FEF3C7' : '#FEF2F2'}
              stroke={node.type === 'table' ? '#3B82F6' : node.type === 'metric' ? '#22C55E' : node.type === 'report' ? '#F59E0B' : '#EF4444'}
              strokeWidth={2}
            />
            <foreignObject width={nodeWidth} height={nodeHeight}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  padding: '4px',
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ fontSize: '10px', fontWeight: 600, color: '#1F2937', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                  {node.name}
                </div>
                <div style={{ fontSize: '8px', color: '#6B7280', textAlign: 'center' }}>
                  {getLevelBadge(node.level)}
                </div>
              </div>
            </foreignObject>
          </g>
        );
      });
    };

    const renderConnections = (upstreamNodes: LineageNode[], downstreamNodes: LineageNode[]) => {
      const connections: React.ReactNode[] = [];
      const nodeHeight = 50;
      const gapY = 15;

      upstreamNodes.forEach((node, index) => {
        const totalHeight = upstreamNodes.length * nodeHeight + (upstreamNodes.length - 1) * gapY;
        const startYOffset = centerY - totalHeight / 2 + nodeHeight / 2;
        const y = startYOffset + index * (nodeHeight + gapY);

        connections.push(
          <path
            key={`conn-up-${node.code}`}
            d={`M 220 ${y} L ${centerX - 80} ${centerY}`}
            fill="none"
            stroke="#9CA3AF"
            strokeWidth={2}
            strokeDasharray="5,5"
            markerEnd="url(#arrowhead)"
          />
        );
      });

      downstreamNodes.forEach((node, index) => {
        const totalHeight = downstreamNodes.length * nodeHeight + (downstreamNodes.length - 1) * gapY;
        const startYOffset = centerY - totalHeight / 2 + nodeHeight / 2;
        const y = startYOffset + index * (nodeHeight + gapY);

        connections.push(
          <path
            key={`conn-down-${node.code}`}
            d={`M ${centerX + 80} ${centerY} L ${svgWidth - 220} ${y}`}
            fill="none"
            stroke="#9CA3AF"
            strokeWidth={2}
            markerEnd="url(#arrowhead)"
          />
        );
      });

      return connections;
    };

    const upstreamNodes = lineageData.upstream;
    const downstreamNodes = lineageData.downstream;

    return (
      <div className="relative bg-gray-50 rounded-lg p-4 overflow-auto">
        <svg width={svgWidth} height={svgHeight} className="mx-auto">
          <defs>
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="7"
              refX="9"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="#6B7280" />
            </marker>
          </defs>

          {renderConnections(upstreamNodes, downstreamNodes)}

          <g transform={`translate(${centerX - 60}, ${centerY - 25})`}>
            <rect
              width={120}
              height={50}
              rx={6}
              fill="#EEF2FF"
              stroke="#6366F1"
              strokeWidth={3}
            />
            <foreignObject width={120} height={50}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  padding: '4px',
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#4338CA', textAlign: 'center' }}>
                  {metricName}
                </div>
                <div style={{ fontSize: '10px', color: '#6B7280', textAlign: 'center' }}>
                  当前指标
                </div>
              </div>
            </foreignObject>
          </g>

          {renderNodes(upstreamNodes.slice(0, 5), 'upstream', centerY)}
          {renderNodes(downstreamNodes.slice(0, 5), 'downstream', centerY)}

          <text x={20} y={30} fontSize={12} fontWeight={600} fill="#6B7280">
            上游依赖 ({upstreamNodes.length})
          </text>
          <text x={svgWidth - 80} y={30} fontSize={12} fontWeight={600} fill="#6B7280">
            下游影响 ({downstreamNodes.length})
          </text>
        </svg>

        {upstreamNodes.length > 5 && (
          <div className="text-center text-sm text-gray-500 mt-2">
            还有 {upstreamNodes.length - 5} 个上游节点...
          </div>
        )}
        {downstreamNodes.length > 5 && (
          <div className="text-center text-sm text-gray-500 mt-2">
            还有 {downstreamNodes.length - 5} 个下游节点...
          </div>
        )}
      </div>
    );
  };

  const renderNodeDetail = (node: LineageNode, expanded: boolean, onToggle: () => void, side: 'upstream' | 'downstream') => {
    return (
      <div key={node.code} className="border border-gray-200 rounded-lg overflow-hidden">
        <div
          className="flex items-center justify-between p-3 bg-white hover:bg-gray-50 cursor-pointer transition-colors"
          onClick={onToggle}
        >
          <div className="flex items-center gap-3 flex-1">
            <button onClick={(e) => { e.stopPropagation(); onToggle(); }} className="text-gray-400 hover:text-gray-600">
              {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            <TypeIcon type={node.type} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900 truncate">{node.name}</span>
                {getLevelBadge(node.level)}
                {getTypeBadge(node.type)}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">
                {node.code}
                {side === 'upstream' && <span className="ml-2 text-primary">→ {metricName}</span>}
                {side === 'downstream' && <span className="ml-2 text-orange-500">{metricName} →</span>}
              </div>
            </div>
          </div>
        </div>

        {expanded && (
          <div className="p-3 bg-gray-50 border-t border-gray-200 space-y-2">
            {node.description && (
              <div className="text-sm">
                <span className="font-medium text-gray-700">描述：</span>
                <span className="text-gray-600">{node.description}</span>
              </div>
            )}
            {node.businessDomain && (
              <div className="text-sm">
                <span className="font-medium text-gray-700">业务域：</span>
                <span className="text-gray-600">{node.businessDomain}</span>
              </div>
            )}
            {node.updateTime && (
              <div className="text-sm">
                <span className="font-medium text-gray-700">更新时间：</span>
                <span className="text-gray-600">{node.updateTime}</span>
              </div>
            )}
            {node.sql && (
              <div className="text-sm">
                <span className="font-medium text-gray-700">SQL：</span>
                <pre className="mt-1 p-2 bg-gray-100 rounded text-xs overflow-x-auto">
                  {node.sql}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderUpstreamList = () => {
    if (!lineageData) return null;

    const levels = ['ODS', 'DWD', 'DWS', 'ADS'];

    return (
      <div className="space-y-4">
        {levels.map((level) => {
          const nodes = groupedUpstream[level] || [];
          if (nodes.length === 0) return null;

          return (
            <div key={level}>
              <div className="flex items-center gap-2 mb-2">
                <LevelIcon level={level} />
                <span className="font-semibold text-gray-900">{level} - {['', '原始数据层', '明细数据层', '汇总数据层', '应用数据层'][levels.indexOf(level) + 1]}</span>
                <Badge status="default" size="sm">{nodes.length}</Badge>
              </div>
              <div className="space-y-2 pl-4 border-l-2 border-gray-200">
                {nodes.map((node) => (
                  renderNodeDetail(
                    node,
                    expandedUpstream[node.code] || false,
                    () => toggleUpstreamExpand(node.code),
                    'upstream'
                  )
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderDownstreamList = () => {
    if (!lineageData) return null;

    const levels = ['ADS', 'DWS', 'DWD', 'ODS'];

    return (
      <div className="space-y-4">
        {levels.map((level) => {
          const nodes = groupedDownstream[level] || [];
          if (nodes.length === 0) return null;

          return (
            <div key={level}>
              <div className="flex items-center gap-2 mb-2">
                <LevelIcon level={level} />
                <span className="font-semibold text-gray-900">{level} - {['', '应用数据层', '汇总数据层', '明细数据层', '原始数据层'][levels.indexOf(level) + 1]}</span>
                <Badge status="default" size="sm">{nodes.length}</Badge>
              </div>
              <div className="space-y-2 pl-4 border-l-2 border-gray-200">
                {nodes.map((node) => (
                  renderNodeDetail(
                    node,
                    expandedDownstream[node.code] || false,
                    () => toggleDownstreamExpand(node.code),
                    'downstream'
                  )
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderImpactAnalysis = () => {
    if (!impactAnalysis || !lineageData) return null;

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-4 gap-4">
          <Card className="!p-4 text-center">
            <div className="text-3xl font-bold text-blue-600">{impactAnalysis.impactMetrics}</div>
            <div className="text-sm text-gray-600 mt-1">影响指标</div>
          </Card>
          <Card className="!p-4 text-center">
            <div className="text-3xl font-bold text-purple-600">{impactAnalysis.impactReports}</div>
            <div className="text-sm text-gray-600 mt-1">影响报表</div>
          </Card>
          <Card className="!p-4 text-center">
            <div className="text-3xl font-bold text-orange-600">{impactAnalysis.impactTasks}</div>
            <div className="text-sm text-gray-600 mt-1">影响任务</div>
          </Card>
          <Card className="!p-4 text-center">
            <div className="text-3xl font-bold text-green-600">{lineageData.upstream.length}</div>
            <div className="text-sm text-gray-600 mt-1">依赖数据源</div>
          </Card>
        </div>

        <Card className="!p-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold text-gray-900 flex items-center gap-2">
              <AlertTriangle size={18} className="text-yellow-500" />
              关键影响路径
            </h4>
            <Badge status="warning" size="sm">高风险</Badge>
          </div>
          {impactAnalysis.criticalPaths.length > 0 ? (
            <div className="space-y-2">
              {impactAnalysis.criticalPaths.map((path) => (
                <div key={path.code} className="flex items-center gap-2 p-2 bg-yellow-50 rounded border border-yellow-200">
                  <ArrowRight size={14} className="text-yellow-500" />
                  <span className="text-sm font-medium text-gray-900">{path.name}</span>
                  <span className="text-xs text-gray-500">({path.code})</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">暂无关键影响路径</p>
          )}
        </Card>

        <Card className="!p-4">
          <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Activity size={18} className="text-blue-500" />
            影响评分
          </h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">总影响评分</span>
              <span className="text-lg font-bold text-blue-600">{impactAnalysis.impactScore}</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">指标影响 (×10)</span>
                <span className="text-gray-900">{impactAnalysis.impactMetrics} × 10 = {impactAnalysis.impactMetrics * 10}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">报表影响 (×5)</span>
                <span className="text-gray-900">{impactAnalysis.impactReports} × 5 = {impactAnalysis.impactReports * 5}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">任务影响 (×3)</span>
                <span className="text-gray-900">{impactAnalysis.impactTasks} × 3 = {impactAnalysis.impactTasks * 3}</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  };

  const tabs = [
    { key: 'graph', label: '血缘图', icon: <GitBranch size={16} /> },
    { key: 'upstream', label: `上游依赖 (${lineageData?.upstream.length || 0})`, icon: <Database size={16} /> },
    { key: 'downstream', label: `下游影响 (${lineageData?.downstream.length || 0})`, icon: <TrendingUp size={16} /> },
    { key: 'impact', label: '影响分析', icon: <Activity size={16} /> },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <GitBranch size={20} className="text-primary" />
          <span>血缘追踪</span>
          <Badge status="info" size="sm">{metricCode}</Badge>
          <span className="text-gray-400">-</span>
          <span className="text-gray-700">{metricName}</span>
        </div>
      }
      size="lg"
      footer={
        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-500">
            数据来源: {lineageData?.upstream.length || 0} 个上游 → 当前指标 → {lineageData?.downstream.length || 0} 个下游
          </div>
          <Button variant="secondary" onClick={onClose}>
            关闭
          </Button>
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 size={32} className="animate-spin text-primary" />
          <span className="ml-3 text-gray-600">加载血缘数据中...</span>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex gap-2 border-b border-gray-200">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as TabType)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === tab.key
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          <div className="max-h-[60vh] overflow-y-auto">
            {activeTab === 'graph' && renderLineageGraph()}
            {activeTab === 'upstream' && renderUpstreamList()}
            {activeTab === 'downstream' && renderDownstreamList()}
            {activeTab === 'impact' && renderImpactAnalysis()}
          </div>
        </div>
      )}
    </Modal>
  );
};
