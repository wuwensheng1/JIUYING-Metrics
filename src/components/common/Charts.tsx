import React from 'react';
import { BarChart3, PieChart, LineChart, TrendingUp, Table2, LayoutDashboard } from 'lucide-react';

export type ChartType = 'bar' | 'line' | 'pie' | 'area' | 'table';

interface ChartConfig {
  type: ChartType;
  label: string;
  icon: React.ReactNode;
  description: string;
}

export const chartTypes: ChartConfig[] = [
  {
    type: 'bar',
    label: '柱状图',
    icon: <BarChart3 size={16} />,
    description: '适合比较不同类别的数值大小',
  },
  {
    type: 'line',
    label: '折线图',
    icon: <LineChart size={16} />,
    description: '适合展示数据随时间变化的趋势',
  },
  {
    type: 'pie',
    label: '饼图',
    icon: <PieChart size={16} />,
    description: '适合展示各部分占总体的比例',
  },
  {
    type: 'area',
    label: '面积图',
    icon: <TrendingUp size={16} />,
    description: '适合展示累积数据的变化趋势',
  },
  {
    type: 'table',
    label: '表格',
    icon: <Table2 size={16} />,
    description: '适合展示详细的数据列表',
  },
];

interface ChartRendererProps {
  type: ChartType;
  data: {
    labels: string[];
    datasets: {
      label: string;
      data: number[];
      backgroundColor?: string | string[];
      borderColor?: string;
    }[];
  };
  title?: string;
}

const colors = [
  'rgba(16, 185, 129, 0.8)',
  'rgba(59, 130, 246, 0.8)',
  'rgba(245, 158, 11, 0.8)',
  'rgba(239, 68, 68, 0.8)',
  'rgba(139, 92, 246, 0.8)',
  'rgba(236, 72, 153, 0.8)',
];

export const ChartRenderer: React.FC<ChartRendererProps> = ({ type, data, title }) => {
  switch (type) {
    case 'bar':
      return <BarChart data={data} title={title} />;
    case 'line':
      return <LineChartComponent data={data} title={title} />;
    case 'pie':
      return <PieChartComponent data={data} title={title} />;
    case 'area':
      return <AreaChart data={data} title={title} />;
    case 'table':
      return <TableChart data={data} title={title} />;
    default:
      return <TableChart data={data} title={title} />;
  }
};

const BarChart: React.FC<{ data: ChartRendererProps['data']; title?: string }> = ({ data, title }) => {
  const maxValue = Math.max(...data.datasets.flatMap(d => d.data));
  
  return (
    <div className="w-full">
      {title && <h4 className="text-sm font-medium text-gray-700 mb-4">{title}</h4>}
      <div className="flex items-end justify-around h-64 gap-4">
        {data.labels.map((label, idx) => (
          <div key={idx} className="flex flex-col items-center flex-1">
            <div className="w-full flex flex-col items-center gap-1">
              {data.datasets.map((dataset, dIdx) => (
                <div
                  key={dIdx}
                  className="w-12 rounded-t transition-all duration-300 hover:opacity-80"
                  style={{
                    height: `${(dataset.data[idx] / maxValue) * 200}px`,
                    backgroundColor: dataset.backgroundColor?.[idx] || colors[dIdx % colors.length],
                  }}
                  title={`${dataset.label}: ${dataset.data[idx]}`}
                />
              ))}
            </div>
            <span className="text-xs text-gray-600 mt-2 text-center">{label}</span>
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-4 mt-4">
        {data.datasets.map((dataset, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded"
              style={{ backgroundColor: dataset.backgroundColor?.[0] || colors[idx % colors.length] }}
            />
            <span className="text-xs text-gray-600">{dataset.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const LineChartComponent: React.FC<{ data: ChartRendererProps['data']; title?: string }> = ({ data, title }) => {
  const maxValue = Math.max(...data.datasets.flatMap(d => d.data));
  const minValue = Math.min(...data.datasets.flatMap(d => d.data));
  const range = maxValue - minValue || 1;
  
  return (
    <div className="w-full">
      {title && <h4 className="text-sm font-medium text-gray-700 mb-4">{title}</h4>}
      <div className="relative h-64">
        <svg className="w-full h-full" viewBox="0 0 400 200" preserveAspectRatio="none">
          {data.datasets.map((dataset, dIdx) => {
            const points = dataset.data.map((value, idx) => {
              const x = (idx / (data.labels.length - 1 || 1)) * 380 + 10;
              const y = 190 - ((value - minValue) / range) * 180;
              return `${x},${y}`;
            }).join(' ');
            
            return (
              <g key={dIdx}>
                <polyline
                  points={points}
                  fill="none"
                  stroke={dataset.borderColor || colors[dIdx % colors.length]}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {dataset.data.map((value, idx) => {
                  const x = (idx / (data.labels.length - 1 || 1)) * 380 + 10;
                  const y = 190 - ((value - minValue) / range) * 180;
                  return (
                    <circle
                      key={idx}
                      cx={x}
                      cy={y}
                      r="4"
                      fill={dataset.borderColor || colors[dIdx % colors.length]}
                      className="hover:r-6 transition-all"
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>
        <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2">
          {data.labels.map((label, idx) => (
            <span key={idx} className="text-xs text-gray-600">{label}</span>
          ))}
        </div>
      </div>
      <div className="flex justify-center gap-4 mt-4">
        {data.datasets.map((dataset, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <div
              className="w-3 h-0.5 rounded"
              style={{ backgroundColor: dataset.borderColor || colors[idx % colors.length] }}
            />
            <span className="text-xs text-gray-600">{dataset.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const PieChartComponent: React.FC<{ data: ChartRendererProps['data']; title?: string }> = ({ data, title }) => {
  const total = data.datasets[0]?.data.reduce((sum, val) => sum + val, 0) || 0;
  let currentAngle = 0;
  
  const slices = data.labels.map((label, idx) => {
    const value = data.datasets[0]?.data[idx] || 0;
    const percentage = (value / total) * 100;
    const angle = (value / total) * 360;
    const startAngle = currentAngle;
    currentAngle += angle;
    
    const x1 = 100 + 80 * Math.cos((startAngle - 90) * Math.PI / 180);
    const y1 = 100 + 80 * Math.sin((startAngle - 90) * Math.PI / 180);
    const x2 = 100 + 80 * Math.cos((startAngle + angle - 90) * Math.PI / 180);
    const y2 = 100 + 80 * Math.sin((startAngle + angle - 90) * Math.PI / 180);
    
    const largeArc = angle > 180 ? 1 : 0;
    
    return {
      label,
      value,
      percentage,
      path: `M 100,100 L ${x1},${y1} A 80,80 0 ${largeArc},1 ${x2},${y2} Z`,
      color: colors[idx % colors.length],
    };
  });
  
  return (
    <div className="w-full">
      {title && <h4 className="text-sm font-medium text-gray-700 mb-4">{title}</h4>}
      <div className="flex items-center justify-center gap-8">
        <svg width="200" height="200" viewBox="0 0 200 200">
          {slices.map((slice, idx) => (
            <path
              key={idx}
              d={slice.path}
              fill={slice.color}
              className="hover:opacity-80 transition-all cursor-pointer"
            >
              <title>{slice.label}: {slice.value} ({slice.percentage.toFixed(1)}%)</title>
            </path>
          ))}
          <circle cx="100" cy="100" r="40" fill="white" />
        </svg>
        <div className="space-y-2">
          {slices.map((slice, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: slice.color }} />
              <span className="text-xs text-gray-600">{slice.label}</span>
              <span className="text-xs text-gray-400">({slice.percentage.toFixed(1)}%)</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AreaChart: React.FC<{ data: ChartRendererProps['data']; title?: string }> = ({ data, title }) => {
  const maxValue = Math.max(...data.datasets.flatMap(d => d.data));
  const minValue = 0;
  const range = maxValue - minValue || 1;
  
  return (
    <div className="w-full">
      {title && <h4 className="text-sm font-medium text-gray-700 mb-4">{title}</h4>}
      <div className="relative h-64">
        <svg className="w-full h-full" viewBox="0 0 400 200" preserveAspectRatio="none">
          <defs>
            <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(16, 185, 129, 0.4)" />
              <stop offset="100%" stopColor="rgba(16, 185, 129, 0.05)" />
            </linearGradient>
          </defs>
          {data.datasets.map((dataset, dIdx) => {
            const points = dataset.data.map((value, idx) => {
              const x = (idx / (data.labels.length - 1 || 1)) * 380 + 10;
              const y = 190 - ((value - minValue) / range) * 180;
              return `${x},${y}`;
            });
            
            const areaPath = `
              M 10,190 
              L ${points.join(' L ')}
              L ${(data.labels.length - 1) / (data.labels.length - 1 || 1) * 380 + 10},190
              Z
            `;
            
            return (
              <g key={dIdx}>
                <path
                  d={areaPath}
                  fill="url(#areaGradient)"
                  stroke={dataset.borderColor || colors[dIdx % colors.length]}
                  strokeWidth="2"
                />
                <polyline
                  points={points.join(' ')}
                  fill="none"
                  stroke={dataset.borderColor || colors[dIdx % colors.length]}
                  strokeWidth="2"
                />
                {dataset.data.map((value, idx) => {
                  const x = (idx / (data.labels.length - 1 || 1)) * 380 + 10;
                  const y = 190 - ((value - minValue) / range) * 180;
                  return (
                    <circle
                      key={idx}
                      cx={x}
                      cy={y}
                      r="4"
                      fill={dataset.borderColor || colors[dIdx % colors.length]}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>
        <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2">
          {data.labels.map((label, idx) => (
            <span key={idx} className="text-xs text-gray-600">{label}</span>
          ))}
        </div>
      </div>
    </div>
  );
};

const TableChart: React.FC<{ data: ChartRendererProps['data']; title?: string }> = ({ data, title }) => {
  return (
    <div className="w-full overflow-x-auto">
      {title && <h4 className="text-sm font-medium text-gray-700 mb-4">{title}</h4>}
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-2 px-3 text-gray-600 font-medium">指标</th>
            {data.datasets.map((dataset, idx) => (
              <th key={idx} className="text-right py-2 px-3 text-gray-600 font-medium">
                {dataset.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.labels.map((label, rowIdx) => (
            <tr key={rowIdx} className="border-b border-gray-100 hover:bg-gray-50">
              <td className="py-2 px-3 text-gray-700">{label}</td>
              {data.datasets.map((dataset, colIdx) => (
                <td key={colIdx} className="text-right py-2 px-3 text-gray-900 font-medium">
                  {dataset.data[rowIdx]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

interface ChartTypeSelectorProps {
  selectedType: ChartType;
  onChange: (type: ChartType) => void;
}

export const ChartTypeSelector: React.FC<ChartTypeSelectorProps> = ({ selectedType, onChange }) => {
  return (
    <div className="flex items-center gap-2">
      {chartTypes.map((chart) => (
        <button
          key={chart.type}
          onClick={() => onChange(chart.type)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${
            selectedType === chart.type
              ? 'bg-primary-light border-primary text-primary'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
          title={chart.description}
        >
          {chart.icon}
          <span className="text-sm font-medium">{chart.label}</span>
        </button>
      ))}
    </div>
  );
};
