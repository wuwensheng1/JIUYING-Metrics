import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { Input } from '@/components/common/Input';
import { dimensionApi, DimensionDTO } from '@/services/metricApi';
import { 
  Layers, 
  Plus, 
  Edit2, 
  Trash2, 
  ChevronDown,
  ChevronRight,
  Calendar,
  Building2,
  Cog,
  Tag,
  Clock,
  Users,
  Settings,
  Hash,
  Briefcase,
  Database
} from 'lucide-react';
import toast from 'react-hot-toast';

interface DimensionValue {
  id: string;
  name: string;
  code: string;
  parentId: string | null;
  order: number;
  children?: DimensionValue[];
}

interface Dimension {
  id: string;
  name: string;
  code: string;
  type: 'system' | 'business' | 'custom';
  isRequired: boolean;
  description: string;
  icon: string;
  values: DimensionValue[];
}

const mapDimensionValues = (dtos: DimensionDTO[]): DimensionValue[] => {
  return dtos.map(dto => ({
    id: String(dto.id),
    name: dto.dimensionName,
    code: dto.dimensionCode,
    parentId: dto.parentId ? String(dto.parentId) : null,
    order: dto.sortOrder,
    children: dto.children ? mapDimensionValues(dto.children) : undefined,
  }));
};

const mapDTOToDimension = (dto: DimensionDTO): Dimension => ({
  id: String(dto.id),
  name: dto.dimensionName,
  code: dto.dimensionCode,
  type: 'custom' as const,
  isRequired: false,
  description: dto.description || '',
  icon: 'database',
  values: dto.children ? mapDimensionValues(dto.children) : [],
});

const getIcon = (iconName: string, size = 16) => {
  const icons: Record<string, React.ReactNode> = {
    calendar: <Calendar size={size} />,
    building: <Building2 size={size} />,
    cog: <Cog size={size} />,
    tag: <Tag size={size} />,
    clock: <Clock size={size} />,
    users: <Users size={size} />,
    settings: <Settings size={size} />,
    hash: <Hash size={size} />,
    briefcase: <Briefcase size={size} />,
    database: <Database size={size} />
  };
  return icons[iconName] || <Layers size={size} />;
};

export const Dimension: React.FC = () => {
  const [dimensions, setDimensions] = useState<Dimension[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDimension, setSelectedDimension] = useState<Dimension | null>(null);
  const [expandedKeys, setExpandedKeys] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'dimension' | 'value'>('dimension');
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    isRequired: false,
    type: 'custom' as 'system' | 'business' | 'custom'
  });

  const fetchDimensions = async () => {
    setLoading(true);
    try {
      const data = await dimensionApi.tree();
      setDimensions(data.map(mapDTOToDimension));
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '获取维度列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDimensions();
  }, []);

  const handleExpand = (key: string) => {
    if (expandedKeys.includes(key)) {
      setExpandedKeys(expandedKeys.filter(k => k !== key));
    } else {
      setExpandedKeys([...expandedKeys, key]);
    }
  };

  const openAddDimensionModal = () => {
    setModalType('dimension');
    setFormData({
      name: '',
      code: '',
      description: '',
      isRequired: false,
      type: 'custom'
    });
    setIsModalOpen(true);
  };

  const openAddValueModal = () => {
    if (!selectedDimension) {
      toast.error('请先选择一个维度');
      return;
    }
    setModalType('value');
    setFormData({
      name: '',
      code: '',
      description: '',
      isRequired: false,
      type: 'custom'
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.code) {
      toast.error('请填写完整信息');
      return;
    }
    try {
      if (modalType === 'dimension') {
        await dimensionApi.create({
          dimensionName: formData.name,
          dimensionCode: formData.code,
          description: formData.description,
        });
      } else if (selectedDimension) {
        await dimensionApi.create({
          dimensionName: formData.name,
          dimensionCode: formData.code,
          description: formData.description,
          parentId: Number(selectedDimension.id),
        });
      }
      await fetchDimensions();
      setIsModalOpen(false);
      toast.success(modalType === 'dimension' ? '维度添加成功' : '维度值添加成功');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '操作失败');
    }
  };

  const renderDimensionValues = (values: DimensionValue[], level = 0): React.ReactNode => {
    return values.map(value => {
      const hasChildren = value.children && value.children.length > 0;
      const isExpanded = expandedKeys.includes(value.id);
      
      return (
        <div key={value.id} className="select-none">
          <div
            className={`flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-all`}
            style={{ paddingLeft: `${level * 20 + 8}px` }}
          >
            {hasChildren ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleExpand(value.id);
                }}
                className="p-0.5 hover:bg-gray-200 rounded"
              >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            ) : (
              <span className="w-[16px]"></span>
            )}
            
            <span className="text-sm text-gray-700">{value.name}</span>
            <span className="text-xs text-gray-400">({value.code})</span>
            
            <div className="flex gap-1 ml-auto" onClick={(e) => e.stopPropagation()}>
              <button className="p-1 hover:bg-gray-200 rounded text-gray-400 hover:text-primary" onClick={() => { setFormData({ name: value.name, code: value.code, description: '', isRequired: false, type: 'custom' }); setModalType('value'); setIsModalOpen(true); }}>
                <Edit2 size={12} />
              </button>
              <button className="p-1 hover:bg-gray-200 rounded text-gray-400 hover:text-red-500" onClick={() => { dimensionApi.delete(Number(value.id)).then(() => { toast.success('删除成功'); fetchDimensions(); }).catch((error: unknown) => { toast.error((error instanceof Error ? error.message : undefined) || '删除失败'); }); }}>
                <Trash2 size={12} />
              </button>
            </div>
          </div>
          
          {hasChildren && isExpanded && (
            <div className="animate-fade-in">
              {renderDimensionValues(value.children!, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  const systemDimensions = dimensions.filter(d => d.type === 'system');
  const businessDimensions = dimensions.filter(d => d.type === 'business');
  const customDimensions = dimensions.filter(d => d.type === 'custom');

  return (
    <div className="space-y-6 animate-fade-in">
      <Card>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Layers size={22} className="text-primary" />
            <h2 className="text-lg font-semibold text-gray-900">指标维度管理</h2>
            <Badge status="info">{dimensions.length} 个维度</Badge>
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => toast.error('导入功能暂未开放')}>
              <Plus size={16} />
              导入
            </Button>
            <Button variant="primary" onClick={openAddDimensionModal}>
              <Plus size={16} />
              新增维度
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <div className="space-y-6">
            <Card title="系统维度" subtitle="系统内置维度，不可删除">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {systemDimensions.map(dim => (
                  <div
                    key={dim.id}
                    onClick={() => setSelectedDimension(dim)}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedDimension?.id === dim.id 
                        ? 'border-primary bg-primary/5' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                        {getIcon(dim.icon)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-gray-900">{dim.name}</h4>
                          {dim.isRequired && (
                            <Badge status="error" size="sm">必选</Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-500">{dim.code}</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">{dim.description}</p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                      <span>{dim.values.length} 个值</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="业务维度" subtitle="业务相关维度">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {businessDimensions.map(dim => (
                  <div
                    key={dim.id}
                    onClick={() => setSelectedDimension(dim)}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedDimension?.id === dim.id 
                        ? 'border-primary bg-primary/5' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-lg bg-yellow-100 text-yellow-600 flex items-center justify-center">
                        {getIcon(dim.icon)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-gray-900">{dim.name}</h4>
                        </div>
                        <p className="text-xs text-gray-500">{dim.code}</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">{dim.description}</p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                      <span>{dim.values.length} 个值</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {customDimensions.length > 0 && (
              <Card title="自定义维度" subtitle="用户自定义维度">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {customDimensions.map(dim => (
                    <div
                      key={dim.id}
                      onClick={() => setSelectedDimension(dim)}
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedDimension?.id === dim.id 
                          ? 'border-primary bg-primary/5' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center">
                          {getIcon(dim.icon)}
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900">{dim.name}</h4>
                          <p className="text-xs text-gray-500">{dim.code}</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">{dim.description}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <Card title="维度详情">
            {selectedDimension ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    selectedDimension.type === 'system' ? 'bg-primary/10 text-primary' :
                    selectedDimension.type === 'business' ? 'bg-yellow-100 text-yellow-600' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {getIcon(selectedDimension.icon, 24)}
                  </div>
                  <div>
                    <h3 className="font-semibold">{selectedDimension.name}</h3>
                    <p className="text-sm text-gray-500">{selectedDimension.code}</p>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">类型</span>
                    <Badge status={
                      selectedDimension.type === 'system' ? 'success' :
                      selectedDimension.type === 'business' ? 'warning' : 'default'
                    }>
                      {selectedDimension.type === 'system' ? '系统维度' :
                       selectedDimension.type === 'business' ? '业务维度' : '自定义维度'}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">是否必选</span>
                    <Badge status={selectedDimension.isRequired ? 'error' : 'default'}>
                      {selectedDimension.isRequired ? '必选' : '可选'}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">描述</span>
                    <span className="text-right">{selectedDimension.description}</span>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-sm">维度值列表</h4>
                    <Button variant="secondary" size="sm" onClick={openAddValueModal}>
                      <Plus size={14} />
                      添加值
                    </Button>
                  </div>
                  <div className="max-h-[300px] overflow-auto border rounded-lg">
                    {renderDimensionValues(selectedDimension.values)}
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button variant="secondary" className="flex-1" onClick={() => { if (!selectedDimension) return; setFormData({ name: selectedDimension.name, code: selectedDimension.code, description: selectedDimension.description || '', isRequired: selectedDimension.isRequired, type: selectedDimension.type }); setModalType('dimension'); setIsModalOpen(true); }}>
                    <Edit2 size={16} />
                    编辑
                  </Button>
                  {selectedDimension.type !== 'system' && (
                    <Button variant="secondary" className="flex-1" onClick={async () => { if (!selectedDimension) return; try { await dimensionApi.delete(Number(selectedDimension.id)); toast.success('维度删除成功'); setSelectedDimension(null); fetchDimensions(); } catch (error: unknown) { toast.error(error instanceof Error ? error.message : '删除失败'); } }}>
                      <Trash2 size={16} />
                      删除
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Layers size={48} className="mx-auto mb-4 opacity-20" />
                <p>请选择一个维度查看详情</p>
              </div>
            )}
          </Card>

          <Card title="维度说明">
            <div className="space-y-3 text-sm">
              <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2 mb-1">
                  <Badge status="success" size="sm">系统维度</Badge>
                </div>
                <p className="text-xs text-green-700">系统内置维度，创建指标时必选或可选关联</p>
              </div>
              <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="flex items-center gap-2 mb-1">
                  <Badge status="warning" size="sm">业务维度</Badge>
                </div>
                <p className="text-xs text-yellow-700">业务相关维度，可根据需要关联</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center gap-2 mb-1">
                  <Badge status="default" size="sm">自定义维度</Badge>
                </div>
                <p className="text-xs text-gray-700">用户自定义维度，灵活扩展</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalType === 'dimension' ? '新增维度' : '新增维度值'}
        size="md"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="名称"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="请输入名称"
            />
            <Input
              label="编码"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="请输入编码"
            />
          </div>
          
          <Input
            label="描述"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="请输入描述"
          />
          
          {modalType === 'dimension' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">维度类型</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={formData.type === 'business'}
                      onChange={() => setFormData({ ...formData, type: 'business' })}
                      className="w-4 h-4 text-primary"
                    />
                    <span className="text-sm">业务维度</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={formData.type === 'custom'}
                      onChange={() => setFormData({ ...formData, type: 'custom' })}
                      className="w-4 h-4 text-primary"
                    />
                    <span className="text-sm">自定义维度</span>
                  </label>
                </div>
              </div>
              
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isRequired}
                    onChange={(e) => setFormData({ ...formData, isRequired: e.target.checked })}
                    className="w-4 h-4 text-primary rounded"
                  />
                  <span className="text-sm">创建指标时必选此维度</span>
                </label>
              </div>
            </>
          )}
        </div>
        
        <div className="flex justify-end gap-3 pt-6 border-t mt-6">
          <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
            取消
          </Button>
          <Button variant="primary" onClick={handleSubmit}>
            添加
          </Button>
        </div>
      </Modal>
    </div>
  );
};
