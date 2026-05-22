import React, { useState } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { ChartRenderer, ChartType } from '@/components/common/Charts';
import { aiApi } from '@/services/aiApi';
import { Sparkles, Loader2, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface QueryWidgetProps {
  metricName: string;
  metricCode?: string;
  businessDomain?: string;
  className?: string;
}

export const QueryWidget: React.FC<QueryWidgetProps> = ({
  metricName,
  metricCode,
  businessDomain,
  className = '',
}) => {
  const [loading, setLoading] = useState(false);
  const [chartType, setChartType] = useState<ChartType>('line');
  const [result, setResult] = useState<{
    columns: string[];
    rows: Record<string, any>[];
    sql: string;
    interpretation: string;
  } | null>(null);

  const defaultQuery = businessDomain
    ? `近7天${businessDomain}域${metricName}的趋势`
    : `近7天${metricName}的趋势`;

  const handleQuery = async (queryText?: string) => {
    const q = queryText || defaultQuery;
    setLoading(true);
    try {
      const response = await aiApi.nl2Sql({ question: q });
      if (response.result && response.result.length > 0) {
        setResult({
          columns: response.columns,
          rows: response.result,
          sql: response.sql,
          interpretation: response.interpretation || '',
        });
      } else {
        toast('暂无查询结果', { icon: 'ℹ️' });
      }
    } catch {
      toast.error('查询失败');
    } finally {
      setLoading(false);
    }
  };

  const getChartData = () => {
    if (!result || result.rows.length === 0) return null;

    const dateCol = result.columns.find(c =>
      c.toLowerCase().includes('日期') || c.toLowerCase().includes('date') || c.toLowerCase().includes('时间')
    ) || result.columns[0];

    const valueCols = result.columns.filter(c => c !== dateCol);

    const labels = result.rows.map((row: Record<string, unknown>) => String(row[dateCol] || ''));
    const datasets = valueCols.map((col, idx) => ({
      label: col,
      data: result.rows.map((row: Record<string, unknown>) => {
        const val = row[col];
        return typeof val === 'number' ? val : parseFloat(String(val)) || 0;
      }),
      backgroundColor: [
        'rgba(16, 185, 129, 0.8)',
        'rgba(59, 130, 246, 0.8)',
        'rgba(245, 158, 11, 0.8)',
      ][idx % 3],
      borderColor: 'rgba(16, 185, 129, 1)',
    }));

    return { labels, datasets };
  };

  return (
    <Card
      title={
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-purple-500" />
          <span>智能查询</span>
        </div>
      }
      className={className}
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => handleQuery()}
            disabled={loading}
          >
            {loading ? (
              <Loader2 size={14} className="mr-1 animate-spin" />
            ) : (
              <MessageCircle size={14} className="mr-1" />
            )}
            {loading ? '查询中...' : '查看趋势'}
          </Button>
          {metricCode && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleQuery(`${metricName}的环比变化情况`)}
              disabled={loading}
            >
              环比分析
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleQuery(`按维度分析${metricName}`)}
            disabled={loading}
          >
            维度分析
          </Button>
        </div>

        {result && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">
                共 {result.rows.length} 条记录
              </span>
              <div className="flex gap-1">
                {(['line', 'bar', 'table'] as ChartType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => setChartType(type)}
                    className={`text-xs px-2 py-1 rounded ${
                      chartType === type
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                    }`}
                  >
                    {type === 'line' ? '折线' : type === 'bar' ? '柱状' : '表格'}
                  </button>
                ))}
              </div>
            </div>

            {chartType === 'table' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50">
                      {result.columns.map((col) => (
                        <th key={col} className="px-2 py-1.5 text-left font-medium text-gray-600">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.slice(0, 10).map((row, ri) => (
                      <tr key={ri} className="border-t border-gray-100">
                        {result.columns.map((col) => (
                          <td key={col} className="px-2 py-1.5 text-gray-700">
                            {typeof row[col] === 'number' ? row[col].toLocaleString('zh-CN') : row[col]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              getChartData() && (
                <ChartRenderer type={chartType} data={getChartData()!} />
              )
            )}

            {result.interpretation && (
              <div className="p-2 bg-blue-50 rounded text-xs text-blue-800">
                {result.interpretation.substring(0, 200)}
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};
