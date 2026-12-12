"use client";

import { Activity, Clock, Database, MemoryStick, Radio, RefreshCw, ShieldAlert } from "lucide-react";
import { useEffect } from "react";
import { ago, date } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { PageHeader, StatCard } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Badge, Button, Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { IntegrationList, type Integrations } from "@/components/views/integrations";

interface Health {
  status: "operational" | "degraded"; checkedAt: string; uptimeSec: number; node: string;
  memory: { rssMb: number; heapUsedMb: number; heapTotalMb: number };
  database: { status: string; latencyMs: number | null; collections?: number; dataSizeMb?: number };
  realtime: { connections: number };
  integrations: Integrations;
}
interface Security {
  last24h: { failedLogins: number; tokenReuseDetections: number };
  topFailedIps: { ip: string; count: number }[];
  lockedAccounts: number; activeSessions: number; restrictedAccounts: number;
  criticalEvents: { _id: string; action: string; actor?: { username: string } | null; ip?: string; createdAt: string }[];
}

function uptime(sec: number) {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

export default function SystemHealthPage() {
  const h = useApi<Health>("/super-admin/health");
  const s = useApi<Security>("/super-admin/security");
  const { reload } = h;
  useEffect(() => {
    const t = setInterval(() => void reload(), 30_000);
    return () => clearInterval(t);
  }, [reload]);
  if (h.error && !h.data) return <ErrorState error={h.error} onRetry={h.reload} />;
  const d = h.data;

  return (
    <div className="space-y-6">
      <PageHeader title="System health" subtitle={d ? `Checked ${ago(d.checkedAt)} · refreshes every 30s` : "Live status of the API, database and integrations"}
        actions={<>{d && <Badge tone={d.status === "operational" ? "accent" : "danger"} dot>{d.status === "operational" ? "All systems operational" : "Degraded"}</Badge>}<Button variant="secondary" size="sm" icon={<RefreshCw className="size-4" />} onClick={() => { void h.reload(); void s.reload(); }}>Refresh</Button></>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="API uptime" value={d ? uptime(d.uptimeSec) : "—"} loading={!d} icon={<Clock className="size-4" />} hint={d?.node ? `Node ${d.node}` : undefined} />
        <StatCard label="Database" value={d ? (d.database.status === "up" ? `${d.database.latencyMs} ms` : "Down") : "—"} loading={!d} tone={d?.database.status === "up" ? "default" : "danger"} icon={<Database className="size-4" />} hint={d?.database.status === "up" ? `${d.database.collections} collections · ${d.database.dataSizeMb} MB` : undefined} />
        <StatCard label="Memory (RSS)" value={d ? `${d.memory.rssMb} MB` : "—"} loading={!d} icon={<MemoryStick className="size-4" />} hint={d ? `Heap ${d.memory.heapUsedMb}/${d.memory.heapTotalMb} MB` : undefined} />
        <StatCard label="Realtime connections" value={d?.realtime.connections ?? 0} loading={!d} icon={<Radio className="size-4" />} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Integrations" icon={<Activity className="size-4" />} subtitle={d?.integrations.database.atlas ? "Database: MongoDB Atlas (MONGODB_URI)" : "Database: local development instance. Set MONGODB_URI for Atlas."} />
          <div className="mt-3">{d ? <IntegrationList i={d.integrations} /> : <Skeleton className="h-48" />}</div>
        </Card>
        <Card>
          <CardHeader title="Security (last 24 hours)" icon={<ShieldAlert className="size-4" />} />
          {!s.data ? <Skeleton className="mt-3 h-48" /> : (
            <div className="mt-3 space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                {[["Failed logins", s.data.last24h.failedLogins], ["Token reuse", s.data.last24h.tokenReuseDetections], ["Locked accounts", s.data.lockedAccounts], ["Active sessions", s.data.activeSessions], ["Restricted accounts", s.data.restrictedAccounts]].map(([k, v]) => (
                  <div key={k as string} className="rounded-lg border border-line p-2.5"><div className="text-xs text-text-3">{k}</div><div className="font-display text-xl font-bold tabular text-text">{v}</div></div>
                ))}
              </div>
              {s.data.topFailedIps.length > 0 && (
                <div><div className="label-caps mb-1.5">Top failing IPs</div>
                  <ul className="space-y-1 text-sm">{s.data.topFailedIps.map((r) => <li key={r.ip} className="flex justify-between"><span className="font-mono text-xs">{r.ip}</span><span className="tabular">{r.count}</span></li>)}</ul>
                </div>
              )}
              <div><div className="label-caps mb-1.5">Recent critical events</div>
                {s.data.criticalEvents.length === 0 ? <p className="text-sm text-text-3">None recorded.</p> : (
                  <ul className="space-y-1.5 text-sm">{s.data.criticalEvents.slice(0, 8).map((e) => (
                    <li key={e._id} className="flex justify-between gap-3"><span className="font-mono text-xs text-danger">{e.action}</span><span className="text-xs text-text-3">{e.actor?.username ?? e.ip ?? "anonymous"} · {date(e.createdAt, true)}</span></li>
                  ))}</ul>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
