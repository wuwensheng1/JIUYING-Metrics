import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';

export interface Column<T = any> {
  key: string;
  title: string;
  width?: number | string;
  minWidth?: number;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  fixed?: 'left' | 'right';
  render?(value: unknown, record: T, index: number): React.ReactNode;
}

export interface VirtualTableProps<T = any> {
  columns: Column<T>[];
  data: T[];
  rowKey: string | ((record: T) => string);
  height?: number;
  itemHeight?: number;
  loading?: boolean;
  emptyText?: string;
  onRowClick?: (record: T, index: number) => void;
  selectedRowKeys?: string[];
  onSelectionChange?: (keys: string[], records: T[]) => void;
  rowClassName?: string | ((record: T, index: number) => string);
}

export function VirtualTable<T extends Record<string, any>>({
  columns,
  data,
  rowKey,
  height = 400,
  itemHeight = 48,
  loading = false,
  emptyText = '暂无数据',
  onRowClick,
  selectedRowKeys = [],
  onSelectionChange,
  rowClassName,
}: VirtualTableProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  } | null>(null);

  const getRowKey = useCallback(
    (record: T, index: number): string => {
      if (typeof rowKey === 'function') {
        return rowKey(record);
      }
      return String(record[rowKey] ?? index);
    },
    [rowKey]
  );

  const sortedData = useMemo(() => {
    if (!sortConfig) return data;

    return [...data].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];

      if (aVal === bVal) return 0;

      const modifier = sortConfig.direction === 'asc' ? 1 : -1;

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return (aVal - bVal) * modifier;
      }

      return String(aVal).localeCompare(String(bVal)) * modifier;
    });
  }, [data, sortConfig]);

  const visibleRange = useMemo(() => {
    const startIndex = Math.floor(scrollTop / itemHeight);
    const endIndex = Math.min(
      startIndex + Math.ceil(height / itemHeight) + 2,
      sortedData.length
    );
    return { startIndex: Math.max(0, startIndex - 1), endIndex };
  }, [scrollTop, itemHeight, height, sortedData.length]);

  const visibleData = useMemo(() => {
    return sortedData.slice(visibleRange.startIndex, visibleRange.endIndex);
  }, [sortedData, visibleRange]);

  const totalHeight = sortedData.length * itemHeight;

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const handleSort = useCallback((column: Column<T>) => {
    if (!column.sortable) return;

    setSortConfig((prev) => {
      if (prev?.key === column.key) {
        if (prev.direction === 'asc') {
          return { key: column.key, direction: 'desc' };
        }
        return null;
      }
      return { key: column.key, direction: 'asc' };
    });
  }, []);

  const handleRowClick = useCallback(
    (record: T, index: number) => {
      if (onRowClick) {
        onRowClick(record, index);
      }
    },
    [onRowClick]
  );

  const handleSelectAll = useCallback(() => {
    if (!onSelectionChange) return;

    const allKeys = sortedData.map((record, index) => getRowKey(record, index));
    const allSelected = selectedRowKeys.length === allKeys.length;

    if (allSelected) {
      onSelectionChange([], []);
    } else {
      onSelectionChange(allKeys, sortedData);
    }
  }, [sortedData, selectedRowKeys, onSelectionChange, getRowKey]);

  const handleSelectRow = useCallback(
    (record: T, index: number) => {
      if (!onSelectionChange) return;

      const key = getRowKey(record, index);
      const newKeys = selectedRowKeys.includes(key)
        ? selectedRowKeys.filter((k) => k !== key)
        : [...selectedRowKeys, key];

      const newRecords = sortedData.filter((r, i) =>
        newKeys.includes(getRowKey(r, i))
      );

      onSelectionChange(newKeys, newRecords);
    },
    [selectedRowKeys, onSelectionChange, sortedData, getRowKey]
  );

  const getSortIcon = (column: Column<T>) => {
    if (!column.sortable) return null;

    if (sortConfig?.key === column.key) {
      return sortConfig.direction === 'asc' ? (
        <ChevronUp size={14} className="text-primary" />
      ) : (
        <ChevronDown size={14} className="text-primary" />
      );
    }

    return <ChevronsUpDown size={14} className="text-gray-300" />;
  };

  const allSelected =
    sortedData.length > 0 && selectedRowKeys.length === sortedData.length;
  const someSelected =
    selectedRowKeys.length > 0 && selectedRowKeys.length < sortedData.length;

  return (
    <div
      ref={containerRef}
      className="border border-gray-200 rounded-lg overflow-hidden bg-white"
      style={{ height }}
    >
      <div className="overflow-auto" style={{ height }} onScroll={handleScroll}>
        <table className="w-full border-collapse" style={{ minWidth: '100%' }}>
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              {onSelectionChange && (
                <th className="w-10 px-3 py-3 border-b border-gray-200">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected;
                    }}
                    onChange={handleSelectAll}
                    className="w-4 h-4 text-primary rounded border-gray-300"
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`px-4 py-3 text-sm font-medium text-gray-700 border-b border-gray-200 ${
                    column.sortable ? 'cursor-pointer select-none hover:bg-gray-100' : ''
                  }`}
                  style={{
                    width: column.width,
                    minWidth: column.minWidth || 80,
                    textAlign: column.align || 'left',
                  }}
                  onClick={() => handleSort(column)}
                >
                  <div className="flex items-center gap-1">
                    {column.title}
                    {getSortIcon(column)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleData.length === 0 && !loading ? (
              <tr>
                <td
                  colSpan={columns.length + (onSelectionChange ? 1 : 0)}
                  className="px-4 py-12 text-center text-gray-400"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              <>
                <tr style={{ height: visibleRange.startIndex * itemHeight }} />
                {visibleData.map((record, idx) => {
                  const actualIndex = visibleRange.startIndex + idx;
                  const rowKeyValue = getRowKey(record, actualIndex);
                  const isSelected = selectedRowKeys.includes(rowKeyValue);
                  const className =
                    typeof rowClassName === 'function'
                      ? rowClassName(record, actualIndex)
                      : rowClassName || '';

                  return (
                    <tr
                      key={rowKeyValue}
                      data-index={actualIndex}
                      className={`transition-colors ${
                        onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''
                      } ${isSelected ? 'bg-primary/5' : ''} ${className}`}
                      onClick={() => handleRowClick(record, actualIndex)}
                      style={{ height: itemHeight }}
                    >
                      {onSelectionChange && (
                        <td className="w-10 px-3 border-b border-gray-100">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleSelectRow(record, actualIndex)}
                            className="w-4 h-4 text-primary rounded border-gray-300"
                            onClick={(e) => e.stopPropagation()}
                          />
                        </td>
                      )}
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className="px-4 py-3 text-sm text-gray-900 border-b border-gray-100"
                          style={{
                            textAlign: column.align || 'left',
                          }}
                        >
                          {column.render
                            ? column.render(record[column.key], record, actualIndex)
                            : record[column.key]}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                <tr
                  style={{
                    height: Math.max(
                      0,
                      totalHeight - visibleRange.endIndex * itemHeight
                    ),
                  }}
                />
              </>
            )}
          </tbody>
        </table>
      </div>

      {loading && (
        <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      )}
    </div>
  );
}
