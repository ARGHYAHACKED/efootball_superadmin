"use client";

import { Percent } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { errorMessage, patch } from "@/lib/api";
import { inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { DataTable, PageHeader, StatCard, type Column } from "@/components/ui/data";
import { ConfirmDialog, ErrorState } from "@/components/ui/feedback";
import { Button, Card, CardHeader, Field, Input, Skeleton } from "@/components/ui/primitives";

interface Financial { daily: { commission: number; gross: number }[]; topTournaments: { _id: string; name: string; gross: number; commission: number }[] }

export default function CommissionsPage() {
  const s = useApi<{ settings: { commissionPercent: number } }>("/settings");
  const f = useApi<Financial>("/analytics/financial?days=365");
  const [pct, setPct] = useState<number>(NaN);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (s.data) setPct(s.data.settings.commissionPercent); }, [s.data]);
  if (s.error && !s.data) return <ErrorState error={s.error} onRetry={s.reload} />;

  const current = s.data?.settings.commissionPercent;
  const valid = Number.isFinite(pct) && pct >= 0 && pct <= 50 && Math.round(pct * 100) === pct * 100;
  const year = (f.data?.daily ?? []).reduce((a, r) => ({ c: a.c + r.commission, g: a.g + r.gross }), { c: 0, g: 0 });
  const example = 10000; // ₹100 entry, in paise
  const cols: Column<Financial["topTournaments"][number]>[] = [
    { key: "n", header: "Tournament", cell: (t) => <span className="text-text">{t.name}</span> },
    { key: "g", header: "Entry fees", sortValue: (t) => t.gross, cell: (t) => <span className="tabular">{inr(t.gross)}</span> },
    { key: "c", header: "Commission", sortValue: (t) => t.commission, cell: (t) => <span className="font-semibold tabular text-text">{inr(t.commission)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Commissions" subtitle="Platform share of each paid entry fee. The rate is locked into each payment when its order is created." />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Current rate" value={current === undefined ? "—" : `${current}%`} loading={!s.data} tone="accent" />
        <StatCard label="Commission (12 months)" value={inr(year.c)} loading={!f.data} />
        <StatCard label="Effective rate (12 months)" value={year.g ? `${((year.c / year.g) * 100).toFixed(1)}%` : "—"} loading={!f.data} hint="Commission ÷ gross entry fees" />
      </div>
      <Card>
        <CardHeader title="Commission rate" icon={<Percent className="size-4" />} subtitle="0–50%. Applies to new payments only; existing payments keep the rate they were created with." />
        {!s.data ? <Skeleton className="mt-3 h-20" /> : (
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <Field label="Percent" error={valid ? undefined : "0–50, up to 2 decimals"} className="w-40">
              <Input type="number" min={0} max={50} step={0.5} value={Number.isNaN(pct) ? "" : pct} onChange={(e) => setPct(e.target.valueAsNumber)} />
            </Field>
            <Button disabled={!valid || pct === current} onClick={() => setConfirm(true)}>Update rate</Button>
            {valid && <p className="pb-2 text-sm text-text-3">On a {inr(example)} entry: platform keeps {inr(Math.round((example * pct) / 100))}.</p>}
          </div>
        )}
      </Card>
      <Card padded={false}>
        <div className="p-4 pb-2"><CardHeader title="Top tournaments by commission" subtitle="Last 12 months" /></div>
        <div className="px-4 pb-4"><DataTable data={f.data?.topTournaments} loading={f.loading} error={f.error} onRetry={f.reload} columns={cols} rowKey={(t) => t._id} empty={{ title: "No paid tournaments yet" }} /></div>
      </Card>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title={`Change commission from ${current}% to ${pct}%?`} description="New entry-fee payments will use this rate. The change is audit-logged." confirmLabel="Change rate"
        onConfirm={async () => {
          try { await patch("/settings", { commissionPercent: pct }); toast.success("Commission updated"); void s.reload(); } catch (err) { toast.error(errorMessage(err)); throw err; }
        }} />
    </div>
  );
}
