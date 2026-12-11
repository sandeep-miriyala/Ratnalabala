"use client";

/* ఒకే పట్టిక అన్నిచోట్లా — TanStack Table v8: వెతుకు, column నొక్కితే క్రమం, పేజీలు, CSV. */

import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";

export type { ColumnDef };

function toCsv<T>(rows: T[], columns: ColumnDef<T, unknown>[]): string {
  const keys = columns.map((c) => ("accessorKey" in c ? String(c.accessorKey) : "")).filter(Boolean);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc((r as Record<string, unknown>)[k])).join(","))].join("\n");
}

export default function DataTable<T>({
  data,
  columns,
  title,
  pageSize = 10,
  empty = "No rows yet.",
  csvName,
}: {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  title: string;
  pageSize?: number;
  empty?: string;
  csvName?: string;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [filter, setFilter] = useState("");
  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: filter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });
  const csvHref = useMemo(
    () => (csvName ? `data:text/csv;charset=utf-8,${encodeURIComponent("﻿" + toCsv(data, columns))}` : ""),
    [csvName, data, columns],
  );
  const rows = table.getRowModel().rows;
  const total = table.getFilteredRowModel().rows.length;

  return (
    <div className="ad-table">
      <div className="ad-table__bar">
        <h3>{title}</h3>
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search…"
          aria-label={`Search ${title}`}
        />
        {csvName && (
          <a className="ad-btn is-quiet" href={csvHref} download={`${csvName}.csv`}>
            CSV
          </a>
        )}
      </div>
      <div className="ad-table__scroll">
        <table>
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => {
                  const sort = h.column.getIsSorted();
                  return (
                    <th key={h.id} aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : "none"}>
                      {h.column.getCanSort() ? (
                        <button type="button" onClick={h.column.getToggleSortingHandler()}>
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          <span aria-hidden="true">{sort === "asc" ? " ▲" : sort === "desc" ? " ▼" : ""}</span>
                        </button>
                      ) : (
                        flexRender(h.column.columnDef.header, h.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="ad-table__empty">
                  {filter ? "Nothing matches the search." : empty}
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  {r.getVisibleCells().map((c) => (
                    <td key={c.id}>{flexRender(c.column.columnDef.cell, c.getContext())}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {total > pageSize && (
        <div className="ad-table__pager">
          <button type="button" className="ad-btn is-quiet" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            Previous
          </button>
          <span>
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()} · {total} rows
          </span>
          <button type="button" className="ad-btn is-quiet" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}
