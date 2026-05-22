import React, { useState, useEffect, useCallback } from 'react';
import { Database, Table2, Plus, Upload, BarChart3, RefreshCw, Settings, Wifi, WifiOff } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { dorisApi, DorisTableInfo, DorisQueryStats, DorisColumnDef } from '@/services/dorisApi';
import { dataSourceApi } from '@/services/systemApi';
import { DataSourceDTO } from '@/types';
import toast from 'react-hot-toast';

interface ColumnRow {
  name: string;
  type: string;
}

const formatDataSize = (bytes: number | null): string => {
  if (bytes == null) return '-';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
};

export const DorisManagePage: React.FC = () => {
  const [dataSources, setDataSources] = useState<DataSourceDTO[]>([]);
  const [dataSourceId, setDataSourceId] = useState<number>(0);
  const [selectedDs, setSelectedDs] = useState<DataSourceDTO | null>(null);
  const [tables, setTables] = useState<DorisTableInfo[]>([]);
  const [selectedTable, setSelectedTable] = useState<DorisTableInfo | null>(null);
  const [queryStats, setQueryStats] = useState<DorisQueryStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [streamLoadModalOpen, setStreamLoadModalOpen] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [newTableName, setNewTableName] = useState('');
  const [columns, setColumns] = useState<ColumnRow[]>([{ name: '', type: 'INT' }]);
  const [streamTableName, setStreamTableName] = useState('');
  const [streamData, setStreamData] = useState('');
  const [streamFormat, setStreamFormat] = useState<'CSV' | 'JSON'>('CSV');
  const [submitting, setSubmitting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [editForm, setEditForm] = useState({ host: '', port: 9030, databaseName: '', username: '', password: '' });

  const fetchDataSources = useCallback(async () => {
    try {
      const result = await dataSourceApi.list(1, 100);
      const dorisSources = result.records.filter(ds => ds.sourceType === 'doris' || ds.sourceType === 'DORIS');
      setDataSources(dorisSources);
      if (dorisSources.length > 0 && dataSourceId === 0) {
        setDataSourceId(dorisSources[0].id);
        setSelectedDs(dorisSources[0]);
      }
    } catch {
      toast.error('获取数据源列表失败');
    }
  }, [dataSourceId]);

  useEffect(() => {
    fetchDataSources();
  }, []);

  useEffect(() => {
    if (dataSourceId > 0) {
      const ds = dataSources.find(d => d.id === dataSourceId) || null;
      setSelectedDs(ds);
      fetchTables();
      fetchQueryStats();
    }
  }, [dataSourceId]);

  const fetchTables = async () => {
    if (!dataSourceId) return;
    setLoading(true);
    setSelectedTable(null);
    try {
      const result = await dorisApi.listTables(dataSourceId);
      setTables(result);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '获取表列表失败，请检查数据源连接配置';
      toast.error(msg);
      setTables([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchQueryStats = async () => {
    if (!dataSourceId) return;
    try {
      const result = await dorisApi.getQueryStats(dataSourceId);
      setQueryStats(result);
    } catch {
      setQueryStats(null);
    }
  };

  const handleTableClick = async (tableName: string) => {
    setDetailLoading(true);
    try {
      const detail = await dorisApi.getTableDetail(dataSourceId, tableName);
      setSelectedTable(detail);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '获取表详情失败');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleTestConnection = async () => {
    if (!dataSourceId) return;
    setTesting(true);
    setTestResult(null);
    try {
      const result = await dataSourceApi.testConnection(dataSourceId);
      setTestResult({ success: result.success, message: result.message });
      if (result.success) {
        toast.success('连接测试成功');
      } else {
        toast.error(`连接失败: ${result.message}`);
      }
    } catch {
      setTestResult({ success: false, message: '连接测试失败' });
      toast.error('连接测试失败');
    } finally {
      setTesting(false);
    }
  };

  const handleOpenConfig = () => {
    if (selectedDs) {
      setEditForm({
        host: selectedDs.host,
        port: selectedDs.port,
        databaseName: selectedDs.databaseName,
        username: selectedDs.username,
        password: '',
      });
    }
    setTestResult(null);
    setConfigModalOpen(true);
  };

  const handleSaveConfig = async () => {
    if (!dataSourceId) return;
    setSubmitting(true);
    try {
      await dataSourceApi.update(dataSourceId, editForm);
      toast.success('数据源配置已更新');
      setConfigModalOpen(false);
      await fetchDataSources();
      fetchTables();
      fetchQueryStats();
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '更新配置失败');
    } finally {
      setSubmitting(false);
    }
  };

  const addColumn = () => {
    setColumns([...columns, { name: '', type: 'INT' }]);
  };

  const removeColumn = (index: number) => {
    if (columns.length <= 1) return;
    setColumns(columns.filter((_, i) => i !== index));
  };

  const updateColumn = (index: number, field: keyof ColumnRow, value: string) => {
    const updated = [...columns];
    updated[index] = { ...updated[index], [field]: value };
    setColumns(updated);
  };

  const handleCreateTable = async () => {
    if (!newTableName.trim()) {
      toast.error('请输入表名');
      return;
    }
    const validColumns = columns.filter(c => c.name.trim());
    if (validColumns.length === 0) {
      toast.error('请至少添加一个列');
      return;
    }
    setSubmitting(true);
    try {
      await dorisApi.createTable({
        dataSourceId,
        tableName: newTableName.trim(),
        columns: validColumns,
      });
      toast.success('建表成功');
      setCreateModalOpen(false);
      setNewTableName('');
      setColumns([{ name: '', type: 'INT' }]);
      fetchTables();
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '建表失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStreamLoad = async () => {
    if (!streamTableName.trim()) {
      toast.error('请输入表名');
      return;
    }
    if (!streamData.trim()) {
      toast.error('请输入数据');
      return;
    }
    setSubmitting(true);
    try {
      const loadedRows = await dorisApi.streamLoad({
        dataSourceId,
        tableName: streamTableName.trim(),
        data: streamData.trim(),
        format: streamFormat,
      });
      toast.success(`导入完成: 成功${loadedRows}行`);
      setStreamLoadModalOpen(false);
      setStreamTableName('');
      setStreamData('');
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '导入失败');
    } finally {
      setSubmitting(false);
    }
  };

  const getPartitionType = (table: DorisTableInfo): string => {
    if (table.partitionInfo) return table.partitionInfo.type || 'UNPARTITIONED';
    return 'UNPARTITIONED';
  };

  const getReplicationNum = (_table: DorisTableInfo): string => {
    return '-';
  };

  const renderColumns = (cols: DorisColumnDef[] | null) => {
    if (!cols || cols.length === 0) return null;
    return (
      <table className="w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">列名</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">类型</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">主键</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">可空</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">注释</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {cols.map((col) => (
            <tr key={col.name} className="hover:bg-gray-50">
              <td className="px-3 py-2 font-medium text-gray-900">{col.name}</td>
              <td className="px-3 py-2 text-gray-600">
                <Badge status="info" size="sm">{col.type}</Badge>
              </td>
              <td className="px-3 py-2">{col.isKey ? <Badge status="success" size="sm">是</Badge> : '-'}</td>
              <td className="px-3 py-2">{col.nullable ? '是' : '否'}</td>
              <td className="px-3 py-2 text-gray-500">{col.comment || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Database size={28} className="text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-900">Doris管理</h1>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={dataSourceId}
            onChange={(e) => setDataSourceId(Number(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[200px]"
          >
            <option value={0}>选择数据源</option>
            {dataSources.map(ds => (
              <option key={ds.id} value={ds.id}>
                {ds.sourceName} ({ds.host}:{ds.port})
              </option>
            ))}
          </select>
          {selectedDs && (
            <>
              <Button variant="secondary" size="sm" onClick={handleTestConnection} loading={testing}>
                {testing ? <RefreshCw size={14} className="mr-1 animate-spin" /> : <Wifi size={14} className="mr-1" />}
                测试连接
              </Button>
              <Button variant="secondary" size="sm" onClick={handleOpenConfig}>
                <Settings size={14} className="mr-1" />
                配置
              </Button>
            </>
          )}
          <Button variant="secondary" onClick={() => { fetchTables(); fetchQueryStats(); }} disabled={!dataSourceId}>
            <RefreshCw size={14} className="mr-1" />
            刷新
          </Button>
        </div>
      </div>

      {selectedDs && (
        <div className="mb-4 flex items-center gap-4 px-4 py-2 bg-gray-50 rounded-lg text-sm text-gray-600">
          <span>数据源: <strong>{selectedDs.sourceName}</strong></span>
          <span>地址: <strong>{selectedDs.host}:{selectedDs.port}</strong></span>
          <span>数据库: <strong>{selectedDs.databaseName}</strong></span>
          <Badge status={selectedDs.status === 'active' || selectedDs.status === 'connected' ? 'success' : 'error'} size="sm">
            {selectedDs.status === 'active' || selectedDs.status === 'connected' ? '已连接' : '未连接'}
          </Badge>
        </div>
      )}

      {!dataSourceId ? (
        <Card>
          <div className="text-center py-16 text-gray-400">
            <WifiOff size={48} className="mx-auto mb-4" />
            <p className="text-lg font-medium">请选择数据源</p>
            <p className="text-sm mt-1">从上方下拉框选择一个 Doris 数据源，或点击"配置"添加新的数据源</p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Card
              title="表列表"
              actions={
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => setCreateModalOpen(true)}>
                    <Plus size={14} className="mr-1" />
                    建表
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setStreamLoadModalOpen(true)}>
                    <Upload size={14} className="mr-1" />
                    导入
                  </Button>
                </div>
              }
            >
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
                </div>
              ) : tables.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <Table2 size={32} className="mx-auto mb-2" />
                  <p className="text-sm">暂无表数据</p>
                </div>
              ) : (
                <div className="space-y-1 max-h-[500px] overflow-y-auto">
                  {tables.map((table) => (
                    <div
                      key={table.tableName}
                      onClick={() => handleTableClick(table.tableName)}
                      className={`flex items-center justify-between px-3 py-2 rounded-md cursor-pointer transition-colors ${
                        selectedTable?.tableName === table.tableName
                          ? 'bg-blue-50 text-blue-700'
                          : 'hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Table2 size={14} />
                        <span className="text-sm font-medium">{table.tableName}</span>
                      </div>
                      <Badge size="sm">{(table.rowCount ?? 0).toLocaleString()}行</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <Card title="表详情">
              {detailLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
                </div>
              ) : selectedTable ? (
                <div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <span className="text-xs text-gray-500">表名</span>
                      <p className="text-sm font-medium text-gray-900">{selectedTable.tableName}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">行数</span>
                      <p className="text-sm font-medium text-gray-900">{(selectedTable.rowCount ?? 0).toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">大小</span>
                      <p className="text-sm font-medium text-gray-900">{formatDataSize(selectedTable.dataSize)}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">引擎</span>
                      <p className="text-sm font-medium text-gray-900">{selectedTable.engine || 'OLAP'}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">分区类型</span>
                      <p className="text-sm font-medium text-gray-900">{getPartitionType(selectedTable)}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">副本数</span>
                      <p className="text-sm font-medium text-gray-900">{getReplicationNum(selectedTable)}</p>
                    </div>
                    {selectedTable.distributionInfo && (
                      <div>
                        <span className="text-xs text-gray-500">分桶数</span>
                        <p className="text-sm font-medium text-gray-900">{selectedTable.distributionInfo.buckets || '-'}</p>
                      </div>
                    )}
                    {selectedTable.partitionInfo?.partitionColumn && (
                      <div>
                        <span className="text-xs text-gray-500">分区列</span>
                        <p className="text-sm font-medium text-gray-900">{selectedTable.partitionInfo.partitionColumn}</p>
                      </div>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    {renderColumns(selectedTable.columns)}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <Database size={32} className="mx-auto mb-2" />
                  <p className="text-sm">请从左侧选择一个表查看详情</p>
                </div>
              )}
            </Card>

            <Card title="查询统计" actions={<BarChart3 size={16} className="text-gray-400" />}>
              {queryStats ? (
                <div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                    <div className="bg-blue-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-blue-500">活跃查询</p>
                      <p className="text-lg font-bold text-blue-700">{queryStats.activeQueries ?? 0}</p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-green-500">扫描行数</p>
                      <p className="text-lg font-bold text-green-700">{(queryStats.totalScanRows ?? 0).toLocaleString()}</p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-purple-500">扫描字节</p>
                      <p className="text-lg font-bold text-purple-700">{formatDataSize(queryStats.totalScanBytes ?? 0)}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <BarChart3 size={32} className="mx-auto mb-2" />
                  <p className="text-sm">暂无查询统计数据</p>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        title="数据源连接配置"
      >
        <div className="space-y-4">
          <Input
            label="主机地址"
            value={editForm.host}
            onChange={(e) => setEditForm({ ...editForm, host: e.target.value })}
            placeholder="例如: 192.168.1.100"
          />
          <Input
            label="端口"
            type="number"
            value={String(editForm.port)}
            onChange={(e) => setEditForm({ ...editForm, port: Number(e.target.value) || 9030 })}
            placeholder="默认: 9030"
          />
          <Input
            label="数据库名"
            value={editForm.databaseName}
            onChange={(e) => setEditForm({ ...editForm, databaseName: e.target.value })}
            placeholder="请输入数据库名"
          />
          <Input
            label="用户名"
            value={editForm.username}
            onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
            placeholder="请输入用户名"
          />
          <Input
            label="密码"
            type="password"
            value={editForm.password}
            onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
            placeholder="留空则不修改密码"
          />
          {testResult && (
            <div className={`p-3 rounded-lg text-sm ${testResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {testResult.success ? '✓ 连接成功' : `✗ ${testResult.message}`}
            </div>
          )}
          <div className="flex justify-between">
            <Button variant="secondary" onClick={handleTestConnection} loading={testing}>
              <Wifi size={14} className="mr-1" />
              测试连接
            </Button>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setConfigModalOpen(false)}>取消</Button>
              <Button onClick={handleSaveConfig} loading={submitting}>保存配置</Button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="创建表"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCreateModalOpen(false)}>取消</Button>
            <Button loading={submitting} onClick={handleCreateTable}>创建</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label="表名"
            value={newTableName}
            onChange={(e) => setNewTableName(e.target.value)}
            placeholder="请输入表名"
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">列定义</label>
            <div className="space-y-2">
              {columns.map((col, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    value={col.name}
                    onChange={(e) => updateColumn(index, 'name', e.target.value)}
                    placeholder="列名"
                    className="flex-1"
                  />
                  <select
                    value={col.type}
                    onChange={(e) => updateColumn(index, 'type', e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="INT">INT</option>
                    <option value="BIGINT">BIGINT</option>
                    <option value="FLOAT">FLOAT</option>
                    <option value="DOUBLE">DOUBLE</option>
                    <option value="DECIMAL">DECIMAL</option>
                    <option value="VARCHAR">VARCHAR</option>
                    <option value="CHAR">CHAR</option>
                    <option value="TEXT">TEXT</option>
                    <option value="DATE">DATE</option>
                    <option value="DATETIME">DATETIME</option>
                    <option value="BOOLEAN">BOOLEAN</option>
                  </select>
                  <Button
                    variant="text"
                    size="sm"
                    onClick={() => removeColumn(index)}
                    disabled={columns.length <= 1}
                  >
                    删除
                  </Button>
                </div>
              ))}
            </div>
            <Button variant="secondary" size="sm" onClick={addColumn} className="mt-2">
              <Plus size={14} className="mr-1" />
              添加列
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={streamLoadModalOpen}
        onClose={() => setStreamLoadModalOpen(false)}
        title="Stream Load 导入"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setStreamLoadModalOpen(false)}>取消</Button>
            <Button loading={submitting} onClick={handleStreamLoad}>导入</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label="目标表名"
            value={streamTableName}
            onChange={(e) => setStreamTableName(e.target.value)}
            placeholder="请输入目标表名"
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">数据格式</label>
            <select
              value={streamFormat}
              onChange={(e) => setStreamFormat(e.target.value as 'CSV' | 'JSON')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="CSV">CSV</option>
              <option value="JSON">JSON</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">数据内容</label>
            <textarea
              value={streamData}
              onChange={(e) => setStreamData(e.target.value)}
              placeholder={streamFormat === 'CSV' ? '每行一条记录，字段用Tab分隔' : 'JSON数组格式'}
              rows={8}
              className="w-full px-3 py-2 border border-gray-300 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
