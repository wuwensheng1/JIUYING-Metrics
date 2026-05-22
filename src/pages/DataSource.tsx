import React, { useState, useMemo, useEffect } from 'react';
import { Card, StatCard } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Select } from '@/components/common/Select';
import { Table } from '@/components/common/Table';
import { DataSourceDTO } from '@/types';
import { dataSourceApi } from '@/services/systemApi';
import { dataSourceService, ConnectionTestResult, TableInfo } from '@/services/dataSourceService';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Database,
  Wifi,
  WifiOff,
  AlertCircle,
  CheckCircle,
  Loader,
  Activity,
  Clock,
  Zap,
  RefreshCw,
  Server,
  ArrowRightLeft,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiPost } from '@/services/api';

export const DataSourcePage: React.FC = () => {
  const [dataSources, setDataSources] = useState<DataSourceDTO[]>([]);
  const [loading, setLoading] = useState(false);

  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [tablesModalOpen, setTablesModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<DataSourceDTO | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [testLoading, setTestLoading] = useState<number | null>(null);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [selectedSource, setSelectedSource] = useState<DataSourceDTO | null>(null);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [loadingTables, setLoadingTables] = useState(false);

  const [syncLoading, setSyncLoading] = useState<number | null>(null);

  useEffect(() => {
    fetchDataSources();
  }, []);

  const handleSyncToSuperSonic = async (ds: DataSourceDTO) => {
    setSyncLoading(ds.id);
    try {
      await apiPost('/semantic/sync/datasource/' + ds.id + '?operation=create');
      toast.success(`数据源「${ds.sourceName}」已同步到 SuperSonic`);
    } catch (err: unknown) {
      toast.error('同步失败，请检查 SuperSonic 配置');
    } finally {
      setSyncLoading(null);
    }
  };

  const fetchDataSources = async () => {
    setLoading(true);
    try {
      const result = await dataSourceApi.listAll();
      setDataSources(result);
    } catch (err: unknown) {
      toast.error('获取数据源列表失败');
    } finally {
      setLoading(false);
    }
  };

  const [formData, setFormData] = useState({
    source_name: '',
    source_type: 'MySQL',
    host: '',
    port: '3306',
    database: '',
    username: '',
    password: '',
    description: '',
  });

  const sourceTypes = [
    { value: 'mysql', label: 'MySQL' },
    { value: 'postgresql', label: 'PostgreSQL' },
    { value: 'doris', label: 'Apache Doris' },
    { value: 'clickhouse', label: 'ClickHouse' },
    { value: 'oracle', label: 'Oracle' },
    { value: 'hive', label: 'Hive' },
    { value: 'elasticsearch', label: 'Elasticsearch' },
    { value: 'api', label: 'REST API' },
  ];

  const filteredDataSources = useMemo(() => {
    return dataSources.filter((ds) => {
      const matchKeyword =
        !searchKeyword ||
        (ds.sourceName || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (ds.host || '').toLowerCase().includes(searchKeyword.toLowerCase());

      const matchType = !filterType || (ds.sourceType || '').toLowerCase() === filterType.toLowerCase();

      return matchKeyword && matchType;
    });
  }, [dataSources, searchKeyword, filterType]);

  const stats = useMemo(() => {
    const total = dataSources.length;
    const online = dataSources.filter((ds) => ds.status === 'connected').length;
    const offline = dataSources.filter((ds) => ds.status === 'disconnected').length;
    const error = dataSources.filter((ds) => ds.status === 'error').length;

    return { total, online, offline, error };
  }, [dataSources]);

  const handleTestConnection = async (ds: DataSourceDTO) => {
    setTestLoading(ds.id);
    setTestResult(null);

    try {
      const result = await dataSourceApi.testConnection(ds.id);
      const mappedResult: ConnectionTestResult = {
        success: result.success,
        message: result.message,
        latency: result.responseTimeMs,
      };
      setTestResult(mappedResult);

      if (result.success) {
        fetchDataSources();
        toast.success('连接测试成功！');
      } else {
        toast.error('连接测试失败：' + result.message);
      }
    } catch (error: unknown) {
      toast.error('连接测试出错');
    } finally {
      setTestLoading(null);
    }
  };

  const handleViewDetail = (source: DataSourceDTO) => {
    setSelectedSource(source);
    setDetailModalOpen(true);
  };

  const handleViewTables = async (source: DataSourceDTO) => {
    setSelectedSource(source);
    setTablesModalOpen(true);
    setLoadingTables(true);

    try {
      const tableList = await dataSourceService.getTables(source.databaseName);
      setTables(tableList);
    } catch (error: unknown) {
      toast.error('获取表列表失败');
    } finally {
      setLoadingTables(false);
    }
  };

  const handleEdit = (source: DataSourceDTO) => {
    setEditingSource(source);
    setFormData({
      source_name: source.sourceName,
      source_type: (source.sourceType || '').toLowerCase(),
      host: source.host,
      port: source.port.toString(),
      database: source.databaseName,
      username: source.username,
      password: '',
      description: source.description || '',
    });
    setModalOpen(true);
  };

  const handleAdd = () => {
    setEditingSource(null);
    setFormData({
      source_name: '',
      source_type: 'mysql',
      host: '',
      port: '3306',
      database: '',
      username: '',
      password: '',
      description: '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.source_name || !formData.host || !formData.port) {
      toast.error('请填写必填项');
      return;
    }

    try {
      if (editingSource) {
        await dataSourceApi.update(editingSource.id, {
          sourceName: formData.source_name,
          sourceType: formData.source_type,
          host: formData.host,
          port: parseInt(formData.port),
          databaseName: formData.database,
          username: formData.username,
          description: formData.description,
        });
        toast.success('数据源更新成功');
      } else {
        await dataSourceApi.create({
          sourceName: formData.source_name,
          sourceType: formData.source_type,
          host: formData.host,
          port: parseInt(formData.port),
          databaseName: formData.database,
          username: formData.username,
          password: formData.password,
          description: formData.description,
        });
        toast.success('数据源创建成功');
      }
      setModalOpen(false);
      fetchDataSources();
    } catch (err: unknown) {
      toast.error(editingSource ? '更新数据源失败' : '创建数据源失败');
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmId !== null) {
      try {
        await dataSourceApi.delete(deleteConfirmId);
        toast.success('数据源删除成功');
        fetchDataSources();
      } catch (err: unknown) {
        toast.error('删除数据源失败');
      }
      setDeleteConfirmId(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <Wifi size={16} className="text-green-500" />;
      case 'disconnected':
        return <WifiOff size={16} className="text-gray-400" />;
      case 'error':
        return <AlertCircle size={16} className="text-red-500" />;
      default:
        return <WifiOff size={16} className="text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { status: 'success' | 'warning' | 'error' | 'default'; label: string }> = {
      connected: { status: 'success', label: '已连接' },
      disconnected: { status: 'default', label: '未连接' },
      error: { status: 'error', label: '错误' },
    };
    const config = statusMap[status] || { status: 'default', label: status };
    return <Badge status={config.status}>{config.label}</Badge>;
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      mysql: '🐬',
      postgresql: '🐘',
      doris: '🦖',
      clickhouse: '👆',
      oracle: '⭕',
      hive: '🐝',
      elasticsearch: '🔍',
      api: '🌐',
    };
    return icons[(type || '').toLowerCase()] || '📊';
  };

  const columns = [
    {
      key: 'sourceName',
      title: '数据源名称',
      width: 200,
      render: (value: string, row: DataSourceDTO) => (
        <div className="flex items-center gap-2">
          <span className="text-lg">{getTypeIcon(row.sourceType)}</span>
          <div>
            <div className="font-medium text-gray-900">{value}</div>
            <div className="text-xs text-gray-500">{row.description}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'sourceType',
      title: '类型',
      width: 120,
      render: (value: string) => (
        <Badge status="info">{(value || '').toUpperCase()}</Badge>
      ),
    },
    {
      key: 'host',
      title: '连接信息',
      width: 200,
      render: (value: string, row: DataSourceDTO) => (
        <div className="text-sm text-gray-600">
          <div>{value}:{row.port}</div>
          <div className="text-xs text-gray-400">{row.databaseName}</div>
        </div>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (value: string) => getStatusBadge(value),
    },
    {
      key: 'lastTestTime',
      title: '最后测试',
      width: 150,
      render: (value: string) => (
        <span className="text-sm text-gray-500">{value || '-'}</span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 250,
      render: (_: unknown, row: DataSourceDTO) => (
        <div className="flex items-center gap-2">
          <Button
            variant="text"
            size="sm"
            onClick={() => handleTestConnection(row)}
            disabled={testLoading === row.id}
          >
            {testLoading === row.id ? (
              <Loader size={16} className="animate-spin" />
            ) : (
              <Zap size={16} />
            )}
            {testLoading === row.id ? '测试中' : '测试'}
          </Button>
          <Button variant="text" size="sm" onClick={() => handleViewTables(row)}>
            <Database size={16} />
            表
          </Button>
          <Button variant="text" size="sm" onClick={() => handleViewDetail(row)}>
            <Activity size={16} />
          </Button>
          <Button
            variant="text"
            size="sm"
            onClick={() => handleSyncToSuperSonic(row)}
            disabled={syncLoading === row.id}
          >
            {syncLoading === row.id ? (
              <Loader size={16} className="animate-spin" />
            ) : (
              <ArrowRightLeft size={16} className="text-purple-500" />
            )}
          </Button>
          <Button variant="text" size="sm" onClick={() => handleEdit(row)}>
            <Edit2 size={16} />
          </Button>
          <Button variant="text" size="sm" onClick={() => setDeleteConfirmId(row.id)}>
            <Trash2 size={16} className="text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  const tableColumns = [
    { key: 'name', title: '表名', width: 200 },
    { key: 'rowCount', title: '行数', width: 120, render: (value: number) => (value ?? 0).toLocaleString() },
    { key: 'size', title: '大小', width: 100 },
    {
      key: 'lastUpdate',
      title: '最后更新',
      width: 180,
      render: (value: string) => <span className="text-sm text-gray-500">{value}</span>,
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">数据源管理</h1>
          <p className="text-sm text-gray-500 mt-1">管理数据连接和数据库配置</p>
        </div>
        <Button onClick={handleAdd}>
          <Plus size={18} className="mr-1" />
          新增数据源
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-blue-200 flex items-center justify-center">
              <Server size={24} className="text-blue-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-900">{stats.total}</div>
              <div className="text-sm text-blue-700">数据源总数</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-green-200 flex items-center justify-center">
              <Wifi size={24} className="text-green-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-900">{stats.online}</div>
              <div className="text-sm text-green-700">已连接</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-gray-50 to-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-gray-200 flex items-center justify-center">
              <WifiOff size={24} className="text-gray-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats.offline}</div>
              <div className="text-sm text-gray-700">未连接</div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-red-200 flex items-center justify-center">
              <AlertCircle size={24} className="text-red-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-900">{stats.error}</div>
              <div className="text-sm text-red-700">连接错误</div>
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
                placeholder="搜索数据源..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-64"
              />
            </div>
            <Select
              value={filterType}
              onChange={(val) => setFilterType(val as string)}
              options={[
                { value: '', label: '全部类型' },
                ...sourceTypes,
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw size={32} className="animate-spin text-gray-400" />
          </div>
        ) : (
          <Table columns={columns} data={filteredDataSources} />
        )}

        {!loading && filteredDataSources.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Database size={48} className="mx-auto mb-3" />
            <p>暂无数据源</p>
          </div>
        )}
      </Card>

      {testResult && (
        <Card className="bg-gradient-to-r from-blue-50 to-emerald-50 border-2 border-blue-200">
          <div className="flex items-start gap-3">
            {testResult.success ? (
              <CheckCircle size={24} className="text-emerald-600 mt-0.5" />
            ) : (
              <AlertCircle size={24} className="text-red-600 mt-0.5" />
            )}
            <div className="flex-1">
              <h3 className={`font-semibold ${testResult.success ? 'text-emerald-900' : 'text-red-900'}`}>
                {testResult.success ? '连接测试成功' : '连接测试失败'}
              </h3>
              <p className={`text-sm mt-1 ${testResult.success ? 'text-emerald-800' : 'text-red-800'}`}>
                {testResult.message}
              </p>
              {testResult.success && testResult.latency && (
                <div className="flex items-center gap-4 mt-2 text-sm text-emerald-700">
                  <span>⏱️ 延迟: {testResult.latency}ms</span>
                  <span>📊 版本: {testResult.version}</span>
                  <span>💾 大小: {testResult.databaseSize}</span>
                </div>
              )}
            </div>
            <Button variant="text" size="sm" onClick={() => setTestResult(null)}>
              ✕
            </Button>
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSource ? '编辑数据源' : '新增数据源'}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                数据源名称 <span className="text-red-500">*</span>
              </label>
              <Input
                value={formData.source_name}
                onChange={(e) => setFormData({ ...formData, source_name: e.target.value })}
                placeholder="请输入数据源名称"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                数据源类型 <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.source_type}
                onChange={(val) => setFormData({ ...formData, source_type: val as string })}
                options={sourceTypes}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                主机地址 <span className="text-red-500">*</span>
              </label>
              <Input
                value={formData.host}
                onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                placeholder="localhost 或 IP地址"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                端口 <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                value={formData.port}
                onChange={(e) => setFormData({ ...formData, port: e.target.value })}
                placeholder="3306"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">数据库名</label>
            <Input
              value={formData.database}
              onChange={(e) => setFormData({ ...formData, database: e.target.value })}
              placeholder="请输入数据库名称"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">用户名</label>
              <Input
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="数据库用户名"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">密码</label>
              <Input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder={editingSource ? '不修改请留空' : '数据库密码'}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="请输入数据源描述"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              rows={3}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSubmit}>{editingSource ? '保存' : '创建'}</Button>
        </div>
      </Modal>

      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="数据源详情"
      >
        {selectedSource && (
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">{getTypeIcon(selectedSource.sourceType)}</span>
                <div>
                  <div className="font-semibold text-gray-900">{selectedSource.sourceName}</div>
                  <div className="text-sm text-gray-500">{selectedSource.description}</div>
                </div>
              </div>
              {getStatusBadge(selectedSource.status)}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">主机地址</div>
                <div className="font-medium text-gray-900">{selectedSource.host}</div>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">端口</div>
                <div className="font-medium text-gray-900">{selectedSource.port}</div>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">数据库</div>
                <div className="font-medium text-gray-900">{selectedSource.databaseName || '-'}</div>
              </div>
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">用户名</div>
                <div className="font-medium text-gray-900">{selectedSource.username || '-'}</div>
              </div>
            </div>

            <div className="p-3 bg-white border border-gray-200 rounded">
              <div className="text-xs text-gray-500 mb-1">创建时间</div>
              <div className="text-sm text-gray-900">{selectedSource.createdAt}</div>
            </div>

            {selectedSource.lastTestTime && (
              <div className="p-3 bg-white border border-gray-200 rounded">
                <div className="text-xs text-gray-500 mb-1">最后测试时间</div>
                <div className="text-sm text-gray-900">{selectedSource.lastTestTime}</div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={tablesModalOpen}
        onClose={() => setTablesModalOpen(false)}
        title={`${selectedSource?.sourceName || ''} - 表列表`}
      >
        <div>
          {loadingTables ? (
            <div className="flex items-center justify-center py-12">
              <Loader size={32} className="animate-spin text-emerald-600" />
              <span className="ml-3 text-gray-600">正在加载表列表...</span>
            </div>
          ) : (
            <Table columns={tableColumns} data={tables} />
          )}
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="确认删除"
      >
        <p className="text-gray-600">确定要删除该数据源吗？此操作无法撤销。</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteConfirmId(null)}>
            取消
          </Button>
          <Button onClick={handleDelete} className="bg-red-500 hover:bg-red-600">
            删除
          </Button>
        </div>
      </Modal>
    </div>
  );
};
