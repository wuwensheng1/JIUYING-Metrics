import React, { useState, useEffect } from 'react';
import { RefreshCw, User, Link2, Users } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { userMappingApi, UserMappingDTO } from '@/services/userMappingApi';
import toast from 'react-hot-toast';

export const UserMappingPage: React.FC = () => {
  const [mappings, setMappings] = useState<UserMappingDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingUserId, setSyncingUserId] = useState<number | null>(null);
  const [confirmSyncAll, setConfirmSyncAll] = useState(false);

  const fetchMappings = async () => {
    setLoading(true);
    try {
      const result = await userMappingApi.list();
      setMappings(result);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '获取用户映射列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMappings();
  }, []);

  const handleSyncAll = async () => {
    setSyncingAll(true);
    try {
      await userMappingApi.syncAll();
      toast.success('全部用户同步完成');
      fetchMappings();
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '同步全部用户失败');
    } finally {
      setSyncingAll(false);
      setConfirmSyncAll(false);
    }
  };

  const handleSyncUser = async (userId: number) => {
    setSyncingUserId(userId);
    try {
      await userMappingApi.syncUser(userId);
      toast.success('用户同步成功');
      fetchMappings();
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '用户同步失败');
    } finally {
      setSyncingUserId(null);
    }
  };

  const getSyncStatusBadge = (status: string) => {
    const statusMap: Record<string, 'success' | 'warning' | 'error'> = {
      synced: 'success',
      pending: 'warning',
      failed: 'error',
    };
    const labelMap: Record<string, string> = {
      synced: '已同步',
      pending: '待同步',
      failed: '同步失败',
    };
    return <Badge status={statusMap[status] || 'default'}>{labelMap[status] || status}</Badge>;
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link2 size={28} className="text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-900">用户映射</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="danger"
            onClick={() => setConfirmSyncAll(true)}
            loading={syncingAll}
          >
            <Users size={16} className="mr-1" />
            同步全部用户
          </Button>
          <Button variant="secondary" onClick={fetchMappings} loading={loading}>
            <RefreshCw size={16} className="mr-1" />
            刷新
          </Button>
        </div>
      </div>

      <Card noPadding>
        <div className="overflow-x-auto">
          {loading && mappings.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw size={32} className="animate-spin text-gray-400" />
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">用户ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">用户名</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">SuperSonic用户ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">同步状态</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">最后同步时间</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {mappings.map((mapping) => (
                  <tr key={mapping.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <User size={14} className="text-gray-400" />
                        <span className="text-sm font-medium text-gray-900">{mapping.userId}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{mapping.username}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {mapping.supersonicUserId ?? (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">{getSyncStatusBadge(mapping.syncStatus)}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {mapping.lastSyncTime ?? (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        variant="text"
                        size="sm"
                        onClick={() => handleSyncUser(mapping.userId)}
                        loading={syncingUserId === mapping.userId}
                      >
                        同步
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {!loading && mappings.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <Users size={48} className="mx-auto mb-3 text-gray-300" />
            <p>暂无用户映射数据</p>
          </div>
        )}
      </Card>

      {confirmSyncAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setConfirmSyncAll(false)} />
          <div className="relative bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">确认同步全部用户</h3>
            <p className="text-sm text-gray-600 mb-6">确定要同步全部用户映射吗？此操作可能需要一些时间。</p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setConfirmSyncAll(false)}>取消</Button>
              <Button onClick={handleSyncAll} loading={syncingAll}>确认同步</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
