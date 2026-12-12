"use client";

import Link from "next/link";
import { useApi } from "@/lib/hooks";
import { inr } from "@/lib/format";
import { PageHeader, StatCard } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Badge, Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { IntegrationList, type Integrations } from "@/components/views/integrations";
import { TransactionsTable } from "@/components/views/transactions-table";

interface Overview { paymentVolume: number; platformRevenue: number; refunded: number }

export default function SuperAdminPaymentsPage() {
  const s = useApi<{ settings: { paymentsEnabled: boolean; commissionPercent: number }; integrations: Integrations }>("/settings");
  const o = useApi<Overview>("/analytics/overview");
  if (s.error && !s.data) return <ErrorState error={s.error} onRetry={s.reload} />;
  const live = s.data ? s.data.settings.paymentsEnabled && s.data.integrations.razorpay.configured : false;

  return (
    <div className="space-y-6">
      <PageHeader title="Payments" subtitle="Razorpay entry-fee collection. Card details never touch our servers; a payment counts only after server-side signature verification or a signed webhook." />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Verified volume" value={inr(o.data?.paymentVolume ?? 0)} loading={!o.data} />
        <StatCard label="Platform revenue" value={inr(o.data?.platformRevenue ?? 0)} loading={!o.data} tone="accent" hint={<Link href="/super-admin/commissions" className="text-accent hover:underline">Commission settings</Link>} />
        <StatCard label="Refunded" value={inr(o.data?.refunded ?? 0)} loading={!o.data} />
      </div>
      <Card>
        <CardHeader title="Gateway" subtitle="Keys are set as server environment variables and cannot be viewed or edited here."
          action={s.data ? <Badge tone={live ? "accent" : "warning"} dot>{live ? "Accepting payments" : s.data.settings.paymentsEnabled ? "Enabled, gateway not configured" : "Paid entry disabled"}</Badge> : undefined} />
        <div className="mt-3">{s.data ? <IntegrationList i={s.data.integrations} /> : <Skeleton className="h-40" />}</div>
        {s.data && !s.data.settings.paymentsEnabled && <p className="mt-3 text-xs text-text-3">Turn on paid entry fees under <Link href="/super-admin/settings" className="text-accent hover:underline">Settings</Link>.</p>}
      </Card>
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-text">Transactions</h2>
        <TransactionsTable />
      </section>
    </div>
  );
}
