import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, Eye, Grid3X3, List, Download, X, FolderEdit, Tag } from 'lucide-react';
import { Badge } from '../components/common/Badge';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
import { metricApi, MetricDTO, catalogApi } from '@/services/metricApi';
import toast from 'react-hot-toast';

interface MetricItem {
  id: string;
  code: string;
  name: string;
  type: 'atomic' | 'derived';
  businessDomain: string;
  organization: string;
  timePeriod: string;
  owner: string;
  department: string;
  description: string;
  tags: string[];
  status: 'published' | 'draft' | 'deprecated';
  quality: 'high' | 'medium' | 'low';
  referenceCount: number;
  updateTime: string;
  isStarred: boolean;
}

const mapDTOToMetricItem = (dto: MetricDTO): MetricItem => ({
  id: String(dto.id),
  code: dto.metricCode,
  name: dto.metricName,
  type: (dto.metricType === 'derived' ? 'derived' : 'atomic') as 'atomic' | 'derived',
  businessDomain: dto.businessDomain,
  organization: dto.organization || '',
  timePeriod: dto.timePeriod || '',
  owner: dto.businessOwner || '',
  department: '',
  description: dto.description || '',
  tags: dto.tagNames || [],
  status: (dto.lifecycle === 'deprecated' ? 'deprecated' : dto.lifecycle === 'running' || dto.lifecycle === 'published' ? 'published' : 'draft') as 'published' | 'draft' | 'deprecated',
  quality: (dto.dataReliability || 'high') as 'high' | 'medium' | 'low',
  referenceCount: dto.viewCount,
  updateTime: dto.updatedAt || dto.createdAt,
  isStarred: false,
});

const businessDomains = ['全部', '销售管理', '生产管理', '采购管理', '库存管理', '质量管理', '设备管理'];
const allTags = ['核心指标', '运营指标', '财务指标', '安全指标'];

export const MetricsCatalog: React.FC = () => {
  const navigate = useNavigate();
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterDomain, setFilterDomain] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterQuality, setFilterQuality] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [batchCategory, setBatchCategory] = useState('');
  const [batchTags, setBatchTags] = useState<Set<string>>(new Set());
  const [metrics, setMetrics] = useState<MetricItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const data = await metricApi.list({ page: 1, size: 200 });
      setMetrics(data.records.map(mapDTOToMetricItem));
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '获取指标目录失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const filteredMetrics = useMemo(() => {
    return metrics.filter(m => {
      const matchKeyword = !searchKeyword ||
        (m.name || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (m.code || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (m.description || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        m.tags.some(t => t.includes(searchKeyword));
      const matchDomain = !filterDomain || m.businessDomain === filterDomain;
      const matchType = !filterType || m.type === filterType;
      const matchQuality = !filterQuality || m.quality === filterQuality;
      const matchStatus = !filterStatus || m.status === filterStatus;
      return matchKeyword && matchDomain && matchType && matchQuality && matchStatus;
    });
  }, [searchKeyword, filterDomain, filterType, filterQuality, filterStatus, metrics]);

  const isAllSelected = filteredMetrics.length > 0 && filteredMetrics.every(m => selectedIds.has(m.id));
  const isPartialSelected = !isAllSelected && filteredMetrics.some(m => selectedIds.has(m.id));

  const toggleSelectAll = useCallback(() => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredMetrics.map(m => m.id)));
    }
  }, [isAllSelected, filteredMetrics]);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const toggleStar = (id: string) => {
    setStarredIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBatchCategory = async () => {
    if (!batchCategory) return;
    try {
      const metricIds = Array.from(selectedIds).map((id: string) => Number(id));
      await metricApi.batchClassify({ metricIds, businessDomain: batchCategory });
      await fetchMetrics();
      setShowCategoryModal(false);
      setBatchCategory('');
      clearSelection();
      toast.success('批量修改分类成功');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '批量修改分类失败');
    }
  };

  const handleBatchTags = async () => {
    if (batchTags.size === 0) return;
    try {
      const metricIds = Array.from(selectedIds).map((id: string) => Number(id));
      await metricApi.batchTag({ metricIds, tagIds: Array.from(batchTags).map(Number), replace: false });
      await fetchMetrics();
      setShowTagModal(false);
      setBatchTags(new Set());
      clearSelection();
      toast.success('批量添加标签成功');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '批量添加标签失败');
    }
  };

  const handleBatchExport = () => {
    const selectedMetrics = metrics.filter(m => selectedIds.has(m.id));
    if (selectedMetrics.length === 0) return;
    const headers = ['指标编码', '指标名称', '类型', '业务域', '组织', '统计周期', '负责人', '部门', '描述', '标签', '状态', '可信度', '引用次数', '更新时间'];
    const rows = selectedMetrics.map(m => [
      m.code,
      m.name,
      m.type === 'atomic' ? '原始指标' : '衍生指标',
      m.businessDomain,
      m.organization,
      m.timePeriod,
      m.owner,
      m.department,
      `"${m.description}"`,
      `"${m.tags.join(',')}"`,
      m.status === 'published' ? '已发布' : m.status === 'draft' ? '草稿' : '已废弃',
      m.quality === 'high' ? '高可信' : m.quality === 'medium' ? '中可信' : '低可信',
      String(m.referenceCount),
      m.updateTime,
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `指标导出_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    clearSelection();
  };

  const getStatusBadge = (status: MetricItem['status']) => {
    const map: Record<MetricItem['status'], { label: string; type: 'success' | 'warning' | 'error' }> = {
      published: { label: '已发布', type: 'success' },
      draft: { label: '草稿', type: 'warning' },
      deprecated: { label: '已废弃', type: 'error' },
    };
    const c = map[status];
    return <Badge status={c.type}>{c.label}</Badge>;
  };

  const getQualityBadge = (quality: MetricItem['quality']) => {
    const map: Record<MetricItem['quality'], { label: string; type: 'success' | 'warning' | 'error' }> = {
      high: { label: '高可信', type: 'success' },
      medium: { label: '中可信', type: 'warning' },
      low: { label: '低可信', type: 'error' },
    };
    const c = map[quality];
    return <Badge status={c.type}>{c.label}</Badge>;
  };

  const getTypeBadge = (type: MetricItem['type']) => {
    return type === 'atomic'
      ? <Badge status="info">原始指标</Badge>
      : <Badge status="default">衍生指标</Badge>;
  };

  const domainStats = useMemo(() => {
    const stats: Record<string, number> = {};
    metrics.forEach(m => {
      stats[m.businessDomain] = (stats[m.businessDomain] || 0) + 1;
    });
    return Object.entries(stats).sort((a, b) => b[1] - a[1]);
  }, [metrics]);

  const checkboxClass = (checked: boolean) =>
    `w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer ${checked ? 'accent-emerald-600' : ''}`;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">指标目录</h1>
        <p className="text-sm text-gray-500 mt-1">发现、搜索和浏览平台中的所有指标资产</p>
      </div>

      {selectedIds.size > 0 && (
        <div className="mb-4 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-emerald-800">
              已选 <span className="text-emerald-600 font-bold">{selectedIds.size}</span> 个指标
            </span>
            <div className="h-4 w-px bg-emerald-300" />
            <button
              onClick={() => setShowCategoryModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-emerald-700 hover:bg-emerald-100 rounded-md transition-colors"
            >
              <FolderEdit size={14} />
              批量修改分类
            </button>
            <button
              onClick={() => setShowTagModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-emerald-700 hover:bg-emerald-100 rounded-md transition-colors"
            >
              <Tag size={14} />
              批量添加标签
            </button>
            <button
              onClick={handleBatchExport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-emerald-700 hover:bg-emerald-100 rounded-md transition-colors"
            >
              <Download size={14} />
              批量导出
            </button>
          </div>
          <button
            onClick={clearSelection}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={14} />
            取消选择
          </button>
        </div>
      )}

      <Modal
        open={showCategoryModal}
        onClose={() => { setShowCategoryModal(false); setBatchCategory(''); }}
        title="批量修改分类"
        footer={
          <div className="flex justify-end gap-3">
            <button
              onClick={() => { setShowCategoryModal(false); setBatchCategory(''); }}
              className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              取消
            </button>
            <button
              onClick={handleBatchCategory}
              disabled={!batchCategory}
              className="px-4 py-2 text-sm text-white bg-emerald-600 rounded-md hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              确认修改
            </button>
          </div>
        }
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            将 <span className="font-medium text-gray-700">{selectedIds.size}</span> 个指标的业务域修改为：
          </p>
          <Select
            value={batchCategory}
            onChange={(val) => setBatchCategory(val as string)}
            options={businessDomains.filter(d => d !== '全部').map(d => ({ value: d, label: d }))}
            placeholder="请选择业务域"
          />
        </div>
      </Modal>

      <Modal
        open={showTagModal}
        onClose={() => { setShowTagModal(false); setBatchTags(new Set()); }}
        title="批量添加标签"
        footer={
          <div className="flex justify-end gap-3">
            <button
              onClick={() => { setShowTagModal(false); setBatchTags(new Set()); }}
              className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              取消
            </button>
            <button
              onClick={handleBatchTags}
              disabled={batchTags.size === 0}
              className="px-4 py-2 text-sm text-white bg-emerald-600 rounded-md hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              确认添加
            </button>
          </div>
        }
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            为 <span className="font-medium text-gray-700">{selectedIds.size}</span> 个指标追加以下标签：
          </p>
          <div className="flex flex-wrap gap-2">
            {allTags.map(tag => (
              <button
                key={tag}
                onClick={() => {
                  setBatchTags(prev => {
                    const next = new Set(prev);
                    if (next.has(tag)) next.delete(tag);
                    else next.add(tag);
                    return next;
                  });
                }}
                className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                  batchTags.has(tag)
                    ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                    : 'bg-gray-100 text-gray-600 border border-transparent hover:bg-gray-200'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </Modal>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">业务域分布</h3>
            <div className="space-y-2">
              {domainStats.map(([domain, count]) => (
                <button
                  key={domain}
                  onClick={() => setFilterDomain(filterDomain === domain ? '' : domain)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                    filterDomain === domain ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-gray-50 text-gray-600'
                  }`}
                >
                  <span>{domain}</span>
                  <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">{count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">我的收藏</h3>
            <div className="space-y-2">
              {metrics.filter(m => starredIds.has(m.id)).map(m => (
                <button
                  key={m.id}
                  onClick={() => navigate(`/metric/profile/${m.id}`)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors text-left"
                >
                  <Star size={14} className="text-yellow-500 fill-yellow-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium text-gray-900 truncate">{m.name}</div>
                    <div className="text-xs text-gray-400 font-mono">{m.code}</div>
                  </div>
                </button>
              ))}
              {starredIds.size === 0 && (
                <p className="text-sm text-gray-400 text-center py-4">暂无收藏</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">热门标签</h3>
            <div className="flex flex-wrap gap-2">
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => setSearchKeyword(tag)}
                  className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="搜索指标名称、编码、描述、标签..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={filterType}
                  onChange={(val) => setFilterType(val as string)}
                  options={[
                    { value: '', label: '全部类型' },
                    { value: 'atomic', label: '原始指标' },
                    { value: 'derived', label: '衍生指标' },
                  ]}
                />
                <Select
                  value={filterQuality}
                  onChange={(val) => setFilterQuality(val as string)}
                  options={[
                    { value: '', label: '全部可信度' },
                    { value: 'high', label: '高可信' },
                    { value: 'medium', label: '中可信' },
                    { value: 'low', label: '低可信' },
                  ]}
                />
                <Select
                  value={filterStatus}
                  onChange={(val) => setFilterStatus(val as string)}
                  options={[
                    { value: '', label: '全部状态' },
                    { value: 'published', label: '已发布' },
                    { value: 'draft', label: '草稿' },
                    { value: 'deprecated', label: '已废弃' },
                  ]}
                />
                <div className="flex border border-gray-300 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setViewMode('card')}
                    className={`p-2 ${viewMode === 'card' ? 'bg-emerald-50 text-emerald-600' : 'text-gray-400 hover:bg-gray-50'}`}
                  >
                    <Grid3X3 size={18} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 ${viewMode === 'list' ? 'bg-emerald-50 text-emerald-600' : 'text-gray-400 hover:bg-gray-50'}`}
                  >
                    <List size={18} />
                  </button>
                </div>
              </div>
            </div>

            <div className="text-sm text-gray-500 mb-4">
              共找到 <span className="font-medium text-gray-900">{filteredMetrics.length}</span> 个指标
            </div>

            {viewMode === 'card' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredMetrics.map(metric => (
                  <div
                    key={metric.id}
                    onClick={() => navigate(`/metric/profile/${metric.id}`)}
                    className="border border-gray-200 rounded-lg p-4 hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer relative"
                  >
                    <div className="absolute top-3 left-3 z-10">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(metric.id)}
                        onChange={(e) => { e.stopPropagation(); toggleSelect(metric.id); }}
                        onClick={(e) => e.stopPropagation()}
                        className={checkboxClass(selectedIds.has(metric.id))}
                      />
                    </div>
                    <div className="flex items-start justify-between mb-2 pl-6">
                      <div className="flex items-center gap-2">
                        {getTypeBadge(metric.type)}
                        {getStatusBadge(metric.status)}
                        {getQualityBadge(metric.quality)}
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleStar(metric.id); }}
                        className="p-1 hover:bg-gray-100 rounded"
                      >
                        <Star
                          size={16}
                          className={starredIds.has(metric.id) ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}
                        />
                      </button>
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1 pl-6">{metric.name}</h3>
                    <p className="text-xs text-gray-500 font-mono mb-2 pl-6">{metric.code}</p>
                    <p className="text-sm text-gray-600 mb-3 pl-6 line-clamp-2">{metric.description}</p>
                    <div className="flex items-center justify-between pl-6">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400">{metric.businessDomain}</span>
                        <span className="text-xs text-gray-300">|</span>
                        <span className="text-xs text-gray-400">{metric.timePeriod}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-400">
                        <Eye size={12} />
                        <span>{metric.referenceCount}次引用</span>
                      </div>
                    </div>
                    {metric.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2 pl-6">
                        {metric.tags.map(tag => (
                          <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded text-xs">{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          ref={(el) => {
                            if (el) el.indeterminate = isPartialSelected;
                          }}
                          checked={isAllSelected}
                          onChange={toggleSelectAll}
                          className={checkboxClass(isAllSelected)}
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">指标</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">类型</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">业务域</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">可信度</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">引用</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">状态</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredMetrics.map(metric => (
                      <tr
                        key={metric.id}
                        onClick={() => navigate(`/metric/profile/${metric.id}`)}
                        className={`hover:bg-gray-50 cursor-pointer ${selectedIds.has(metric.id) ? 'bg-emerald-50' : ''}`}
                      >
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(metric.id)}
                            onChange={() => toggleSelect(metric.id)}
                            className={checkboxClass(selectedIds.has(metric.id))}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button onClick={(e) => { e.stopPropagation(); toggleStar(metric.id); }}>
                              <Star size={14} className={starredIds.has(metric.id) ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'} />
                            </button>
                            <div>
                              <div className="font-medium text-gray-900">{metric.name}</div>
                              <div className="text-xs text-gray-500 font-mono">{metric.code}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">{getTypeBadge(metric.type)}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{metric.businessDomain}</td>
                        <td className="px-4 py-3">{getQualityBadge(metric.quality)}</td>
                        <td className="px-4 py-3 text-sm text-gray-500">{metric.referenceCount}</td>
                        <td className="px-4 py-3">{getStatusBadge(metric.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {filteredMetrics.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <Search size={48} className="mx-auto mb-3 text-gray-300" />
                <p>未找到匹配的指标</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
