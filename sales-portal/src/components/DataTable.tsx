import type { ReactNode } from 'react';
import { EmptyState, LoadingState } from './StateBlocks';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  isLoading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no matching items to display.',
  emptyAction,
}: DataTableProps<T>) {
  if (isLoading) {
    return <LoadingState />;
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead className="bg-ice-blue border-b border-border-gray">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`px-md py-sm font-label text-label-sm font-semibold text-navy whitespace-nowrap ${
                  col.align === 'right' ? 'text-right' : 'text-left'
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-gray">
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className="hover:bg-ice-blue transition-colors duration-state-change"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-md py-md ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
