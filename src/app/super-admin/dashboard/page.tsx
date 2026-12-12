"use client";

import { Activity, HeartPulse, IndianRupee, KeyRound, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { ago, date, inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { PageHeader, StatCard } from "@/components/ui/data";
import { Badge, Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { ChartCard, MultiLineChart } from "@/components/charts/charts";
import { IntegrationList, type Integrations } from "@/components/views/integrations";

interface Health { status: string; uptimeSec: number; database: { status: string; latencyMs: number; collections: number; dataSizeMb: number }; realtime: { connections: number }; memory: { rssMb: number; heapUsedMb: number }; integrations: Integrations }
interface Security { last24h: { failedLogins: number; tokenReuseDetections: number }; lockedAccounts: number; activeSessions: number; restrictedAccounts: number; criticalEvents: { _id: string; action: string; actor?: { username: string }; createdAt: string }[] }
interface Overview { totalPlayers: number; activePlayers: number; totalTournaments: number; paymentVolume: number; platformRevenue: number; refunded: number }
interface Financial { daily: { date: string; gross: number; commission: number; refunded: number }[] }

export default function SuperAdminDashboard() {
  const o = useApi<Overview>("/analytics/overview");
  const h = useApi<Health>("/super-admin/health");
  const s = useApi<Security>("/super-admin/security");
  const f = useApi<Financial>("/analytics/financial?days=30");
  const admins = useApi<unknown[]>("/super-admin/admins");

  return (
    <div className="stagger space-y-6">
      <PageHeader title="Platform control" subtitle="Health, security, money and access, all in one place." />
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="System" value={h.data ? (h.data.status === "operational" ? "Operational" : "Degraded") : "—"} loading={!h.data} icon={<HeartPulse className="size-4" />} tone={h.data?.status === "operational" ? "accent" : "danger"} hint={h.data ? `DB ${h.data.database.latencyMs} ms · ${h.data.realtime.connections} live sockets` : undefined} />
        <StatCard label="Players" value={o.data?.totalPlayers ?? 0} loading={!o.data} icon={<Users className="size-4" />} hint={o.data ? `${o.data.activePlayers} active (30d)` : undefined} />
        <StatCard label="Revenue" value={inr(o.data?.platformRevenue ?? 0)} loading={!o.data} icon={<IndianRupee className="size-4" />} hint={o.data ? `on ${inr(o.data.paymentVolume)} volume` : undefined} />
        <StatCard label="Staff accounts" value={admins.data?.length ?? 0} loading={!admins.data} icon={<KeyRound className="size-4" />} hint={<Link href="/super-admin/admins" className="text-accent hover:underline">Manage admins</Link>} />
      </div>

      <div className="stagger grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <ChartCard title="Money flow" subtitle="Daily gross collections, platform commission and refunds (₹), last 30 days"
          table={f.data ? { columns: ["Date", "Gross", "Commission", "Refunded"], rows: f.data.daily.map((r) => [date(r.date), inr(r.gross), inr(r.commission), inr(r.refunded)]) } : undefined}>
          {!f.data ? <Skeleton className="h-[260px]" /> : (
            <MultiLineChart data={f.data.daily} x="date" series={[{ key: "gross", label: "Gross" }, { key: "commission", label: "Commission" }, { key: "refunded", label: "Refunded" }]} format={(v) => inr(v, { compact: true })} />
          )}
        </ChartCard>
        <Card>
          <CardHeader title="Security (24h)" icon={<ShieldAlert className="size-4" />} action={<Link href="/super-admin/audit-logs" className="text-xs text-accent hover:underline">Audit logs</Link>} />
          {!s.data ? <Skeleton className="h-40" /> : (
            <>
              <dl className="grid grid-cols-2 gap-3">
                {[["Failed logins", s.data.last24h.failedLogins], ["Token reuse", s.data.last24h.tokenReuseDetections], ["Locked accounts", s.data.lockedAccounts], ["Active sessions", s.data.activeSessions]].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-surface-2 p-3"><dt className="label-caps">{k}</dt><dd className="mt-1 font-display text-2xl font-bold tabular text-text">{v}</dd></div>
                ))}
              </dl>
              <div className="mt-4">
                <div className="label-caps mb-2">Recent critical events</div>
                {s.data.criticalEvents.length === 0 ? <p className="flex items-center gap-1.5 text-sm text-text-3"><ShieldCheck className="size-4 text-accent" />None</p> : (
                  <ul className="stagger space-y-1.5 text-sm">{s.data.criticalEvents.slice(0, 5).map((e) => <li key={e._id} className="flex justify-between gap-2"><span className="truncate text-text-2"><Badge tone="danger">{e.action}</Badge> {e.actor?.username}</span><span className="text-xs text-text-3">{ago(e.createdAt)}</span></li>)}</ul>
                )}
              </div>
            </>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title="Integrations" subtitle="Credentials are set via server environment variables, never in the browser." icon={<Activity className="size-4" />} action={<Link href="/super-admin/system-health" className="text-xs text-accent hover:underline">System health</Link>} />
        {!h.data ? <Skeleton className="h-48" /> : <IntegrationList i={h.data.integrations} />}
      </Card>
    </div>
  );
}
