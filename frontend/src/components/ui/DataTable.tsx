"use client";

import { type ReactNode } from "react";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { Skeleton } from "./Skeleton";
import { EmptyState } from "./EmptyState";

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  onRowClick?: (row: T) => void;
  rowKey?: (row: T) => string;
  emptyState?: ReactNode;
  isLoading?: boolean;
  density?: "default" | "compact";
  className?: string;
}

export function DataTable<T>({
  data,
  columns,
  onRowClick,
  emptyState,
  isLoading = false,
  density = "default",
  className,
}: DataTableProps<T>) {
  // TanStack Table intentionally returns method objects that React Compiler cannot memoize safely.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const rowPy = density === "compact" ? "py-2" : "py-3";

  return (
    <div className={cn("surface overflow-hidden rounded-lg", className)}>
      <div className="scrollbar-none w-full overflow-x-auto">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-black/[0.08] bg-black/[0.02]"
              >
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="whitespace-nowrap px-4 py-2.5 text-left text-[10.5px] font-medium uppercase tracking-wider text-fg-subtle"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-black/[0.05]">
                  {columns.map((_, j) => (
                    <td key={j} className={cn("px-4", rowPy)}>
                      <Skeleton className="h-4 w-full max-w-[120px]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  {emptyState ?? (
                    <EmptyState
                      title="No data"
                      description="Nothing to display here yet."
                    />
                  )}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row, rowIndex) => {
                const isLast = rowIndex === table.getRowModel().rows.length - 1;
                return (
                  <tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={cn(
                      "transition-colors duration-[180ms] ease-out",
                      !isLast && "border-b border-black/[0.05]",
                      onRowClick && "cursor-pointer hover:bg-black/[0.025]",
                    )}
                    role={onRowClick ? "button" : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onRowClick(row.original);
                            }
                          }
                        : undefined
                    }
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={cn("px-4 align-middle text-fg", rowPy)}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
