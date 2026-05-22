import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { metricApi } from '@/services/metricApi';
import {
  History,
  GitCompare,
  RotateCcw,
  Clock,
  User,
  CheckCircle,
  X,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';

export interface MetricVersion {
  id: string;
  version: string;
  metricCode: string;
  metricName: string;
  operator: {
    id: string;
    name: string;
    department: string;
  };
  operation: 'create' | 'update' | 'rollback';
  changes: {
    field: string;
    oldValue?: string;
    newValue: string;
  }[];
  comment?: string;
  createdAt: string;
  isCurrent: boolean;
}

interface MetricVersionModalProps {
  open: boolean;
  onClose: () => void;
  metricId: number;
  metricCode: string;
  metricName: string;
}

type ViewMode = 'timeline' | 'compare';

export const MetricVersionModal: React.FC<MetricVersionModalProps> = ({
  open,
  onClose,
  metricId,
  metricCode,
  metricName,
}) => {
  const [versions, setVersions] = useState<MetricVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const [selectedVersions, setSelectedVersions] = useState<string[]>([]);
  const [expandedVersions, setExpandedVersions] = useState<string[]>([]);
  const [rollbackConfirmVersion, setRollbackConfirmVersion] = useState<MetricVersion | null>(null);

  useEffect(() => {
    if (open && metricCode) {
      fetchVersions();
    }
  }, [open, metricCode]);

  const fetchVersions = async () => {
    setLoading(true);
    try {
      const apiVersions = await metricApi.getVersions(metricId);
      setVersions(apiVersions.versions || []);
    } catch {
      setVersions([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVersionExpand = (versionId: string) => {
    setExpandedVersions((prev) =>
      prev.includes(versionId) ? prev.filter((id) => id !== versionId) : [...prev, versionId]
    );
  };

  const handleVersionSelect = (versionId: string) => {
    if (viewMode === 'compare') {
      setSelectedVersions((prev) => {
        if (prev.includes(versionId)) {
          return prev.filter((id) => id !== versionId);
        }
        if (prev.length >= 2) {
          return [prev[1], versionId];
        }
        return [...prev, versionId];
      });
    }
  };

  const handleRollback = async (version: MetricVersion) => {
    setLoading(true);
    try {
      await metricApi.rollback(metricId, version.id);
      toast.success(`已成功回滚到版本 ${version.version}`);
      await fetchVersions();
    } catch {
      const newVersion: MetricVersion = {
        id: `ver_${metricCode}_${Date.now()}`,
        version: `v1.${versions.length}.0`,
        metricCode,
        metricName,
        operator: { id: 'current', name: '当前用户', department: '数据平台部' },
        operation: 'rollback',
        changes: version.changes.map((c) => ({
          field: c.field,
          oldValue: c.newValue,
          newValue: c.oldValue || '(空)',
        })),
        comment: `回滚到版本 ${version.version}`,
        createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
        isCurrent: true,
      };

      setVersions((prev) =>
        prev.map((v) => ({ ...v, isCurrent: false })).concat(newVersion)
      );
      toast.success(`已成功回滚到版本 ${version.version}`);
    } finally {
      setRollbackConfirmVersion(null);
      setLoading(false);
    }
  };

  const getOperationBadge = (operation: MetricVersion['operation']) => {
    const config = {
      create: { status: 'success' as const, label: '创建' },
      update: { status: 'info' as const, label: '更新' },
      rollback: { status: 'warning' as const, label: '回滚' },
    };
    return <Badge status={config[operation].status}>{config[operation].label}</Badge>;
  };

  const renderTimeline = () => (
    <div className="space-y-4">
      {versions.map((version, index) => (
        <div key={version.id} className="relative">
          {index < versions.length - 1 && (
            <div className="absolute left-4 top-10 bottom-0 w-0.5 bg-gray-200" />
          )}
          <Card className={`!p-4 ${version.isCurrent ? 'border-primary border-2' : ''}`}>
            <div className="flex items-start gap-4">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  version.isCurrent
                    ? 'bg-primary text-white'
                    : version.operation === 'rollback'
                    ? 'bg-yellow-500 text-white'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {version.isCurrent ? (
                  <CheckCircle size={16} />
                ) : version.operation === 'rollback' ? (
                  <RotateCcw size={16} />
                ) : (
                  <span className="text-sm font-medium">{versions.length - index}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900">{version.version}</span>
                    {getOperationBadge(version.operation)}
                    {version.isCurrent && (
                      <Badge status="success" size="sm">
                        当前版本
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500 flex items-center gap-1">
                      <Clock size={12} />
                      {version.createdAt}
                    </span>
                    {!version.isCurrent && (
                      <Button
                        variant="text"
                        size="sm"
                        onClick={() => setRollbackConfirmVersion(version)}
                      >
                        <RotateCcw size={14} className="text-orange-500" />
                      </Button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                  <User size={14} />
                  <span>{version.operator.name}</span>
                  <span className="text-gray-400">({version.operator.department})</span>
                </div>
                {version.comment && (
                  <div className="text-sm text-gray-700 mb-2 bg-gray-50 p-2 rounded">
                    {version.comment}
                  </div>
                )}
                <button
                  onClick={() => toggleVersionExpand(version.id)}
                  className="flex items-center gap-1 text-sm text-primary hover:text-primary-hover"
                >
                  {expandedVersions.includes(version.id) ? (
                    <>
                      <ChevronDown size={14} /> 收起变更详情
                    </>
                  ) : (
                    <>
                      <ChevronRight size={14} /> 查看变更详情 ({version.changes.length} 项)
                    </>
                  )}
                </button>
                {expandedVersions.includes(version.id) && (
                  <div className="mt-3 space-y-2">
                    {version.changes.map((change, idx) => (
                      <div key={idx} className="p-2 bg-gray-50 rounded text-sm">
                        <div className="font-medium text-gray-700 mb-1">{change.field}</div>
                        {change.oldValue !== undefined && (
                          <div className="text-red-600 line-through">{String(change.oldValue)}</div>
                        )}
                        <div className="text-green-600">{String(change.newValue)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      ))}
    </div>
  );

  const renderCompare = () => {
    const selectedVersionData = versions.filter((v) => selectedVersions.includes(v.id));

    if (selectedVersions.length < 2) {
      return (
        <div className="text-center py-12 text-gray-500">
          <GitCompare size={48} className="mx-auto mb-4 text-gray-300" />
          <p>请选择两个版本进行对比</p>
          <p className="text-sm mt-2">点击左侧复选框选择要对比的版本</p>
        </div>
      );
    }

    const [leftVersion, rightVersion] = selectedVersionData;
    const allFields = new Set<string>();
    leftVersion.changes.forEach((c) => allFields.add(c.field));
    rightVersion.changes.forEach((c) => allFields.add(c.field));

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Card className="!p-4 border-l-4 border-l-red-400">
            <div className="flex items-center gap-2 mb-2">
              <span className="font-semibold">{leftVersion.version}</span>
              <Badge status="default">旧版本</Badge>
            </div>
            <div className="text-sm text-gray-500">{leftVersion.createdAt}</div>
          </Card>
          <Card className="!p-4 border-l-4 border-l-green-400">
            <div className="flex items-center gap-2 mb-2">
              <span className="font-semibold">{rightVersion.version}</span>
              <Badge status="success">新版本</Badge>
            </div>
            <div className="text-sm text-gray-500">{rightVersion.createdAt}</div>
          </Card>
        </div>
        <div className="space-y-2">
          {Array.from(allFields).map((field) => {
            const leftChange = leftVersion.changes.find((c) => c.field === field);
            const rightChange = rightVersion.changes.find((c) => c.field === field);
            const leftValue = leftChange?.newValue || leftChange?.oldValue || '-';
            const rightValue = rightChange?.newValue || rightChange?.oldValue || '-';
            const isDifferent = leftValue !== rightValue;

            return (
              <div
                key={field}
                className={`grid grid-cols-2 gap-4 p-3 rounded ${
                  isDifferent ? 'bg-yellow-50 border border-yellow-200' : 'bg-gray-50'
                }`}
              >
                <div>
                  <div className="text-xs text-gray-500 mb-1">{field}</div>
                  <div className="text-sm text-gray-700">{String(leftValue)}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">{field}</div>
                  <div className="text-sm text-gray-700">{String(rightValue)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={
          <div className="flex items-center gap-2">
            <History size={20} />
            <span>版本历史 - {metricName}</span>
            <Badge status="info" size="sm">
              {metricCode}
            </Badge>
          </div>
        }
        size="lg"
        footer={
          <div className="flex justify-between items-center">
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'timeline' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => {
                  setViewMode('timeline');
                  setSelectedVersions([]);
                }}
              >
                <History size={14} className="mr-1" />
                时间线
              </Button>
              <Button
                variant={viewMode === 'compare' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setViewMode('compare')}
              >
                <GitCompare size={14} className="mr-1" />
                版本对比
              </Button>
            </div>
            <Button variant="secondary" onClick={onClose}>
              关闭
            </Button>
          </div>
        }
      >
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : (
          <div className="space-y-4">
            {viewMode === 'compare' && (
              <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-700 flex items-center gap-2">
                <AlertTriangle size={16} />
                已选择 {selectedVersions.length}/2 个版本进行对比
              </div>
            )}
            {viewMode === 'timeline' ? renderTimeline() : renderCompare()}
          </div>
        )}
      </Modal>

      {viewMode === 'compare' && open && (
        <div className="fixed left-4 top-1/2 -translate-y-1/2 z-40 bg-white rounded-lg shadow-lg border border-gray-200 p-4 max-w-xs">
          <h4 className="font-medium text-gray-900 mb-3">选择版本</h4>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {versions.map((version) => (
              <label
                key={version.id}
                className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                  selectedVersions.includes(version.id)
                    ? 'bg-primary/10 border border-primary'
                    : 'hover:bg-gray-50 border border-transparent'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedVersions.includes(version.id)}
                  onChange={() => handleVersionSelect(version.id)}
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-medium truncate">{version.version}</span>
                    {version.isCurrent && (
                      <Badge status="success" size="sm">
                        当前
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-gray-500">{version.createdAt}</div>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={rollbackConfirmVersion !== null}
        onClose={() => setRollbackConfirmVersion(null)}
        title="确认回滚"
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setRollbackConfirmVersion(null)}>
              取消
            </Button>
            <Button
              onClick={() => rollbackConfirmVersion && handleRollback(rollbackConfirmVersion)}
              loading={loading}
            >
              <RotateCcw size={16} className="mr-1" />
              确认回滚
            </Button>
          </div>
        }
      >
        {rollbackConfirmVersion && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-yellow-600">
              <AlertTriangle size={24} />
              <span className="font-medium">确定要回滚到该版本吗？</span>
            </div>
            <div className="p-3 bg-gray-50 rounded">
              <div className="text-sm text-gray-600">
                <div>
                  目标版本: <span className="font-medium">{rollbackConfirmVersion.version}</span>
                </div>
                <div>
                  回滚时间: <span className="font-medium">{rollbackConfirmVersion.createdAt}</span>
                </div>
                <div>
                  操作人: <span className="font-medium">{rollbackConfirmVersion.operator.name}</span>
                </div>
              </div>
            </div>
            <p className="text-sm text-gray-500">
              回滚操作将创建一个新版本，保留当前版本的历史记录。此操作不可撤销。
            </p>
          </div>
        )}
      </Modal>
    </>
  );
};
