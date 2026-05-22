import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { Input } from '@/components/common/Input';
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  Building2,
  ChevronDown,
  ChevronRight,
  Loader2,
  Upload,
  Download,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi, UserDTO, organizationApi, OrganizationDTO } from '@/services/systemApi';

interface OrgNode extends OrganizationDTO {
  children?: OrgNode[];
}

export const Organization: React.FC = () => {
  const [organizations, setOrganizations] = useState<OrgNode[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<number[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<OrgNode | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'add' | 'edit'>('add');
  const [formData, setFormData] = useState({
    orgName: '',
    orgCode: '',
    parentId: 0,
    orgLevel: 1,
    sortOrder: 0,
  });

  const [users, setUsers] = useState<UserDTO[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const buildTree = (items: OrganizationDTO[]): OrgNode[] => {
    const map = new Map<number, OrgNode>();
    const roots: OrgNode[] = [];
    items.forEach(item => map.set(item.id, { ...item, children: [] }));
    items.forEach(item => {
      const node = map.get(item.id)!;
      if (item.parentId && item.parentId > 0 && map.has(item.parentId)) {
        map.get(item.parentId)!.children!.push(node);
      } else {
        roots.push(node);
      }
    });
    return roots;
  };

  useEffect(() => {
    const fetchOrganizations = async () => {
      try {
        const data = await organizationApi.list();
        const tree = buildTree(data);
        setOrganizations(tree);
        setExpandedKeys(tree.map(o => o.id));
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '获取组织列表失败');
      }
    };
    fetchOrganizations();
  }, []);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const result = await userApi.list(1, 100);
        setUsers(result.records);
      } catch (error: unknown) {
        toast.error((error instanceof Error ? error.message : undefined) || '获取用户列表失败');
      } finally {
        setUsersLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleExpand = (orgId: number) => {
    if (expandedKeys.includes(orgId)) {
      setExpandedKeys(expandedKeys.filter(k => k !== orgId));
    } else {
      setExpandedKeys([...expandedKeys, orgId]);
    }
  };

  const openAddModal = () => {
    setModalType('add');
    setFormData({
      orgName: '',
      orgCode: '',
      parentId: selectedOrg?.id || 0,
      orgLevel: (selectedOrg?.orgLevel || 0) + 1,
      sortOrder: 0,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (org: OrgNode) => {
    setModalType('edit');
    setSelectedOrg(org);
    setFormData({
      orgName: org.orgName,
      orgCode: org.orgCode,
      parentId: org.parentId || 0,
      orgLevel: org.orgLevel,
      sortOrder: org.sortOrder,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.orgName || !formData.orgCode) {
      toast.error('请填写完整信息');
      return;
    }
    try {
      if (modalType === 'add') {
        await organizationApi.create({
          orgName: formData.orgName,
          orgCode: formData.orgCode,
          parentId: formData.parentId || undefined,
          orgLevel: formData.orgLevel,
          sortOrder: formData.sortOrder,
        });
        toast.success('组织添加成功');
      } else if (selectedOrg) {
        await organizationApi.update(selectedOrg.id, {
          orgName: formData.orgName,
          parentId: formData.parentId || undefined,
          orgLevel: formData.orgLevel,
          sortOrder: formData.sortOrder,
        });
        toast.success('组织信息更新成功');
      }
      setIsModalOpen(false);
      const data = await organizationApi.list();
      const tree = buildTree(data);
      setOrganizations(tree);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '操作失败');
    }
  };

  const handleDelete = async (org: OrgNode) => {
    if (org.children && org.children.length > 0) {
      toast.error('该组织存在子组织，无法删除');
      return;
    }
    try {
      await organizationApi.delete(org.id);
      toast.success('组织删除成功');
      const data = await organizationApi.list();
      const tree = buildTree(data);
      setOrganizations(tree);
      if (selectedOrg?.id === org.id) {
        setSelectedOrg(null);
      }
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '删除失败');
    }
  };

  const handleExport = () => {
    try {
      organizationApi.export();
      toast.success('导出文件已下载');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '导出失败');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      await organizationApi.import(file);
      toast.success('导入成功');
      const data = await organizationApi.list();
      const tree = buildTree(data);
      setOrganizations(tree);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '导入失败');
    } finally {
      setImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const renderTreeNodes = (orgs: OrgNode[], level = 0): React.ReactNode[] => {
    return orgs.map(org => {
      const hasChildren = org.children && org.children.length > 0;
      const isExpanded = expandedKeys.includes(org.id);
      const isSelected = selectedOrg?.id === org.id;

      return (
        <div key={org.id} className="select-none">
          <div
            className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-all ${
              isSelected ? 'bg-primary/10 border border-primary/30' : 'hover:bg-gray-50'
            }`}
            style={{ paddingLeft: `${level * 20 + 8}px` }}
            onClick={() => setSelectedOrg(org)}
          >
            {hasChildren ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleExpand(org.id);
                }}
                className="p-0.5 hover:bg-gray-200 rounded"
              >
                {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            ) : (
              <span className="w-[18px]"></span>
            )}

            <Building2 size={16} className="text-primary" />
            <span className="font-medium text-gray-900">{org.orgName}</span>
            <span className="text-xs text-gray-500">({org.orgCode})</span>
            <span className="text-xs text-gray-400 ml-auto">层级 {org.orgLevel}</span>

            <div className="flex gap-1 ml-2" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => openEditModal(org)}
                className="p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-primary"
              >
                <Edit2 size={14} />
              </button>
              <button
                onClick={() => handleDelete(org)}
                className="p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-red-500"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          {hasChildren && isExpanded && (
            <div className="animate-fade-in">
              {renderTreeNodes(org.children!, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Card>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Users size={22} className="text-primary" />
            <h2 className="text-lg font-semibold text-gray-900">组织架构管理</h2>
            <Badge status="info">{organizations.length} 个顶级组织</Badge>
          </div>

          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleImport}
            />
            <Button variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={importing}>
              {importing ? <Loader2 size={16} className="mr-1 animate-spin" /> : <Upload size={16} />}
              导入
            </Button>
            <Button variant="secondary" onClick={handleExport}>
              <Download size={16} />
              导出
            </Button>
            <Button variant="primary" onClick={openAddModal}>
              <Plus size={16} />
              新增组织
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card title="组织树" noPadding>
            <div className="p-4">
              {organizations.length > 0 ? (
                renderTreeNodes(organizations)
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <Building2 size={48} className="mx-auto mb-4 opacity-20" />
                  <p>暂无组织数据</p>
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="组织详情">
            {selectedOrg ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                  <Building2 size={32} className="text-primary" />
                  <div>
                    <h3 className="font-semibold text-lg">{selectedOrg.orgName}</h3>
                    <p className="text-sm text-gray-500">{selectedOrg.orgCode}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">组织编码</span>
                    <span className="text-sm font-medium">{selectedOrg.orgCode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">层级</span>
                    <span className="text-sm">{selectedOrg.orgLevel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">排序</span>
                    <span className="text-sm">{selectedOrg.sortOrder}</span>
                  </div>
                  {selectedOrg.parentName && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">上级组织</span>
                      <span className="text-sm">{selectedOrg.parentName}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">子组织</span>
                    <span className="text-sm">{selectedOrg.children?.length || 0} 个</span>
                  </div>
                  {selectedOrg.createdAt && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">创建时间</span>
                      <span className="text-sm">{selectedOrg.createdAt}</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button variant="secondary" className="flex-1" onClick={() => openEditModal(selectedOrg)}>
                    <Edit2 size={16} />
                    编辑
                  </Button>
                  <Button variant="secondary" className="flex-1" onClick={openAddModal}>
                    <Plus size={16} />
                    添加子组织
                  </Button>
                </div>

                <div className="pt-4 border-t">
                  <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                    <Users size={16} />
                    组织成员
                  </h4>
                  {usersLoading ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 size={16} className="animate-spin text-gray-400" />
                    </div>
                  ) : users.filter(u => u.department === selectedOrg.orgName).length > 0 ? (
                    <div className="space-y-2">
                      {users.filter(u => u.department === selectedOrg.orgName).map(user => (
                        <div key={user.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 bg-primary/10 rounded-full flex items-center justify-center">
                              <span className="text-xs font-medium text-primary">{(user.name || '').charAt(0)}</span>
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900">{user.name}</div>
                              <div className="text-xs text-gray-500">{user.email || user.username}</div>
                            </div>
                          </div>
                          <Badge status={user.status === 1 ? 'success' : 'default'} size="sm">
                            {user.status === 1 ? '在职' : '离职'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400 text-center py-4">暂无成员</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Building2 size={48} className="mx-auto mb-4 opacity-20" />
                <p>请选择一个组织查看详情</p>
              </div>
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalType === 'add' ? '新增组织' : '编辑组织'}
        size="md"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="组织名称"
              value={formData.orgName}
              onChange={(e) => setFormData({ ...formData, orgName: e.target.value })}
              placeholder="请输入组织名称"
            />
            <Input
              label="组织编码"
              value={formData.orgCode}
              onChange={(e) => setFormData({ ...formData, orgCode: e.target.value })}
              placeholder="请输入组织编码"
              disabled={modalType === 'edit'}
            />
          </div>

          <Input
            label="上级组织"
            value={formData.parentId ? organizations.find(o => o.id === formData.parentId)?.orgName || '' : '顶级组织'}
            disabled
            placeholder="上级组织"
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="层级"
              type="number"
              value={String(formData.orgLevel)}
              onChange={(e) => setFormData({ ...formData, orgLevel: parseInt(e.target.value) || 1 })}
              placeholder="组织层级"
            />
            <Input
              label="排序"
              type="number"
              value={String(formData.sortOrder)}
              onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
              placeholder="排序号"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6 border-t mt-6">
          <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
            取消
          </Button>
          <Button variant="primary" onClick={handleSubmit}>
            {modalType === 'add' ? '添加' : '保存'}
          </Button>
        </div>
      </Modal>
    </div>
  );
};
