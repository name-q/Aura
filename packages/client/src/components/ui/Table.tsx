import React from 'react';

export interface TableColumn<T> {
  key: string;
  title: string;
  dataIndex?: string;
  render?: (value: unknown, record: T, index: number) => React.ReactNode;
  className?: string;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  rowKey?: string | ((record: T) => string);
  className?: string;
  emptyText?: string;
}

export function Table<T extends Record<string, unknown>>({
  columns,
  data,
  rowKey = 'id',
  className = '',
  emptyText = '暂无数据',
}: TableProps<T>) {
  const getRowKey = (record: T, index: number): string => {
    if (typeof rowKey === 'function') return rowKey(record);
    return String(record[rowKey] ?? index);
  };

  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full">
        <thead>
          <tr className="border-b border-surface-container">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`text-left font-label-sm text-label-sm text-on-surface-variant py-3 px-4 ${col.className || ''}`}
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center py-12 text-on-surface-variant">
                {emptyText}
              </td>
            </tr>
          ) : (
            data.map((record, index) => (
              <tr
                key={getRowKey(record, index)}
                className="border-b border-surface-container-low hover:bg-surface-container-low transition-colors"
              >
                {columns.map((col) => (
                  <td key={col.key} className={`py-3 px-4 font-body-md text-body-md text-on-surface ${col.className || ''}`}>
                    {col.render
                      ? col.render(col.dataIndex ? record[col.dataIndex] : record, record, index)
                      : col.dataIndex
                      ? String(record[col.dataIndex] ?? '')
                      : ''}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
