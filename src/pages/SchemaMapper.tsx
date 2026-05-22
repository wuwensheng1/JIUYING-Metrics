import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input, TextArea } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { schemaMapperApi, SchemaMappingDTO, SchemaMappingCreateParams, RewriteResultDTO } from '@/services/schemaMapperApi';
import { Plus, Search, RefreshCw, ArrowRight, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export const SchemaMapperPage: React.FC = () => {
  const [mappings, setMappings] = useState<SchemaMappingDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMapping, setEditingMapping] = useState<SchemaMappingDTO | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [formData, setFormData] = useState<SchemaMappingCreateParams>({
    term: '',
    standardTerm: '',
    category: '',
  });

  const [rewriteInput, setRewriteInput] = useState('');
  const [rewriteResult, setRewriteResult] = useState<RewriteResultDTO | null>(null);
  const [rewriting, setRewriting] = useState(false);

  const fetchMappings = async () => {
    setLoading(true);
    try {
      const data = await schemaMapperApi.listMappings();
      setMappings(data);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '获取映射列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMappings();
  }, []);

  const filteredMappings = React.useMemo(() => {
    if (!searchKeyword) return mappings;
    const keyword = searchKeyword.toLowerCase();
    return mappings.filter(
      (m) =>
        (m.term || '').toLowerCase().includes(keyword) ||
        (m.standardTerm || '').toLowerCase().includes(keyword) ||
        (m.category || '').toLowerCase().includes(keyword)
    );
  }, [mappings, searchKeyword]);

  const handleAdd = () => {
    setEditingMapping(null);
    setFormData({ term: '', standardTerm: '', category: '' });
    setModalOpen(true);
  };

  const handleEdit = (mapping: SchemaMappingDTO) => {
    setEditingMapping(mapping);
    setFormData({
      term: mapping.term,
      standardTerm: mapping.standardTerm,
      category: mapping.category,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.term || !formData.standardTerm || !formData.category) {
      toast.error('请填写所有必填项');
      return;
    }

    try {
      if (editingMapping) {
        await schemaMapperApi.updateMapping(editingMapping.id, formData);
      } else {
        await schemaMapperApi.addMapping(formData);
      }
      await fetchMappings();
      setModalOpen(false);
      setFormData({ term: '', standardTerm: '', category: '' });
      setEditingMapping(null);
      toast.success(editingMapping ? '映射更新成功' : '映射创建成功');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '操作失败');
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmId !== null) {
      try {
        await schemaMapperApi.deleteMapping(deleteConfirmId);
        setMappings((prev) => prev.filter((m) => m.id !== deleteConfirmId));
        setDeleteConfirmId(null);
        toast.success('映射删除成功');
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '删除失败');
      }
    }
  };

  const handleRefreshCache = async () => {
    setRefreshing(true);
    try {
      await schemaMapperApi.refreshCache();
      toast.success('缓存刷新成功');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '缓存刷新失败');
    } finally {
      setRefreshing(false);
    }
  };

  const handleRewrite = async () => {
    if (!rewriteInput.trim()) {
      toast.error('请输入查询语句');
      return;
    }

    setRewriting(true);
    try {
      const result = await schemaMapperApi.rewriteQuery(rewriteInput);
      setRewriteResult(result);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '查询改写失败');
    } finally {
      setRewriting(false);
    }
  };

  const getCategoryBadgeStatus = (category: string | undefined): 'success' | 'warning' | 'error' | 'info' | 'default' => {
    const map: Record<string, 'success' | 'warning' | 'error' | 'info' | 'default'> = {
      metric: 'info',
      dimension: 'success',
      filter: 'warning',
      aggregation: 'error',
    };
    if (!category) return 'default';
    return map[category.toLowerCase()] || 'default';
  };

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Schema映射管理</h1>
          <p className="text-sm text-gray-500 mt-1">管理术语到标准Schema的映射关系</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={handleRefreshCache} loading={refreshing}>
            <RefreshCw size={16} className="mr-2" />
            刷新缓存
          </Button>
          <Button onClick={handleAdd}>
            <Plus size={16} className="mr-2" />
            新增映射
          </Button>
        </div>
      </div>

      <Card>
        <div className="mb-4">
          <Input
            placeholder="搜索映射（术语/标准术语/分类）..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            prefix={<Search size={16} />}
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw size={32} className="animate-spin text-gray-400" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">原始术语</th>
                  <th className="text-center py-3 px-2 text-sm font-medium text-gray-500 w-12"></th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">标准术语</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">分类</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredMappings.map((mapping) => (
                  <tr key={mapping.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-medium text-gray-900">{mapping.term}</span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <ArrowRight size={16} className="text-gray-400 inline-block" />
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-primary">{mapping.standardTerm}</span>
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={getCategoryBadgeStatus(mapping.category)}>
                        {mapping.category}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="text" size="sm" onClick={() => handleEdit(mapping)}>
                          <Edit2 size={14} />
                        </Button>
                        <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(mapping.id)}>
                          <Trash2 size={14} className="text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredMappings.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p>暂无映射数据</p>
          </div>
        )}
      </Card>

      <Card title="查询改写">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">输入查询语句</label>
            <TextArea
              placeholder="请输入需要改写的查询语句..."
              value={rewriteInput}
              onChange={(e) => setRewriteInput(e.target.value)}
              rows={3}
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleRewrite} loading={rewriting}>
              <ArrowRight size={16} className="mr-2" />
              改写查询
            </Button>
          </div>

          {rewriteResult && (
            <div className="space-y-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div>
                <span className="text-sm font-medium text-gray-500">原始查询：</span>
                <p className="text-gray-900 mt-1">{rewriteResult.originalQuery}</p>
              </div>
              <div className="flex items-center gap-2">
                <ArrowRight size={16} className="text-primary" />
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">改写结果：</span>
                <p className="text-primary font-medium mt-1">{rewriteResult.rewrittenQuery}</p>
              </div>
              {rewriteResult.mappings.length > 0 && (
                <div>
                  <span className="text-sm font-medium text-gray-500">使用的映射：</span>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {rewriteResult.mappings.map((m) => (
                      <Badge key={m.id} status="info">
                        {m.term} → {m.standardTerm}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMapping ? '编辑映射' : '新增映射'}
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>{editingMapping ? '保存' : '创建'}</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              原始术语 <span className="text-red-500">*</span>
            </label>
            <Input
              placeholder="请输入原始术语"
              value={formData.term}
              onChange={(e) => setFormData({ ...formData, term: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              标准术语 <span className="text-red-500">*</span>
            </label>
            <Input
              placeholder="请输入标准术语"
              value={formData.standardTerm}
              onChange={(e) => setFormData({ ...formData, standardTerm: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              分类 <span className="text-red-500">*</span>
            </label>
            <Input
              placeholder="请输入分类（如 metric, dimension, filter）"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="删除确认"
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>
              取消
            </Button>
            <Button onClick={handleDelete}>确认删除</Button>
          </div>
        }
      >
        <p className="text-gray-600">确定要删除该映射吗？此操作不可撤销。</p>
      </Modal>
    </div>
  );
};
