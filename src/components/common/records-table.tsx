"use client";
import { useMemo } from "react";
import { pretty } from "@/lib/api/services/workspace";
export function RecordsTable({ rows, loading, empty = "Nothing here yet." }: { rows: Record<string, unknown>[]; loading?: boolean; empty?: string }) {
  const columns = useMemo(() => { const keys = rows.flatMap((r) => Object.keys(r)).filter((key) => !["id", "created_at", "updated_at", "deleted_at", "pivot"].includes(key)); return [...new Set(keys)].slice(0, 5); }, [rows]);
  if (loading) return <div className="table-loading">{[0, 1, 2, 3, 4].map((i) => <span key={i}/>)}</div>;
  if (!rows.length) return <div className="empty-panel"><span className="empty-symbol">◌</span><h3>No results yet</h3><p>{empty}</p></div>;
  return <div className="table-scroll"><table className="data-table"><thead><tr>{columns.map((c) => <th key={c}>{c.replaceAll("_", " ")}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={String(row.id ?? i)}>{columns.map((c) => <td key={c}>{pretty(row[c])}</td>)}</tr>)}</tbody></table></div>;
}
