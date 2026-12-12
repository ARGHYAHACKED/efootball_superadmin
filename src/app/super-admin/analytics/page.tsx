"use client";

import { useState } from "react";
import { date, humanize, inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { DataTable, PageHeader, SegmentedControl, StatCard, type Column } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { BreakdownBars, ChartCard, MultiLineChart } from "@/components/charts/charts";

interface Financial {
  daily: { date: string; gross: number; commission: number; refunded: number }[];
  topTournaments: { _id: string; name: string; gross: number; commission: number }[];
  byMethod: { label: string; value: number }[];
}

export default function FinancialAnalyticsPage() {
  const [days, setDays] = useState("30");
  const f = useApi<Financial>(`/analytics/financial?days=${days}`);
  if (f.error && !f.data) return <ErrorState error={f.error} onRetry={f.reload} />;
  const totals = (f.data?.daily ?? []).reduce((a, r) => ({ gross: a.gross + r.gross, commission: a.commission + r.commission, refunded: a.refunded + r.refunded }), { gross: 0, commission: 0, refunded: 0 });

  const cols: Column<Financial["topTournaments"][number]>[] = [
    { key: "n", header: "Tournament", cell: (t) => <span className="text-text">{t.name}</span> },
    { key: "g", header: "Gross", sortValue: (t) => t.gross, cell: (t) => <span className="tabular">{inr(t.gross)}</span> },
    { key: "c", header: "Commission", sortValue: (t) => t.commission, cell: (t) => <span className="font-semibold tabular text-text">{inr(t.commission)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Financial analytics" subtitle="Verified payments only. Amounts in INR." actions={<SegmentedControl options={[{ value: "7", label: "7d" }, { value: "30", label: "30d" }, { value: "90", label: "90d" }, { value: "365", label: "1y" }]} value={days} onChange={setDays} />} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Gross collected" value={inr(totals.gross)} loading={!f.data} />
        <StatCard label="Platform commission" value={inr(totals.commission)} loading={!f.data} tone="accent" />
        <StatCard label="Refunded" value={inr(totals.refunded)} loading={!f.data} />
      </div>
      <ChartCard title="Daily money flow" table={f.data ? { columns: ["Date", "Gross", "Commission", "Refunded"], rows: f.data.daily.map((r) => [date(r.date), inr(r.gross), inr(r.commission), inr(r.refunded)]) } : undefined}>
        {!f.data ? <Skeleton className="h-[260px]" /> : <MultiLineChart data={f.data.daily} x="date" series={[{ key: "gross", label: "Gross" }, { key: "commission", label: "Commission" }, { key: "refunded", label: "Refunded" }]} format={(v) => inr(v, { compact: true })} height={260} />}
      </ChartCard>
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Top tournaments by collections" />
          <DataTable data={f.data?.topTournaments} loading={f.loading} columns={cols} rowKey={(t) => t._id} empty={{ title: "No paid tournaments in this period" }} />
        </Card>
        <ChartCard title="By payment method" table={f.data ? { columns: ["Method", "Amount"], rows: f.data.byMethod.map((m) => [humanize(m.label), inr(m.value)]) } : undefined}>
          {!f.data ? <Skeleton className="h-40" /> : f.data.byMethod.length === 0 ? <p className="py-10 text-center text-sm text-text-3">No payments yet.</p> : (
            <BreakdownBars data={f.data.byMethod} label="Amount" format={(v) => inr(v, { compact: true })} labelFormat={humanize} />
          )}
        </ChartCard>
      </div>
    </div>
  );
}
