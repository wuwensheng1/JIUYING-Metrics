import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Select } from '@/components/common/Select';
import { Table } from '@/components/common/Table';
import {
  Plus,
  Search,
  Eye,
  Edit2,
  Box,
  GitBranch,
  CheckCircle,
  XCircle,
  Clock,
  Code2,
  BarChart3,
  TrendingUp,
  Layers,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { aiModelApi, AiModelDTO } from '@/services/aiModelApi';

type ModelStatus = 'developing' | 'testing' | 'online' | 'offline' | 'registered' | 'draft' | 'active' | 'inactive' | 'deprecated';
type ModelType = 'classification' | 'regression' | 'clustering' | 'nlp' | 'recommendation';

interface ModelVersion {
  version: string;
  status: ModelStatus;
  accuracy: number;
  createdAt: string;
  description: string;
}

interface Model {
  id: number;
  name: string;
  version: string;
  type: ModelType;
  relatedMetrics: string[];
  status: ModelStatus;
  accuracy: number;
  createdAt: string;
  versions: ModelVersion[];
  description: string;
}

const modelStatusConfig: Record<ModelStatus, { label: string; status: 'success' | 'warning' | 'error' | 'info' | 'default' }> = {
  developing: { label: '开发中', status: 'info' },
  testing: { label: '测试中', status: 'warning' },
  online: { label: '已上线', status: 'success' },
  offline: { label: '已下线', status: 'default' },
  registered: { label: '已注册', status: 'info' },
  draft: { label: '草稿', status: 'default' },
  active: { label: '活跃', status: 'success' },
  inactive: { label: '未激活', status: 'default' },
  deprecated: { label: '已废弃', status: 'error' },
};

const getStatusConfig = (status: string): { label: string; status: 'success' | 'warning' | 'error' | 'info' | 'default' } => {
  return modelStatusConfig[status as ModelStatus] || { label: status || '未知', status: 'default' as const };
};

const modelTypeConfig: Record<ModelType, { label: string; color: string }> = {
  classification: { label: '分类', color: 'bg-blue-100 text-blue-700' },
  regression: { label: '回归', color: 'bg-green-100 text-green-700' },
  clustering: { label: '聚类', color: 'bg-purple-100 text-purple-700' },
  nlp: { label: 'NLP', color: 'bg-orange-100 text-orange-700' },
  recommendation: { label: '推荐', color: 'bg-pink-100 text-pink-700' },
};

const modelTypeOptions = [
  { value: '', label: '全部类型' },
  { value: 'classification', label: '分类' },
  { value: 'regression', label: '回归' },
  { value: 'clustering', label: '聚类' },
  { value: 'nlp', label: 'NLP' },
  { value: 'recommendation', label: '推荐' },
];

const modelStatusOptions = [
  { value: '', label: '全部状态' },
  { value: 'developing', label: '开发中' },
  { value: 'testing', label: '测试中' },
  { value: 'online', label: '已上线' },
  { value: 'offline', label: '已下线' },
];

export const ModelRegistry: React.FC = () => {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingModel, setEditingModel] = useState<Model | null>(null);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(false);
  const pageSize = 10;

  const mapDtoToModel = (dto: AiModelDTO): Model => ({
    id: dto.id,
    name: dto.modelName,
    version: dto.version || '',
    type: (dto.modelType as ModelType) || 'classification',
    relatedMetrics: dto.metricBindings
      ? dto.metricBindings.map(b => b.metricName || String(b.metricId))
      : [],
    status: (dto.status as ModelStatus) || 'developing',
    accuracy: dto.accuracy ?? 0,
    createdAt: dto.createdAt?.split('T')[0] || '',
    versions: (dto.versions || []).map(v => ({ ...v, status: v.status as ModelStatus })),
    description: dto.description || '',
  });

  const fetchModels = async () => {
    setLoading(true);
    try {
      const result = await aiModelApi.list(currentPage, pageSize);
      const mapped = (result.records || []).map(mapDtoToModel);
      setModels(mapped);
      setTotalRecords(result.total);
    } catch (error: unknown) {
      toast.error('获取模型列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, [currentPage, filterStatus]);

  const filteredModels = models.filter((model) => {
    const matchKeyword =
      !searchKeyword ||
      (model.name || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (model.description || '').toLowerCase().includes(searchKeyword.toLowerCase());
    const matchType = !filterType || model.type === filterType;
    return matchKeyword && matchType;
  });

  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));

  const stats = {
    total: totalRecords,
    online: models.filter((m) => m.status === 'online').length,
    testing: models.filter((m) => m.status === 'testing').length,
    developing: models.filter((m) => m.status === 'developing').length,
  };

  const [formData, setFormData] = useState({
    name: '',
    type: 'classification' as ModelType,
    description: '',
    relatedMetrics: '',
  });

  const handleViewDetail = (model: Model) => {
    setSelectedModel(model);
    setDetailModalOpen(true);
  };

  const handleViewVersions = (model: Model) => {
    setSelectedModel(model);
    setVersionModalOpen(true);
  };

  const handleAdd = () => {
    setEditingModel(null);
    setFormData({
      name: '',
      type: 'classification',
      description: '',
      relatedMetrics: '',
    });
    setAddModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      toast.error('请填写模型名称');
      return;
    }
    try {
      if (editingModel) {
        await aiModelApi.update(editingModel.id, {
          modelName: formData.name,
          modelType: formData.type,
          description: formData.description,
          metricBindings: formData.relatedMetrics,
        });
        toast.success('模型更新成功');
      } else {
        await aiModelApi.create({
          modelName: formData.name,
          modelType: formData.type,
          description: formData.description,
          metricBindings: formData.relatedMetrics,
        });
        toast.success('模型创建成功');
      }
      setAddModalOpen(false);
      setEditingModel(null);
      fetchModels();
    } catch (error: unknown) {
      toast.error(editingModel ? '模型更新失败' : '模型创建失败');
    }
  };

  const columns = [
    {
      key: 'name',
      title: '模型名称',
      width: 180,
      render: (value: string, row: Model) => (
        <div className="flex items-center gap-2">
          <Box size={16} className="text-indigo-500" />
          <div>
            <div className="font-medium text-gray-900">{value}</div>
            <div className="text-xs text-gray-500">{row.version}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      title: '类型',
      width: 100,
      render: (value: ModelType) => (
        <span className={`px-2 py-1 rounded text-xs ${modelTypeConfig[value]?.color || 'bg-gray-100 text-gray-700'}`}>
          {modelTypeConfig[value]?.label || value}
        </span>
      ),
    },
    {
      key: 'relatedMetrics',
      title: '关联指标',
      width: 220,
      render: (value: string[]) => (
        <div className="flex flex-wrap gap-1">
          {(value || []).slice(0, 2).map((m) => (
            <Badge key={m} status="info" size="sm">{m}</Badge>
          ))}
          {(value || []).length > 2 && (
            <Badge status="default" size="sm">+{(value || []).length - 2}</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (value: ModelStatus) => {
        const cfg = getStatusConfig(value);
        return (
          <Badge status={cfg.status}>
            {cfg.label}
          </Badge>
        );
      },
    },
    {
      key: 'accuracy',
      title: '准确率',
      width: 100,
      render: (value: number, row: Model) => (
        <div className="flex items-center gap-1">
          <TrendingUp size={14} className={value >= 90 ? 'text-green-500' : value >= 80 ? 'text-yellow-500' : 'text-gray-400'} />
          <span className={`font-medium ${value >= 90 ? 'text-green-600' : value >= 80 ? 'text-yellow-600' : 'text-gray-500'}`}>
            {value > 0 ? `${value}%` : '-'}
          </span>
        </div>
      ),
    },
    {
      key: 'createdAt',
      title: '创建时间',
      width: 120,
      render: (value: string) => (
        <span className="text-sm text-gray-500">{value}</span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 200,
      render: (_: unknown, row: Model) => (
        <div className="flex items-center gap-2">
          <Button variant="text" size="sm" onClick={() => handleViewDetail(row)}>
            <Eye size={16} />
            详情
          </Button>
          <Button variant="text" size="sm" onClick={() => handleViewVersions(row)}>
            <GitBranch size={16} />
            版本
          </Button>
          <Button variant="text" size="sm" onClick={() => { setEditingModel(row); setFormData({ name: row.name, type: row.type, description: row.description, relatedMetrics: row.relatedMetrics.join(',') }); setAddModalOpen(true); }}>
            <Edit2 size={16} />
            编辑
          </Button>
          <Button variant="text" size="sm" onClick={() => { aiModelApi.delete(row.id).then(() => { toast.success('删除成功'); fetchModels(); }).catch(() => toast.error('删除失败')); }}>
            <Trash2 size={16} />
            删除
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">模型注册中心</h1>
          <p className="text-sm text-gray-500 mt-1">管理和注册模型及其版本生命周期</p>
        </div>
        <Button onClick={handleAdd}>
          <Plus size={18} className="mr-1" />
          新增模型
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-indigo-200 flex items-center justify-center">
              <Box size={24} className="text-indigo-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-indigo-900">{stats.total}</div>
              <div className="text-sm text-indigo-700">模型总数</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-green-200 flex items-center justify-center">
              <CheckCircle size={24} className="text-green-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-900">{stats.online}</div>
              <div className="text-sm text-green-700">已上线</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-yellow-200 flex items-center justify-center">
              <Clock size={24} className="text-yellow-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-yellow-900">{stats.testing}</div>
              <div className="text-sm text-yellow-700">测试中</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-blue-200 flex items-center justify-center">
              <Code2 size={24} className="text-blue-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-900">{stats.developing}</div>
              <div className="text-sm text-blue-700">开发中</div>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="搜索模型名称..."
                value={searchKeyword}
                onChange={(e) => { setSearchKeyword(e.target.value); setCurrentPage(1); }}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-64"
              />
            </div>
            <Select
              value={filterType}
              onChange={(val) => { setFilterType(val as string); setCurrentPage(1); }}
              options={modelTypeOptions}
            />
            <Select
              value={filterStatus}
              onChange={(val) => { setFilterStatus(val as string); setCurrentPage(1); }}
              options={modelStatusOptions}
            />
          </div>
        </div>

        <Table columns={columns} data={filteredModels} loading={loading} />

        {totalRecords > pageSize && (
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-500">
              共 {totalRecords} 条记录，第 {currentPage} / {totalPages} 页
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(currentPage - 1)}
              >
                <ChevronLeft size={16} />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
              >
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="模型详情"
        size="lg"
      >
        {selectedModel && (
          <div className="space-y-5">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                  <Box size={20} className="text-indigo-600" />
                </div>
                <div>
                  <div className="font-semibold text-gray-900">{selectedModel.name}</div>
                  <div className="text-sm text-gray-500">{selectedModel.version}</div>
                </div>
                <Badge status={getStatusConfig(selectedModel.status).status}>
                  {getStatusConfig(selectedModel.status).label}
                </Badge>
              </div>
              <p className="text-sm text-gray-600">{selectedModel.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">模型类型</div>
                <span className={`px-2 py-1 rounded text-xs ${modelTypeConfig[selectedModel.type]?.color || 'bg-gray-100 text-gray-700'}`}>
                  {modelTypeConfig[selectedModel.type]?.label || selectedModel.type}
                </span>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">当前版本准确率</div>
                <div className="flex items-center gap-1">
                  <TrendingUp size={16} className={selectedModel.accuracy >= 90 ? 'text-green-500' : 'text-yellow-500'} />
                  <span className={`text-lg font-bold ${selectedModel.accuracy >= 90 ? 'text-green-600' : 'text-yellow-600'}`}>
                    {selectedModel.accuracy > 0 ? `${selectedModel.accuracy}%` : '-'}
                  </span>
                </div>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">当前版本</div>
                <span className="font-medium text-gray-900">{selectedModel.version}</span>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">创建时间</div>
                <span className="text-gray-900">{selectedModel.createdAt}</span>
              </div>
            </div>

            <div>
              <div className="text-xs text-gray-500 mb-2">关联指标</div>
              <div className="flex flex-wrap gap-2">
                {(selectedModel.relatedMetrics || []).map((m) => (
                  <Badge key={m} status="info">{m}</Badge>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-gray-500 mb-2">版本历史</div>
              <div className="space-y-2">
                {(selectedModel.versions || []).map((v) => (
                  <div key={v.version} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <GitBranch size={16} className="text-gray-400" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">{v.version}</span>
                        <Badge status={getStatusConfig(v.status).status} size="sm">
                          {getStatusConfig(v.status).label}
                        </Badge>
                        {v.accuracy > 0 && (
                          <span className="text-xs text-gray-500">准确率 {v.accuracy}%</span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">{v.description}</div>
                    </div>
                    <span className="text-xs text-gray-400">{v.createdAt}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={versionModalOpen}
        onClose={() => setVersionModalOpen(false)}
        title={`${selectedModel?.name || ''} - 版本管理`}
      >
        {selectedModel && (
          <div className="space-y-3">
            {(selectedModel.versions || []).map((v, index) => (
              <div key={v.version} className="flex items-start gap-4">
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    v.status === 'online' ? 'bg-green-500 text-white' :
                    v.status === 'testing' ? 'bg-yellow-500 text-white' :
                    v.status === 'developing' ? 'bg-blue-500 text-white' :
                    'bg-gray-300 text-gray-600'
                  }`}>
                    {v.status === 'online' ? <CheckCircle size={16} /> :
                     v.status === 'offline' ? <XCircle size={16} /> :
                     <Layers size={16} />}
                  </div>
                  {index < selectedModel.versions.length - 1 && (
                    <div className={`w-0.5 h-10 ${v.status === 'online' ? 'bg-green-300' : 'bg-gray-200'}`} />
                  )}
                </div>
                <div className="flex-1 pb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-gray-900">{v.version}</span>
                    <Badge status={getStatusConfig(v.status).status} size="sm">
                      {getStatusConfig(v.status).label}
                    </Badge>
                    {v.accuracy > 0 && (
                      <span className="text-sm text-gray-600">准确率 {v.accuracy}%</span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600">{v.description}</div>
                  <div className="text-xs text-gray-400 mt-1">{v.createdAt}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={addModalOpen}
        onClose={() => { setAddModalOpen(false); setEditingModel(null); }}
        title={editingModel ? '编辑模型' : '新增模型'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              模型名称 <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="请输入模型名称"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              模型类型 <span className="text-red-500">*</span>
            </label>
            <Select
              value={formData.type}
              onChange={(val) => setFormData({ ...formData, type: val as ModelType })}
              options={[
                { value: 'classification', label: '分类' },
                { value: 'regression', label: '回归' },
                { value: 'clustering', label: '聚类' },
                { value: 'nlp', label: 'NLP' },
                { value: 'recommendation', label: '推荐' },
              ]}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">关联指标</label>
            <Input
              value={formData.relatedMetrics}
              onChange={(e) => setFormData({ ...formData, relatedMetrics: e.target.value })}
              placeholder="多个指标用逗号分隔"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="请输入模型描述"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              rows={3}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => { setAddModalOpen(false); setEditingModel(null); }}>
            取消
          </Button>
          <Button onClick={handleSubmit}>{editingModel ? '保存' : '创建'}</Button>
        </div>
      </Modal>
    </div>
  );
};
