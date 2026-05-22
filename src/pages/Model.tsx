import React, { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { 
  GitBranch, 
  Filter,
  Plus,
  Minus,
  ArrowUpRight,
  ArrowDownRight,
  GitMerge,
  Target,
  Zap,
  Building2
} from 'lucide-react';
import { metricApi, MetricDTO } from '@/services/metricApi';
import { organizationApi, OrganizationDTO } from '@/services/systemApi';
import toast from 'react-hot-toast';

interface MetricNode {
  id: string;
  name: string;
  type: 'atomic' | 'derived';
  formula?: string;
  description: string;
  category: string;
  organizationId: string;
  organizationName: string;
  level: number;
  createdAt: string;
  x: number;
  y: number;
}

interface MetricEdge {
  id: string;
  source: string;
  target: string;
  type: 'derived' | 'causal' | 'independent';
}

export const Model: React.FC = () => {
  const [nodes, setNodes] = useState<MetricNode[]>([]);
  const [edges, setEdges] = useState<MetricEdge[]>([]);
  const [loading, setLoading] = useState(false);
  const [organizations, setOrganizations] = useState<OrganizationDTO[]>([]);
  const [selectedNode, setSelectedNode] = useState<MetricNode | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterOrg, setFilterOrg] = useState<string>('all');
  const [relationFilter, setRelationFilter] = useState<string>('all');
  const [zoom, setZoom] = useState(1);

  const mapDtoToNode = (dto: MetricDTO, index: number): MetricNode => {
    const isDerived = dto.metricType === 'derived';
    const col = index % 4;
    const row = Math.floor(index / 4);
    return {
      id: `metric-${dto.id}`,
      name: dto.metricName,
      type: isDerived ? 'derived' : 'atomic',
      formula: dto.sqlCalculate || undefined,
      description: dto.description || '',
      category: dto.businessDomain || '其他',
      organizationId: dto.organization || '',
      organizationName: dto.organization || '',
      level: isDerived ? (dto.relatedAtomicMetricIds?.length ? 1 : 2) : 0,
      createdAt: dto.createdAt?.split('T')[0] || '',
      x: 50 + col * 250,
      y: 100 + row * 120,
    };
  };

  const buildEdges = (metricNodes: MetricNode[], dtos: MetricDTO[]): MetricEdge[] => {
    const edgeList: MetricEdge[] = [];
    const nodeMap = new Map(metricNodes.map(n => [n.id, n]));
    dtos.forEach(dto => {
      if (dto.relatedAtomicMetricIds && dto.relatedAtomicMetricIds.length > 0) {
        dto.relatedAtomicMetricIds.forEach(srcId => {
          const sourceNode = nodeMap.get(`metric-${srcId}`);
          const targetNode = nodeMap.get(`metric-${dto.id}`);
          if (sourceNode && targetNode) {
            edgeList.push({
              id: `e-${srcId}-${dto.id}`,
              source: `metric-${srcId}`,
              target: `metric-${dto.id}`,
              type: 'derived',
            });
          }
        });
      }
    });
    return edgeList;
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = await metricApi.list({ page: 1, size: 100 });
      const metricNodes = result.records.map(mapDtoToNode);
      const metricEdges = buildEdges(metricNodes, result.records);
      setNodes(metricNodes);
      setEdges(metricEdges);
    } catch (error: unknown) {
      toast.error('获取指标流向数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    organizationApi.list().then(setOrganizations).catch(() => {});
  }, []);

  const filteredNodes = useMemo(() => {
    return nodes.filter(node => {
      if (filterCategory !== 'all' && !node.category.includes(filterCategory)) return false;
      if (filterType !== 'all' && node.type !== filterType) return false;
      if (filterOrg !== 'all' && node.organizationId !== filterOrg) return false;
      return true;
    });
  }, [nodes, filterCategory, filterType, filterOrg]);

  const filteredEdges = useMemo(() => {
    const nodeIds = new Set(filteredNodes.map(n => n.id));
    return edges.filter(edge => {
      if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) return false;
      if (relationFilter !== 'all' && edge.type !== relationFilter) return false;
      return true;
    });
  }, [edges, filteredNodes, relationFilter]);

  const getNodeConnections = (nodeId: string) => {
    const upstream = edges.filter(e => e.target === nodeId).map(e => e.source);
    const downstream = edges.filter(e => e.source === nodeId).map(e => e.target);
    return { upstream, downstream };
  };

  const getEdgeColor = (type: string) => {
    switch (type) {
      case 'derived': return '#10B981';
      case 'causal': return '#F59E0B';
      case 'independent': return '#6B7280';
      default: return '#9CA3AF';
    }
  };

  const getNodeColor = (type: string, category: string) => {
    if (type === 'derived') return { bg: '#FEF3C7', border: '#F59E0B', icon: '#F59E0B' };
    switch (category) {
      case '交易': return { bg: '#DCFCE7', border: '#22C55E', icon: '#22C55E' };
      case '用户': return { bg: '#DBEAFE', border: '#3B82F6', icon: '#3B82F6' };
      case '流量': return { bg: '#F3E8FF', border: '#A855F7', icon: '#A855F7' };
      case '转化': return { bg: '#FEE2E2', border: '#EF4444', icon: '#EF4444' };
      case '综合': return { bg: '#E0E7FF', border: '#6366F1', icon: '#6366F1' };
      default: return { bg: '#F3F4F6', border: '#6B7280', icon: '#6B7280' };
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Card>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <GitBranch size={22} className="text-primary" />
            <h2 className="text-lg font-semibold text-gray-900">指标流向</h2>
            <Badge status="info">{filteredNodes.length} 指标</Badge>
            <Badge status="warning">{filteredEdges.length} 关系</Badge>
          </div>
        </div>
      </Card>

      <Card noPadding>
        <div className="p-4 border-b bg-gray-50 flex flex-wrap gap-6 items-center">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">类型：</span>
            {['all', 'atomic', 'derived'].map(type => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 text-sm rounded transition-colors ${
                  filterType === type ? 'bg-primary text-white' : 'bg-white border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {type === 'all' ? '全部' : type === 'atomic' ? '原子' : '衍生'}
              </button>
            ))}
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">分类：</span>
            {['all', '交易', '用户', '流量', '转化', '综合'].map(cat => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 text-sm rounded transition-colors ${
                  filterCategory === cat ? 'bg-primary text-white' : 'bg-white border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {cat === 'all' ? '全部' : cat}
              </button>
            ))}
          </div>
          
          <div className="flex items-center gap-2">
            <Building2 size={16} className="text-gray-500" />
            <span className="text-sm font-medium">组织：</span>
            <select
              value={filterOrg}
              onChange={(e) => setFilterOrg(e.target.value)}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded bg-white"
            >
              <option value="all">全部组织</option>
              {organizations.map(org => (
                <option key={org.id} value={String(org.id)}>{org.orgName}</option>
              ))}
            </select>
          </div>
          
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-sm font-medium">关系：</span>
            {[
              { type: 'all', label: '全部' },
              { type: 'derived', label: '计算' },
              { type: 'causal', label: '因果' }
            ].map(({ type, label }) => (
              <button
                key={type}
                onClick={() => setRelationFilter(type)}
                className={`px-3 py-1.5 text-sm rounded transition-colors ${
                  relationFilter === type ? 'bg-primary text-white' : 'bg-white border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          
          <div className="flex items-center gap-1 border border-gray-300 rounded">
            <button onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} className="p-2 hover:bg-gray-100 rounded-l">
              <Minus size={16} />
            </button>
            <span className="px-3 text-sm">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(z => Math.min(2, z + 0.1))} className="p-2 hover:bg-gray-100 rounded-r">
              <Plus size={16} />
            </button>
          </div>
        </div>

        <div className="relative overflow-auto bg-gradient-to-br from-gray-50 via-blue-50/20 to-purple-50/20" style={{ height: '750px' }}>
          <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }} className="p-8">
            <svg width="900" height="900" className="bg-white/50 rounded-lg shadow-sm">
              {filteredEdges.map(edge => {
                const source = nodes.find(n => n.id === edge.source);
                const target = nodes.find(n => n.id === edge.target);
                if (!source || !target) return null;
                
                return (
                  <g key={edge.id} className="transition-all duration-300">
                    <defs>
                      <marker
                        id={`arrow-${edge.id}`}
                        markerWidth="10"
                        markerHeight="7"
                        refX="9"
                        refY="3.5"
                        orient="auto"
                      >
                        <polygon points="0 0, 10 3.5, 0 7" fill={getEdgeColor(edge.type)} />
                      </marker>
                    </defs>
                    <path
                      d={`M ${source.x + 130} ${source.y + 30} 
                          Q ${(source.x + 130 + target.x) / 2} ${source.y + 30},
                            ${(source.x + 130 + target.x) / 2} ${(source.y + 30 + target.y + 30) / 2}
                          T ${target.x} ${target.y + 30}`}
                      stroke={getEdgeColor(edge.type)}
                      strokeWidth="2"
                      strokeDasharray={edge.type === 'causal' ? '6,3' : edge.type === 'independent' ? '3,3' : '0'}
                      fill="none"
                      markerEnd={`url(#arrow-${edge.id})`}
                      opacity="0.6"
                    />
                  </g>
                );
              })}
              
              {filteredNodes.map(node => {
                const colors = getNodeColor(node.type, node.category);
                const { upstream, downstream } = getNodeConnections(node.id);
                
                return (
                  <g
                    key={node.id}
                    onClick={() => { setSelectedNode(node); setDetailModalOpen(true); }}
                    className="cursor-pointer"
                  >
                    <rect
                      x={node.x}
                      y={node.y}
                      width="130"
                      height="70"
                      rx="8"
                      fill={colors.bg}
                      stroke={colors.border}
                      strokeWidth="2"
                      className="transition-all duration-200 hover:shadow-lg"
                      filter="url(#shadow)"
                    />
                    
                    <defs>
                      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.1"/>
                      </filter>
                    </defs>
                    
                    <circle cx={node.x + 110} cy={node.y + 20} r="10" fill={colors.icon} opacity="0.2" />
                    <text
                      x={node.x + 110}
                      y={node.y + 24}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill={colors.icon}
                    >
                      {node.type === 'derived' ? '算' : '原'}
                    </text>
                    
                    <text x={node.x + 12} y={node.y + 26} fontSize="14" fontWeight="600" fill="#111827">
                      {node.name}
                    </text>
                    
                    <text x={node.x + 12} y={node.y + 45} fontSize="11" fill="#6B7280">
                      {node.organizationName}
                    </text>
                    
                    <text x={node.x + 12} y={node.y + 60} fontSize="10" fill="#9CA3AF">
                      {upstream.length}上游 · {downstream.length}下游
                    </text>
                  </g>
                );
              })}
            </svg>
            
            <div className="absolute bottom-6 right-6 bg-white/95 backdrop-blur rounded-xl shadow-lg p-4 border">
              <h4 className="text-sm font-medium mb-3 text-gray-700">关系类型说明</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <svg width="40" height="2"><line x1="0" y1="1" x2="40" y2="1" stroke="#10B981" strokeWidth="2"/></svg>
                  <span className="text-xs text-gray-600">计算关系（衍生指标计算）</span>
                </div>
                <div className="flex items-center gap-3">
                  <svg width="40" height="2"><line x1="0" y1="1" x2="40" y2="1" stroke="#F59E0B" strokeWidth="2" strokeDasharray="6,3"/></svg>
                  <span className="text-xs text-gray-600">因果关系（业务影响）</span>
                </div>
                <div className="flex items-center gap-3">
                  <svg width="40" height="2"><line x1="0" y1="1" x2="40" y2="1" stroke="#6B7280" strokeWidth="2" strokeDasharray="3,3"/></svg>
                  <span className="text-xs text-gray-600">独立关系（无直接关系）</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card title="关系说明">
          <div className="space-y-3">
            <div className="p-3 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center gap-2 mb-1">
                <GitMerge size={16} className="text-green-600" />
                <span className="font-medium text-sm text-green-800">计算关系</span>
              </div>
              <p className="text-xs text-green-700">衍生指标由哪些原子指标计算得出</p>
            </div>
            <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="flex items-center gap-2 mb-1">
                <Zap size={16} className="text-yellow-600" />
                <span className="font-medium text-sm text-yellow-800">因果关系</span>
              </div>
              <p className="text-xs text-yellow-700">指标A变化会影响指标B</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex items-center gap-2 mb-1">
                <Target size={16} className="text-gray-600" />
                <span className="font-medium text-sm text-gray-800">独立关系</span>
              </div>
              <p className="text-xs text-gray-700">指标之间无直接关系</p>
            </div>
          </div>
        </Card>

        <Card title="统计概览">
          <div className="space-y-3">
            <div className="flex justify-between"><span className="text-sm text-gray-600">原子指标</span><Badge status="success">{nodes.filter(n => n.type === 'atomic').length}</Badge></div>
            <div className="flex justify-between"><span className="text-sm text-gray-600">衍生指标</span><Badge status="warning">{nodes.filter(n => n.type === 'derived').length}</Badge></div>
            <div className="flex justify-between"><span className="text-sm text-gray-600">计算关系</span><Badge status="success">{edges.filter(e => e.type === 'derived').length}</Badge></div>
            <div className="flex justify-between"><span className="text-sm text-gray-600">因果关系</span><Badge status="warning">{edges.filter(e => e.type === 'causal').length}</Badge></div>
          </div>
        </Card>
      </div>

      <Modal open={detailModalOpen} onClose={() => setDetailModalOpen(false)} title={selectedNode?.name || '指标详情'} size="lg">
        {selectedNode && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-gray-50 to-blue-50 rounded-lg border">
              <div className={`w-16 h-16 rounded-xl flex items-center justify-center ${
                selectedNode.type === 'derived' ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'
              }`}>
                <span className="text-2xl font-bold">{selectedNode.type === 'derived' ? '算' : '原'}</span>
              </div>
              <div>
                <h3 className="text-2xl font-bold">{selectedNode.name}</h3>
                <div className="flex gap-2 mt-2">
                  <Badge status={selectedNode.type === 'derived' ? 'warning' : 'success'}>
                    {selectedNode.type === 'derived' ? '衍生指标' : '原子指标'}
                  </Badge>
                  <Badge status="default">{selectedNode.category}</Badge>
                  <Badge status="info">{selectedNode.organizationName}</Badge>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                <Building2 size={16} className="text-primary" />
                业务描述
              </h4>
              <p className="text-sm text-gray-600 leading-relaxed">{selectedNode.description}</p>
            </div>

            {selectedNode.formula && (
              <div>
                <h4 className="text-sm font-medium mb-2">计算公式</h4>
                <div className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg border border-yellow-200">
                  <code className="text-lg font-mono text-gray-800">{selectedNode.formula}</code>
                </div>
              </div>
            )}

            {(() => {
              const { upstream, downstream } = getNodeConnections(selectedNode.id);
              return (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                      <ArrowUpRight size={16} className="text-green-500" />
                      上游依赖 ({upstream.length})
                    </h4>
                    <div className="space-y-2">
                      {upstream.length > 0 ? upstream.map(id => {
                        const node = nodes.find(n => n.id === id);
                        return node ? (
                          <div key={id} className="p-3 bg-green-50 rounded-lg border border-green-200 text-sm cursor-pointer hover:bg-green-100" onClick={() => { setSelectedNode(node); setDetailModalOpen(true); }}>
                            <div className="font-medium">{node.name}</div>
                            <div className="text-xs text-gray-500 mt-1">{node.organizationName}</div>
                          </div>
                        ) : null;
                      }) : <p className="text-sm text-gray-500 italic p-3">无上游依赖（根节点）</p>}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                      <ArrowDownRight size={16} className="text-orange-500" />
                      下游应用 ({downstream.length})
                    </h4>
                    <div className="space-y-2">
                      {downstream.length > 0 ? downstream.map(id => {
                        const node = nodes.find(n => n.id === id);
                        return node ? (
                          <div key={id} className="p-3 bg-yellow-50 rounded-lg border border-yellow-200 text-sm cursor-pointer hover:bg-yellow-100" onClick={() => { setSelectedNode(node); setDetailModalOpen(true); }}>
                            <div className="font-medium">{node.name}</div>
                            <div className="text-xs text-gray-500 mt-1">{node.organizationName}</div>
                          </div>
                        ) : null;
                      }) : <p className="text-sm text-gray-500 italic p-3">无下游应用（终端节点）</p>}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="flex justify-between pt-4 border-t text-sm text-gray-500">
              <span>创建时间：{selectedNode.createdAt}</span>
              <span>指标ID：{selectedNode.id}</span>
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button variant="secondary" onClick={() => setDetailModalOpen(false)}>关闭</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
