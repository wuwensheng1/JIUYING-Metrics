import React, { useState, useEffect } from 'react';
import { RefreshCw, ArrowUpDown, ArrowDownToLine, ArrowUpFromLine, Database, BarChart3, Tag, Activity, Loader2, CheckCircle2, XCircle, AlertTriangle, Zap, Download, ArrowLeftRight, RefreshCcw } from 'lucide-react';
import { semanticApi } from '@/services/semanticApi';
import { supersonicApi, SemanticDiff } from '@/services/supersonicApi';
import toast from 'react-hot-toast';

interface SyncStatus {
  lastSyncTime: string | null;
  syncedMetrics: number;
  syncedDimensions: number;
  syncedTags: number;
  superSonicAvailable: boolean;
}

export const SemanticSync: React.FC = () => {
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [diff, setDiff] = useState<SemanticDiff | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      const s = await semanticApi.getSyncStatus();
      setStatus(s);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '获取同步状态失败');
    }
  };

  const fetchDiff = async () => {
    try {
      const d = await supersonicApi.getSemanticDiff();
      setDiff(d);
    } catch (error: unknown) {
      toast.error((error instanceof Error ? error.message : undefined) || '获取语义差异失败');
    }
  };

  useEffect(() => {
    fetchStatus();
    fetchDiff();
  }, []);

  const handleSync = async (type: string) => {
    setLoading(type);
    try {
      switch (type) {
        case 'metrics':
          await semanticApi.syncAllMetrics();
          toast.success('指标同步完成');
          break;
        case 'dimensions':
          await semanticApi.syncAllDimensions();
          toast.success('维度同步完成');
          break;
        case 'tags':
          await semanticApi.syncAllTags();
          toast.success('标签同步完成');
          break;
        case 'pull':
          await supersonicApi.pullFromSuperSonic();
          toast.success('从 SuperSonic 拉取完成');
          break;
        case 'permissions':
          await supersonicApi.syncPermissions();
          toast.success('权限同步完成');
          break;
        case 'users':
          await supersonicApi.syncAllUsers();
          toast.success('用户同步完成');
          break;
        case 'schema':
          await supersonicApi.refreshSchemaMappings();
          toast.success('Schema映射刷新完成');
          break;
        case 'init':
          await semanticApi.initSuperSonic();
          toast.success('SuperSonic 初始化完成');
          break;
        case 'pullMetrics':
          await semanticApi.pullMetrics();
          toast.success('指标拉取完成');
          break;
        case 'pullDimensions':
          await semanticApi.pullDimensions();
          toast.success('维度拉取完成');
          break;
        case 'bidirectional':
          await semanticApi.fullBidirectionalSync();
          toast.success('全量双向同步完成');
          break;
      }
      fetchStatus();
      fetchDiff();
    } catch {
      toast.error('同步失败，请检查 SuperSonic 配置');
    } finally {
      setLoading(null);
    }
  };

  const SyncButton = ({ type, label, icon }: { type: string; label: string; icon: React.ReactNode }) => (
    <button
      onClick={() => handleSync(type)}
      disabled={loading !== null}
      className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-emerald-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading === type ? <Loader2 size={16} className="animate-spin text-emerald-500" /> : icon}
      <span className="text-sm font-medium text-gray-700">{label}</span>
    </button>
  );

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">语义同步管理</h1>
        <p className="text-gray-500 mt-1">管理 JIUYING Metrics 与 SuperSonic 语义层的双向同步</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 size={18} className="text-blue-500" />
            <span className="text-sm text-gray-500">已同步指标</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{status?.syncedMetrics ?? '-'}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Database size={18} className="text-purple-500" />
            <span className="text-sm text-gray-500">已同步维度</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{status?.syncedDimensions ?? '-'}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Tag size={18} className="text-amber-500" />
            <span className="text-sm text-gray-500">已同步标签</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{status?.syncedTags ?? '-'}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Activity size={18} className={status?.superSonicAvailable ? 'text-emerald-500' : 'text-red-500'} />
            <span className="text-sm text-gray-500">SuperSonic 状态</span>
          </div>
          <div className="flex items-center gap-2">
            {status?.superSonicAvailable ? (
              <><CheckCircle2 size={18} className="text-emerald-500" /><span className="text-sm font-medium text-emerald-600">已连接</span></>
            ) : (
              <><XCircle size={18} className="text-red-500" /><span className="text-sm font-medium text-red-600">未连接</span></>
            )}
          </div>
        </div>
      </div>

      {diff && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
          <h3 className="text-base font-semibold text-gray-900 mb-3">语义差异对比</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{diff.localMetrics ?? 0}</div>
              <div className="text-xs text-blue-500">本地指标</div>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">{diff.superSonicMetrics ?? 0}</div>
              <div className="text-xs text-purple-500">SuperSonic指标</div>
            </div>
            <div className="text-center p-3 bg-emerald-50 rounded-lg">
              <div className="text-2xl font-bold text-emerald-600">{diff.localDimensions ?? 0}</div>
              <div className="text-xs text-emerald-500">本地维度</div>
            </div>
            <div className="text-center p-3 bg-amber-50 rounded-lg">
              <div className="text-2xl font-bold text-amber-600">{diff.superSonicDimensions ?? 0}</div>
              <div className="text-xs text-amber-500">SuperSonic维度</div>
            </div>
          </div>
          {diff.missingInSuperSonic && diff.missingInSuperSonic.length > 0 && (
            <div className="mt-3 p-3 bg-yellow-50 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle size={14} className="text-yellow-600" />
                <span className="text-sm font-medium text-yellow-700">仅在本地存在的指标（需要推送）</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {diff.missingInSuperSonic.map((code: string) => (
                  <span key={code} className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded">{code}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
        <h3 className="text-base font-semibold text-gray-900 mb-4">推送同步（本地 → SuperSonic）</h3>
        <div className="flex flex-wrap gap-3">
          <SyncButton type="metrics" label="同步指标" icon={<ArrowUpFromLine size={16} className="text-blue-500" />} />
          <SyncButton type="dimensions" label="同步维度" icon={<ArrowUpFromLine size={16} className="text-purple-500" />} />
          <SyncButton type="tags" label="同步标签" icon={<ArrowUpFromLine size={16} className="text-amber-500" />} />
          <SyncButton type="permissions" label="同步权限" icon={<ArrowUpFromLine size={16} className="text-rose-500" />} />
          <SyncButton type="users" label="同步用户" icon={<ArrowUpFromLine size={16} className="text-cyan-500" />} />
          <SyncButton type="schema" label="刷新Schema映射" icon={<RefreshCw size={16} className="text-emerald-500" />} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="text-base font-semibold text-gray-900 mb-4">拉取同步（SuperSonic → 本地）</h3>
        <div className="flex flex-wrap gap-3">
          <SyncButton type="pull" label="从 SuperSonic 拉取" icon={<ArrowDownToLine size={16} className="text-violet-500" />} />
          <SyncButton type="pullMetrics" label="拉取指标" icon={<Download size={16} className="text-blue-500" />} />
          <SyncButton type="pullDimensions" label="拉取维度" icon={<Download size={16} className="text-purple-500" />} />
        </div>
        <p className="text-xs text-gray-400 mt-3">拉取同步将 SuperSonic 语义层中的指标和维度定义同步到本地数据库</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="text-base font-semibold text-gray-900 mb-4">双向同步</h3>
        <div className="flex flex-wrap gap-3">
          <SyncButton type="bidirectional" label="全量双向同步" icon={<ArrowLeftRight size={16} className="text-emerald-500" />} />
        </div>
        <p className="text-xs text-gray-400 mt-3">双向同步将本地与 SuperSonic 的指标和维度进行双向对齐</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="text-base font-semibold text-gray-900 mb-4">初始化</h3>
        <div className="flex flex-wrap gap-3">
          <SyncButton type="init" label="初始化SuperSonic" icon={<Zap size={16} className="text-amber-500" />} />
        </div>
        <p className="text-xs text-gray-400 mt-3">初始化 SuperSonic 语义层连接和基础配置</p>
      </div>

      {status?.lastSyncTime && (
        <div className="mt-4 text-xs text-gray-400 text-right">
          上次同步时间: {status.lastSyncTime}
        </div>
      )}
    </div>
  );
};
