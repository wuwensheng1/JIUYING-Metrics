import React, { useState, useMemo, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input, TextArea } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { MetricTag } from '@/types';
import { tagApi, TagDTO } from '@/services/metricApi';
import { Plus, Search, Edit2, Trash2, Tag, Info } from 'lucide-react';
import toast from 'react-hot-toast';

const mapTagDTOToMetricTag = (dto: TagDTO): MetricTag => ({
  id: dto.id,
  tagCode: dto.tagCode,
  tagName: dto.tagName,
  aliasName: dto.aliasName || undefined,
  description: dto.description || undefined,
});

export const MetricTagPage: React.FC = () => {
  const [tags, setTags] = useState<MetricTag[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTags = async () => {
    setLoading(true);
    try {
      const data = await tagApi.listAll();
      setTags((data || []).map(mapTagDTOToMetricTag));
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '获取标签列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTags();
  }, []);

  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedTag, setSelectedTag] = useState<MetricTag | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<MetricTag | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    tagCode: '',
    tagName: '',
    aliasName: '',
    description: '',
  });

  const filteredTags = useMemo(() => {
    if (!searchKeyword) return tags;
    return tags.filter(
      (tag) =>
        (tag.tagName || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (tag.tagCode || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        tag.aliasName?.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        tag.description?.toLowerCase().includes(searchKeyword.toLowerCase())
    );
  }, [tags, searchKeyword]);

  const handleSelectTag = (tag: MetricTag) => {
    setSelectedTag(tag);
  };

  const handleEdit = (tag: MetricTag) => {
    setEditingTag(tag);
    setFormData({
      tagCode: tag.tagCode,
      tagName: tag.tagName,
      aliasName: tag.aliasName || '',
      description: tag.description || '',
    });
    setModalOpen(true);
  };

  const handleAdd = () => {
    setEditingTag(null);
    setFormData({
      tagCode: '',
      tagName: '',
      aliasName: '',
      description: '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.tagCode || !formData.tagName) {
      return;
    }

    try {
      if (editingTag) {
        await tagApi.update(editingTag.id, {
          tagCode: formData.tagCode,
          tagName: formData.tagName,
          aliasName: formData.aliasName,
          description: formData.description,
        });
      } else {
        await tagApi.create({
          tagCode: formData.tagCode,
          tagName: formData.tagName,
          aliasName: formData.aliasName,
          description: formData.description,
        });
      }
      await fetchTags();
      if (editingTag && selectedTag?.id === editingTag.id) {
        setSelectedTag({ ...selectedTag, ...formData });
      }
      setModalOpen(false);
      setFormData({ tagCode: '', tagName: '', aliasName: '', description: '' });
      setEditingTag(null);
      toast.success(editingTag ? '标签更新成功' : '标签创建成功');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '操作失败');
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmId !== null) {
      try {
        await tagApi.delete(deleteConfirmId);
        if (selectedTag?.id === deleteConfirmId) {
          setSelectedTag(null);
        }
        setTags(prev => prev.filter(t => t.id !== deleteConfirmId));
        setDeleteConfirmId(null);
        toast.success('标签删除成功');
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '删除失败');
      }
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex gap-4 h-[calc(100vh-180px)]">
        <Card className="w-80 flex flex-col" noPadding>
          <div className="p-4 border-b border-gray-200">
            <div className="mb-3">
              <Input
                placeholder="搜索标签"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                prefix={<Search size={16} />}
              />
            </div>
            <Button onClick={handleAdd} className="w-full">
              <Plus size={16} className="mr-2" />
              新增标签
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredTags.map((tag) => (
              <div
                key={tag.id}
                className={`p-4 border-b border-gray-100 cursor-pointer transition-colors ${
                  selectedTag?.id === tag.id ? 'bg-primary-light' : 'hover:bg-gray-50'
                }`}
                onClick={() => handleSelectTag(tag)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Tag size={16} className="text-gray-400" />
                      <span className="font-medium text-gray-900">{tag.tagName}</span>
                    </div>
                    <div className="text-xs text-gray-500 font-mono">{tag.tagCode}</div>
                  </div>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button variant="text" size="sm" onClick={() => handleEdit(tag)}>
                      <Edit2 size={14} />
                    </Button>
                    <Button
                      variant="text"
                      size="sm"
                      onClick={() => setDeleteConfirmId(tag.id)}
                    >
                      <Trash2 size={14} className="text-red-500" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex-1" noPadding>
          {selectedTag ? (
            <div className="h-full flex flex-col">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary-light rounded-lg flex items-center justify-center">
                      <Tag size={24} className="text-primary" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">
                        {selectedTag.tagName}
                      </h2>
                      <p className="text-sm text-gray-500 font-mono">
                        {selectedTag.tagCode}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => handleEdit(selectedTag)}>
                      <Edit2 size={16} className="mr-2" />
                      编辑
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setDeleteConfirmId(selectedTag.id)}
                    >
                      <Trash2 size={16} className="mr-2" />
                      删除
                    </Button>
                  </div>
                </div>
              </div>
              <div className="p-6 flex-1 overflow-y-auto">
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 mb-2">标签别名</h3>
                    <div className="text-base text-gray-900">
                      {selectedTag.aliasName || '-'}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 mb-2">标签描述</h3>
                    <div className="text-base text-gray-900">
                      {selectedTag.description || '-'}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 mb-2">标签ID</h3>
                    <div className="text-base text-gray-900 font-mono">
                      {selectedTag.id}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <Info size={48} className="mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500">请选择一个标签查看详情</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTag ? '编辑标签' : '新增标签'}
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>{editingTag ? '保存' : '创建'}</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">标签编码</label>
            <Input
              placeholder="请输入标签编码"
              value={formData.tagCode}
              onChange={(e) => setFormData({ ...formData, tagCode: e.target.value })}
              disabled={!!editingTag}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">标签名称</label>
            <Input
              placeholder="请输入标签名称"
              value={formData.tagName}
              onChange={(e) => setFormData({ ...formData, tagName: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">别名</label>
            <Input
              placeholder="请输入标签别名（可选）"
              value={formData.aliasName}
              onChange={(e) => setFormData({ ...formData, aliasName: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <TextArea
              placeholder="请输入标签描述（可选）"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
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
        <p className="text-gray-600">确定要删除该标签吗？此操作不可撤销。</p>
      </Modal>
    </div>
  );
};
