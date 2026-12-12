"use client";

import { Table2, LineChart as LineIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

/** Charts draw in on mount unless the user prefers reduced motion. */
const MOTION = typeof window === "undefined" || !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Chart tokens (dark surface #0f1211, validated with the dataviz palette validator):
 * single-series marks use the brand accent; multi-series use categorical slots in fixed order.
 */
export const SERIES = ["#338ced", "#e76624", "#00a888"] as const;
const ACCENT = "#2bf07f";
const GRID = "#1f2523";
const AXIS = "#7d8a85";

const axisProps = { stroke: AXIS, fontSize: 11, tickLine: false, axisLine: false } as const;

function TooltipBox({ title, rows }: { title?: ReactNode; rows: { label: string; value: ReactNode; color?: string }[] }) {
  return (
    <div className="rounded-lg border border-line-strong bg-surface-2 px-3 py-2 text-xs shadow-xl">
      {title && <div className="mb-1 text-text-3">{title}</div>}
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2">
          {r.color && <span className="size-2 rounded-full" style={{ background: r.color }} />}
          <span className="text-text-2">{r.label}</span>
          <span className="ml-auto pl-3 font-semibold text-text tabular">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Card wrapper with a chart/table toggle (table view = accessible alternative). */
export function ChartCard({
  title, subtitle, children, table, action,
}: { title: string; subtitle?: ReactNode; children: ReactNode; table?: { columns: string[]; rows: ReactNode[][] }; action?: ReactNode }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-text-3">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {action}
          {table && (
            <button
              onClick={() => setAsTable((v) => !v)}
              className="rounded-md p-1.5 text-text-3 hover:bg-surface-2 hover:text-text"
              aria-label={asTable ? "Show chart" : "Show data table"}
              title={asTable ? "Show chart" : "Show data table"}
            >
              {asTable ? <LineIcon className="size-4" /> : <Table2 className="size-4" />}
            </button>
          )}
        </div>
      </div>
      {asTable && table ? (
        <div className="max-h-[260px] overflow-auto rounded-md border border-line">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-surface-2">
              <tr>{table.columns.map((c) => <th key={c} className="px-3 py-2 text-left label-caps">{c}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-t border-line">
                  {r.map((c, j) => <td key={j} className="px-3 py-1.5 text-text-2 tabular">{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

const shortDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** Single-series trend over time (area). */
export function TrendChart({
  data, x, y, label, format = (v: number) => v.toLocaleString("en-IN"), height = 220,
}: { data: Record<string, any>[]; x: string; y: string; label: string; format?: (v: number) => string; height?: number }) {
  const id = `grad-${y}`;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={ACCENT} stopOpacity={0.22} />
              <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={x} tickFormatter={shortDate} minTickGap={28} {...axisProps} />
          <YAxis allowDecimals={false} tickFormatter={(v) => format(v)} width={56} {...axisProps} />
          <Tooltip
            cursor={{ stroke: AXIS, strokeDasharray: "3 3" }}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <TooltipBox title={shortDate(String(payload[0].payload[x]))} rows={[{ label, value: format(Number(payload[0].value)), color: ACCENT }]} />
              ) : null
            }
          />
          <Area type="monotone" dataKey={y} stroke={ACCENT} strokeWidth={2} fill={`url(#${id})`} activeDot={{ r: 4, stroke: "#0f1211", strokeWidth: 2 }} isAnimationActive={MOTION} animationDuration={1100} animationEasing="ease-out" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Multi-series lines with a legend (max 3 series, fixed slot order). */
export function MultiLineChart({
  data, x, series, format = (v: number) => v.toLocaleString("en-IN"), height = 240,
}: { data: Record<string, any>[]; x: string; series: { key: string; label: string }[]; format?: (v: number) => string; height?: number }) {
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-4">
        {series.map((s, i) => (
          <span key={s.key} className="flex items-center gap-1.5 text-xs text-text-2">
            <span className="h-0.5 w-4 rounded" style={{ background: SERIES[i] }} />
            {s.label}
          </span>
        ))}
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -6 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey={x} tickFormatter={shortDate} minTickGap={28} {...axisProps} />
            <YAxis tickFormatter={(v) => format(v)} width={64} {...axisProps} />
            <Tooltip
              cursor={{ stroke: AXIS, strokeDasharray: "3 3" }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipBox
                    title={shortDate(String(payload[0].payload[x]))}
                    rows={series.map((s, i) => ({ label: s.label, value: format(Number(payload[0].payload[s.key] ?? 0)), color: SERIES[i] }))}
                  />
                ) : null
              }
            />
            {series.map((s, i) => (
              <Line key={s.key} type="monotone" dataKey={s.key} stroke={SERIES[i]} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: "#0f1211", strokeWidth: 2 }} isAnimationActive={MOTION} animationDuration={1100} animationBegin={i * 150} animationEasing="ease-out" />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Single-series horizontal bars for category breakdowns. */
export function BreakdownBars({
  data, label = "Count", format = (v: number) => v.toLocaleString("en-IN"), labelFormat = (s: string) => s,
}: { data: { label: string; value: number }[]; label?: string; format?: (v: number) => string; labelFormat?: (s: string) => string }) {
  const rows = data.map((d) => ({ ...d, name: labelFormat(d.label) }));
  const height = Math.max(120, rows.length * 30 + 10);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 36, bottom: 0, left: 0 }} barCategoryGap={6}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={110} {...axisProps} tick={{ fill: "#b5c0bb", fontSize: 12 }} />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.03)" }}
            content={({ active, payload }) =>
              active && payload?.length ? <TooltipBox title={String(payload[0].payload.name)} rows={[{ label, value: format(Number(payload[0].value)), color: ACCENT }]} /> : null
            }
          />
          <Bar dataKey="value" fill={ACCENT} radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={MOTION} animationDuration={900} animationEasing="ease-out" label={{ position: "right", fill: "#b5c0bb", fontSize: 11, formatter: (v: any) => format(Number(v)) }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Small column chart (e.g., registrations per day). */
export function ColumnChart({ data, x, y, label, height = 200 }: { data: Record<string, any>[]; x: string; y: string; label: string; height?: number }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -18 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={x} tickFormatter={shortDate} minTickGap={20} {...axisProps} />
          <YAxis allowDecimals={false} {...axisProps} />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.03)" }}
            content={({ active, payload }) =>
              active && payload?.length ? <TooltipBox title={shortDate(String(payload[0].payload[x]))} rows={[{ label, value: String(payload[0].value), color: ACCENT }]} /> : null
            }
          />
          <Bar dataKey={y} fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={MOTION} animationDuration={900} animationEasing="ease-out" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
