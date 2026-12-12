"use client";

import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { date, humanize } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import { DataTable, PageHeader, SearchInput, type Column } from "@/components/ui/data";
import { Modal } from "@/components/ui/feedback";
import { Badge, Button, Select } from "@/components/ui/primitives";

interface AuditLog {
  _id: string;
  actor?: { _id: string; username: string; role: string } | null;
  actorRole?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  severity: "info" | "warning" | "critical";
  createdAt: string;
}

const CATEGORIES = ["auth", "admin", "settings", "payment", "refund", "prize", "result", "tournament", "registration", "room", "post", "organizer"];
const TARGETS = ["user", "tournament", "registration", "match", "room", "post", "transaction", "refund", "prize", "settings"];
const SEV_TONE = { info: "neutral", warning: "warning", critical: "danger" } as const;

export default function AuditLogsPage() {
  const [action, setAction] = useState("");
  const [severity, setSeverity] = useState("");
  const [targetType, setTargetType] = useState("");
  const [actor, setActor] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AuditLog | null>(null);
  const a = useDebounced(actor.trim());
  const logs = useApi<Paginated<AuditLog>>(`/super-admin/audit-logs${qs({ action: action ? `${action}.` : undefined, severity, targetType, actor: a || undefined, page, limit: 30 })}`);
  const reset = (fn: (v: string) => void) => (v: string) => { fn(v); setPage(1); };

  const columns: Column<AuditLog>[] = [
    { key: "t", header: "Time", cell: (l) => <span className="whitespace-nowrap text-xs">{date(l.createdAt, true)}</span> },
    { key: "s", header: "Severity", cell: (l) => <Badge tone={SEV_TONE[l.severity] ?? "neutral"}>{l.severity}</Badge> },
    { key: "a", header: "Action", cell: (l) => <span className="font-mono text-xs text-text">{l.action}</span> },
    { key: "u", header: "Actor", cell: (l) => l.actor ? <span><span className="text-text">{l.actor.username}</span> <span className="text-xs text-text-3">{humanize(l.actorRole ?? l.actor.role)}</span></span> : <span className="text-text-3">System / anonymous</span> },
    { key: "g", header: "Target", hideOnMobile: true, cell: (l) => l.targetType ? <span className="text-xs">{l.targetType} <span className="font-mono text-text-3">{l.targetId?.slice(-6)}</span></span> : "—" },
    { key: "i", header: "IP", hideOnMobile: true, cell: (l) => <span className="font-mono text-xs">{l.ip ?? "—"}</span> },
    { key: "x", header: "", cell: (l) => <Button size="sm" variant="ghost" onClick={() => setOpen(l)}>Details</Button> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Audit logs" subtitle="Append-only record of security, moderation, financial and configuration events." />
      <div className="flex flex-wrap gap-2">
        <Select aria-label="Category" value={action} onChange={(e) => reset(setAction)(e.target.value)} className="w-40">
          <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c} value={c}>{humanize(c)}</option>)}
        </Select>
        <Select aria-label="Severity" value={severity} onChange={(e) => reset(setSeverity)(e.target.value)} className="w-36">
          <option value="">All severities</option><option value="info">Info</option><option value="warning">Warning</option><option value="critical">Critical</option>
        </Select>
        <Select aria-label="Target type" value={targetType} onChange={(e) => reset(setTargetType)(e.target.value)} className="w-40">
          <option value="">All targets</option>{TARGETS.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
        </Select>
        <SearchInput value={actor} onChange={reset(setActor)} placeholder="Actor username" className="sm:w-56" />
      </div>
      <DataTable data={logs.data} loading={logs.loading} error={logs.error} onRetry={logs.reload} columns={columns} rowKey={(l) => l._id} onPage={setPage} dense empty={{ title: "No matching events" }} />
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.action ?? ""} size="md">
        {open && (
          <div className="space-y-3 text-sm">
            <dl className="space-y-2">
              {[["When", date(open.createdAt, true)], ["Actor", open.actor ? `${open.actor.username} (${humanize(open.actorRole ?? open.actor.role)})` : "System / anonymous"], ["Target", open.targetType ? `${open.targetType} ${open.targetId ?? ""}` : "—"], ["IP", open.ip ?? "—"], ["User agent", open.userAgent ?? "—"]]
                .map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-line pb-2"><dt className="text-text-3">{k}</dt><dd className="break-all text-right text-text-2">{v}</dd></div>)}
            </dl>
            {open.metadata && Object.keys(open.metadata).length > 0 && (
              <div><div className="label-caps mb-1.5">Details</div><pre className="max-h-64 overflow-auto rounded-lg bg-surface-2 p-3 font-mono text-xs text-text-2">{JSON.stringify(open.metadata, null, 2)}</pre></div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
