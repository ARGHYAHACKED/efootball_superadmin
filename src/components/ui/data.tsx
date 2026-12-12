"use client";

import clsx from "clsx";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import type { Paginated } from "@kickoff/shared";
import { Button, Input, Skeleton } from "./primitives";
import { EmptyState, ErrorState } from "./feedback";
import { CountUp } from "./count-up";

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="label-caps mb-1.5">{eyebrow}</div>}
        <h1 className="font-display text-[28px] leading-tight font-bold text-text sm:text-[32px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-text-3">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon, tone = "default", loading }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: "default" | "accent" | "warning" | "danger"; loading?: boolean }) {
  const toneText = tone === "accent" ? "text-accent" : tone === "warning" ? "text-warning" : tone === "danger" ? "text-danger" : "text-text-3";
  const toneBar = tone === "accent" ? "bg-accent" : tone === "warning" ? "bg-warning" : tone === "danger" ? "bg-danger" : "bg-line-strong";
  return (
    <div className={clsx("group card card-hover relative overflow-hidden p-4", tone === "accent" && !loading && "stat-accent")}>
      <div className="flex items-center justify-between">
        <span className="label-caps">{label}</span>
        {icon && <span className={clsx("transition-transform duration-300 group-hover:scale-110", toneText)}>{icon}</span>}
      </div>
      {loading ? <Skeleton className="mt-3 h-8 w-20" /> : (
        <div className="anim-pop mt-2 font-display text-[28px] font-bold leading-none text-text tabular">
          {typeof value === "string" || typeof value === "number" ? <CountUp value={value} /> : value}
        </div>
      )}
      {hint && <div className="mt-2 text-xs text-text-3">{hint}</div>}
      {!loading && <span aria-hidden className={clsx("stat-bar absolute inset-x-0 bottom-0 h-[2px] opacity-70", toneBar)} />}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { value: T; label: ReactNode; count?: number }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="tablist" className={clsx("flex gap-1 overflow-x-auto border-b border-line", className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={clsx(
            "tab-fx relative -mb-px whitespace-nowrap px-3 py-2.5 text-sm transition-colors",
            value === t.value ? "tab-active text-text font-medium" : "text-text-3 hover:text-text-2",
          )}
        >
          {t.label}
          {t.count != null && <span className="ml-1.5 rounded bg-surface-3 px-1.5 py-0.5 text-[11px] text-text-2 tabular">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SegmentedControl<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-line-strong bg-surface-2 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={clsx("rounded-md px-3 py-1.5 text-[13px] transition-colors", value === o.value ? "bg-surface-3 text-text font-medium" : "text-text-3 hover:text-text-2")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search…", className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={clsx("w-full sm:w-64", className)}>
      <Input leading={<Search className="size-4" />} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

export function Pagination({ page, pages, total, onPage }: { page: number; pages: number; total?: number; onPage: (p: number) => void }) {
  if (pages <= 1) return total != null ? <p className="pt-3 text-xs text-text-3">{total} result{total === 1 ? "" : "s"}</p> : null;
  return (
    <div className="flex items-center justify-between gap-3 pt-4">
      <p className="text-xs text-text-3 tabular">
        Page {page} of {pages}
        {total != null && ` · ${total} results`}
      </p>
      <div className="flex gap-1.5">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page" icon={<ChevronLeft className="size-4" />} />
        <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page" icon={<ChevronRight className="size-4" />} />
      </div>
    </div>
  );
}

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Value used for client-side sorting of the current page. */
  sortValue?: (row: T) => string | number;
  className?: string;
  hideOnMobile?: boolean;
}

/** Sortable data table that collapses to cards on small screens. */
export function DataTable<T>({
  data, columns, loading, error, onRetry, rowKey, empty, onRowClick, onPage, dense,
}: {
  data: Paginated<T> | T[] | undefined; columns: Column<T>[]; loading?: boolean; error?: unknown; onRetry?: () => void;
  rowKey: (row: T) => string; empty?: { title: string; description?: string; action?: ReactNode }; onRowClick?: (row: T) => void;
  onPage?: (p: number) => void; dense?: boolean;
}) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const items = useMemo(() => {
    const list = Array.isArray(data) ? data : (data?.items ?? []);
    if (!sort) return list;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return list;
    return [...list].sort((a, b) => {
      const va = col.sortValue!(a);
      const vb = col.sortValue!(b);
      return (va > vb ? 1 : va < vb ? -1 : 0) * sort.dir;
    });
  }, [data, sort, columns]);

  if (error && !data) return <ErrorState error={error} onRetry={onRetry} compact />;
  if (loading && !data) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}
      </div>
    );
  }
  if (!items.length) return <EmptyState title={empty?.title ?? "Nothing here yet"} description={empty?.description} action={empty?.action} compact />;

  const paged = !Array.isArray(data) && data ? data : null;
  return (
    <div className={clsx(loading && "opacity-60 transition-opacity")}>
      <div className="hidden overflow-x-auto rounded-lg border border-line md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-2/60">
              {columns.map((c) => (
                <th key={c.key} className={clsx("px-4 py-2.5 text-left label-caps font-semibold", c.className)}>
                  {c.sortValue ? (
                    <button
                      className="inline-flex items-center gap-1 hover:text-text"
                      onClick={() => setSort((s) => (s?.key === c.key ? (s.dir === 1 ? { key: c.key, dir: -1 } : null) : { key: c.key, dir: 1 }))}
                    >
                      {c.header}
                      {sort?.key === c.key && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((row, i) => (
              <tr
                key={rowKey(row)}
                style={{ animationDelay: `${Math.min(i * 35, 420)}ms` }}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={clsx("row-in border-b border-line transition-colors last:border-0 hover:bg-surface-2/40", onRowClick && "cursor-pointer hover:bg-surface-2/60")}
              >
                {columns.map((c) => (
                  <td key={c.key} className={clsx("px-4 text-text-2", dense ? "py-2" : "py-3", c.className)}>{c.cell(row)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-2 md:hidden">
        {items.map((row, i) => (
          <div key={rowKey(row)} style={{ animationDelay: `${Math.min(i * 45, 450)}ms` }} onClick={onRowClick ? () => onRowClick(row) : undefined} className={clsx("row-in card p-3.5 space-y-2", onRowClick && "cursor-pointer")}>
            {columns.filter((c) => !c.hideOnMobile).map((c) => (
              <div key={c.key} className="flex items-start justify-between gap-3 text-sm">
                <span className="label-caps pt-0.5">{c.header}</span>
                <span className="text-right text-text-2">{c.cell(row)}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      {paged && onPage && <Pagination page={paged.page} pages={paged.pages} total={paged.total} onPage={onPage} />}
    </div>
  );
}
