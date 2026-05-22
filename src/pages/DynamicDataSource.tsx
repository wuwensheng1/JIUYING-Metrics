import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Select } from '@/components/common/Select';
import { Plus, Trash2, Plug, TestTube, Database, Activity } from 'lucide-react';
import { dynamicDataSourceApi, DataSourceDTO, DataSourceRegisterParams, DataSourceTestParams, QueryResultDTO } from '@/services/dynamicDataSourceApi';
import toast from 'react-hot-toast';

interface TestConnectionResult {
  success: boolean;
  message: string;
  latency?: number;
}

const sourceTypeOptions = [
  { value: 'mysql', label: 'MySQL' },
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'clickhouse', label: 'ClickHouse' },
  { value: 'doris', label: 'Doris' },
  { value: 'hive', label: 'Hive' },
];

const statusConfig: Record<string, { badgeStatus: 'success' | 'error' | 'default'; label: string }> = {
  connected: { badgeStatus: 'success', label: '已连接' },
  disconnected: { badgeStatus: 'error', label: '未连接' },
  unknown: { badgeStatus: 'default', label: '未知' },
};

export const DynamicDataSourcePage: React.FC = () => {
  const [dataSources, setDataSources] = useState<DataSourceDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [testResultModalOpen, setTestResultModalOpen] = useState(false);
  const [deleteConfirmCode, setDeleteConfirmCode] = useState<string | null>(null);
  const [testLoading, setTestLoading] = useState<number | null>(null);
  const [testResult, setTestResult] = useState<TestConnectionResult | null>(null);
  const [sqlQuery, setSqlQuery] = useState('');
  const [queryLoading, setQueryLoading] = useState(false);
  const [queryResult, setQueryResult] = useState<QueryResultDTO | null>(null);
  const [selectedSourceCode, setSelectedSourceCode] = useState<string>('');

  const [formData, setFormData] = useState<DataSourceRegisterParams>({
    code: '',
    name: '',
    type: 'mysql',
    jdbcUrl: '',
    username: '',
    password: '',
  });

  useEffect(() => {
    fetchDataSources();
  }, []);

  const fetchDataSources = async () => {
    setLoading(true);
    try {
      const result = await dynamicDataSourceApi.list();
      setDataSources(result);
    } catch {
      toast.error('获取动态数据源列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = () => {
    setFormData({
      code: '',
      name: '',
      type: 'mysql',
      jdbcUrl: '',
      username: '',
      password: '',
    });
    setRegisterModalOpen(true);
  };

  const handleSubmitRegister = async () => {
    if (!formData.code || !formData.name || !formData.jdbcUrl) {
      toast.error('请填写必填项');
      return;
    }
    try {
      await dynamicDataSourceApi.register(formData);
      toast.success('数据源注册成功');
      setRegisterModalOpen(false);
      fetchDataSources();
    } catch {
      toast.error('数据源注册失败');
    }
  };

  const handleTestConnection = async (ds: DataSourceDTO) => {
    setTestLoading(ds.id);
    setTestResult(null);
    try {
      const success = await dynamicDataSourceApi.testConnection({
        code: ds.code,
        type: ds.type,
        jdbcUrl: ds.jdbcUrl,
        username: ds.username,
        password: '',
      });
      const result: TestConnectionResult = {
        success,
        message: success ? '连接成功' : '连接失败',
      };
      setTestResult(result);
      setTestResultModalOpen(true);
      if (success) {
        fetchDataSources();
        toast.success('连接测试成功');
      } else {
        toast.error('连接测试失败');
      }
    } catch {
      setTestResult({ success: false, message: '连接测试出错' });
      setTestResultModalOpen(true);
      toast.error('连接测试出错');
    } finally {
      setTestLoading(null);
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmCode !== null) {
      try {
        await dynamicDataSourceApi.remove(deleteConfirmCode);
        toast.success('数据源删除成功');
        fetchDataSources();
      } catch {
        toast.error('删除数据源失败');
      }
      setDeleteConfirmCode(null);
    }
  };

  const handleExecuteQuery = async () => {
    if (!selectedSourceCode) {
      toast.error('请先选择数据源');
      return;
    }
    if (!sqlQuery.trim()) {
      toast.error('请输入SQL语句');
      return;
    }
    setQueryLoading(true);
    try {
      const result = await dynamicDataSourceApi.executeQuery({
        dataSourceCode: selectedSourceCode,
        sql: sqlQuery,
      });
      setQueryResult(result);
    } catch {
      toast.error('查询执行失败');
      setQueryResult(null);
    } finally {
      setQueryLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">动态数据源</h1>
          <p className="text-sm text-gray-500 mt-1">管理动态数据源连接与查询</p>
        </div>
        <Button onClick={handleRegister}>
          <Plus size={18} className="mr-1" />
          注册数据源
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Activity size={32} className="animate-spin text-gray-400" />
            </div>
          ) : dataSources.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Database size={48} className="mx-auto mb-3" />
              <p>暂无动态数据源</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Code</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">名称</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">类型</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">JDBC URL</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">状态</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">操作</th>
                </tr>
              </thead>
              <tbody>
                {dataSources.map((ds) => (
                  <tr key={ds.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono text-gray-900">{ds.code}</td>
                    <td className="py-3 px-4 text-gray-900">{ds.name}</td>
                    <td className="py-3 px-4">
                      <Badge status="info">{(ds.type || '').toUpperCase()}</Badge>
                    </td>
                    <td className="py-3 px-4 text-gray-600 max-w-xs truncate" title={ds.jdbcUrl}>
                      {ds.jdbcUrl}
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={statusConfig[ds.status]?.badgeStatus || 'default'}>
                        {statusConfig[ds.status]?.label || ds.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="text"
                          size="sm"
                          onClick={() => handleTestConnection(ds)}
                          disabled={testLoading === ds.id}
                        >
                          <TestTube size={16} />
                          {testLoading === ds.id ? '测试中' : '测试连接'}
                        </Button>
                        <Button
                          variant="text"
                          size="sm"
                          onClick={() => setDeleteConfirmCode(ds.code)}
                        >
                          <Trash2 size={16} className="text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <Card title="SQL 查询">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">选择数据源</label>
              <Select
                value={selectedSourceCode}
                onChange={(val) => setSelectedSourceCode(val as string)}
                options={[
                  { value: '', label: '请选择数据源' },
                  ...dataSources.map((ds) => ({ value: ds.code, label: `${ds.name} (${ds.code})` })),
                ]}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SQL 语句</label>
            <textarea
              value={sqlQuery}
              onChange={(e) => setSqlQuery(e.target.value)}
              placeholder="请输入 SQL 查询语句..."
              rows={5}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-sm resize-none"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleExecuteQuery} loading={queryLoading}>
              <Plug size={16} className="mr-1" />
              执行查询
            </Button>
          </div>

          {queryResult && (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">
                  查询结果 ({queryResult.rows.length} 行)
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      {queryResult.columns.map((col) => (
                        <th key={col} className="text-left py-2 px-4 font-medium text-gray-600">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {queryResult.rows.map((row, idx) => (
                      <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                        {queryResult.columns.map((col) => (
                          <td key={col} className="py-2 px-4 text-gray-700">
                            {String(row[col] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Card>

      <Modal
        open={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        title="注册数据源"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Code <span className="text-red-500">*</span>
              </label>
              <Input
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="数据源唯一标识"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                名称 <span className="text-red-500">*</span>
              </label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="数据源名称"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">类型</label>
            <Select
              value={formData.type}
              onChange={(val) => setFormData({ ...formData, type: val as string })}
              options={sourceTypeOptions}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              JDBC URL <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.jdbcUrl}
              onChange={(e) => setFormData({ ...formData, jdbcUrl: e.target.value })}
              placeholder="jdbc:mysql://host:port/database"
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
                placeholder="数据库密码"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setRegisterModalOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSubmitRegister}>注册</Button>
        </div>
      </Modal>

      <Modal
        open={testResultModalOpen}
        onClose={() => setTestResultModalOpen(false)}
        title="连接测试结果"
        size="sm"
      >
        {testResult && (
          <div className="space-y-4">
            <div className={`p-4 rounded-lg ${testResult.success ? 'bg-green-50' : 'bg-red-50'}`}>
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${testResult.success ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className={`font-semibold ${testResult.success ? 'text-green-900' : 'text-red-900'}`}>
                  {testResult.success ? '连接成功' : '连接失败'}
                </span>
              </div>
              <p className={`mt-2 text-sm ${testResult.success ? 'text-green-800' : 'text-red-800'}`}>
                {testResult.message}
              </p>
              {testResult.success && testResult.latency !== undefined && (
                <p className="mt-1 text-sm text-green-700">
                  延迟: {testResult.latency}ms
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <Button onClick={() => setTestResultModalOpen(false)}>关闭</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={deleteConfirmCode !== null}
        onClose={() => setDeleteConfirmCode(null)}
        title="确认删除"
        size="sm"
      >
        <p className="text-gray-600">确定要删除该动态数据源吗？此操作无法撤销。</p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteConfirmCode(null)}>
            取消
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            删除
          </Button>
        </div>
      </Modal>
    </div>
  );
};
