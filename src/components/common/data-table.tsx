import type { ReactNode } from "react";

export interface DataTableColumn<T> {
  readonly key: string;
  readonly header: string;
  readonly cell: (row: T) => ReactNode;
  readonly className?: string;
}

export interface DataTableProps<T> {
  readonly columns: readonly DataTableColumn<T>[];
  readonly rows: readonly T[];
  readonly rowKey: (row: T, index: number) => string;
  readonly loading?: boolean;
  readonly empty?: string;
  readonly caption?: string;
}

/** Typed table over the existing Figma `.data-table` styles. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  empty = "Nothing here yet.",
  caption,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-loading" role="status" aria-busy="true">
        {[0, 1, 2, 3, 4].map((index) => <span key={index} />)}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="empty-panel">
        <span className="empty-symbol" aria-hidden="true">◌</span>
        <h3>No results yet</h3>
        <p>{empty}</p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        {caption === undefined ? null : <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.className}>{column.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)}>
              {columns.map((column) => (
                <td key={column.key} className={column.className}>{column.cell(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
