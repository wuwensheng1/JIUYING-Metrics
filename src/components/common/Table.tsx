import React from 'react';
import { TableColumn } from '@/types';

interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  loading?: boolean;
  onRowClick?: (row: T) => void;
  emptyText?: string;
  className?: string;
}

export function Table<T>({
  columns,
  data,
  loading = false,
  onRowClick,
  emptyText = '暂无数据',
  className = '',
}: TableProps<T>) {
  if (loading) {
    return (
      <div className="w-full">
        <div className="animate-pulse">
          <div className="h-12 bg-gray-200 rounded-t-lg"></div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-100 border-b border-gray-200"></div>
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="w-full py-12 text-center text-gray-500 bg-gray-50 border border-gray-200 rounded-lg">
        {emptyText}
      </div>
    );
  }

  return (
    <div className={`w-full overflow-x-auto border border-gray-200 rounded-lg ${className}`}>
      <table className="w-full">
        <thead className="bg-gray-100">
          <tr>
            {columns.map((col, index) => (
              <th
                key={typeof col.key === 'string' ? col.key : index}
                className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
                style={col.width ? { width: col.width } : undefined}
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {data.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className={`border-b border-gray-200 hover:bg-gray-50 transition-colors duration-150 ${
                onRowClick ? 'cursor-pointer' : ''
              }`}
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((col, colIndex) => (
                <td
                  key={typeof col.key === 'string' ? col.key : colIndex}
                  className="px-4 py-3 text-sm text-gray-700"
                >
                  {col.render
                    ? col.render((row as Record<string, unknown>)[col.key as string], row)
                    : String((row as Record<string, unknown>)[col.key as string] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
