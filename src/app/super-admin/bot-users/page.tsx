"use client";

import clsx from "clsx";
import { Bot, CalendarClock, DoorOpen, Gamepad2, Hourglass, Pause, Play, RefreshCw, UserCheck, UserX, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { SocketEvent } from "@kickoff/shared";
import { errorMessage, post, qs } from "@/lib/api";
import { ago, date, until } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import { useSocketEvent } from "@/lib/socket";
import { DataTable, PageHeader, SearchInput, StatCard, Tabs, type Column } from "@/components/ui/data";
import { ConfirmDialog, ErrorState } from "@/components/ui/feedback";
import { Avatar, Badge, Button, Card, CardHeader, Select, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { GROUP_RANGE, useHostsLive, type HostGroup, type HostRow, type HostSummary, type ShiftInfo } from "@/components/bot-users/types";

type Filter = "all" | "active" | "inactive" | "room_open" | "room_occupied" | "waiting" | "group_a" | "group_b" | "group_c";
interface ListRes { items: HostRow[]; total: number; page: number; limit: number; pages: number }

export default function BotUsersPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search, 250);
  const summary = useApi<HostSummary>("/super-admin/hosts/summary");
  const list = useApi<ListRes>(`/super-admin/hosts${qs({ filter, search: q.trim() || undefined, page, limit: 16 })}`);
  const reload = () => { void summary.reload(); void list.reload(); };
  useHostsLive(reload);
  useSocketEvent<{ code: string; player: { username: string } }>(SocketEvent.HOST_JOINED, (p) => {
    toast.success(`New player joined ${p.code}`, {
      description: `${p.player.username} is in the room.`,
      action: { label: "Open", onClick: () => router.push(`/super-admin/bot-users/${p.code}`) },
    });
  });

  const s = summary.data;
  const notSetUp = s && s.total < 48;

  const columns: Column<HostRow>[] = [
    {
      key: "code", header: "Account ID", sortValue: (r) => r.number,
      cell: (r) => <span className="font-mono text-[13px] font-semibold text-text">{r.code}</span>,
    },
    {
      key: "user", header: "Username", sortValue: (r) => r.username,
      cell: (r) => (
        <span className="flex items-center gap-2.5">
          <Avatar src={r.avatarUrl} name={r.displayName} size={30} />
          <span className="min-w-0">
            <span className="block truncate font-medium text-text">{r.username}</span>
            <span className="block truncate text-xs text-text-3">{r.displayName}</span>
          </span>
        </span>
      ),
    },
    {
      key: "status", header: "Status", hideOnMobile: true,
      cell: (r) => r.active ? <StatusBadge status="active" /> : <Badge tone="warning" dot>Inactive</Badge>,
    },
    {
      key: "shift", header: "Shift", sortValue: (r) => r.group,
      cell: (r) => (
        <span className="flex items-center gap-1.5">
          <Badge tone={r.onShift ? "accent" : "neutral"} dot={r.onShift} live={r.onShift}>Group {r.group}</Badge>
        </span>
      ),
    },
    {
      key: "room", header: "Room status", sortValue: (r) => r.roomState,
      cell: (r) => r.room ? <StatusBadge status={r.room.status} label={r.roomState === "open" ? "Room open" : r.room.status === "full" ? "Player waiting" : "Match live"} /> : <span className="text-xs text-text-3">{r.active ? "Waiting" : "—"}</span>,
    },
    {
      key: "roomId", header: "Room ID", hideOnMobile: true,
      cell: (r) => r.room ? <span className="font-mono text-xs text-text-3" title={r.room._id}>…{r.room._id.slice(-8)}</span> : <span className="text-text-3">—</span>,
    },
    {
      key: "players", header: "Joined", sortValue: (r) => r.playersJoined, className: "text-right",
      cell: (r) => (
        <span className="inline-flex items-center gap-1.5 tabular">
          {r.playersJoined}
          {r.unreadNotifications > 0 && <span className="rounded-full bg-accent px-1.5 text-[10px] font-bold text-accent-ink" title="Unread join alerts">{r.unreadNotifications}</span>}
        </span>
      ),
    },
    {
      key: "last", header: "Last activity", hideOnMobile: true, sortValue: (r) => r.lastActivityAt ?? "",
      cell: (r) => <span className="text-xs text-text-3">{ago(r.lastActivityAt) || "—"}</span>,
    },
    {
      key: "actions", header: "", className: "text-right",
      cell: (r) => <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); router.push(`/super-admin/bot-users/${r.code}`); }}>Manage</Button>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform hosts"
        title="Bot Users"
        subtitle="48 platform-run host accounts that keep official match rooms open in three 8-hour shifts. Players see them as official KickOff Arena rooms; they never count as players, never earn ELO and never enter tournaments."
        actions={<Button variant="ghost" icon={<RefreshCw className="size-4" />} onClick={reload}>Refresh</Button>}
      />

      {notSetUp && <SetupCard total={s.total} onDone={reload} />}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <StatCard label="Total accounts" value={s?.total ?? 0} loading={!s} icon={<Bot className="size-4" />} />
        <StatCard label="Active" value={s?.active ?? 0} loading={!s} tone="accent" icon={<UserCheck className="size-4" />} />
        <StatCard label="Inactive" value={s?.inactive ?? 0} loading={!s} tone={s?.inactive ? "warning" : "default"} icon={<UserX className="size-4" />} />
        <StatCard label="Active rooms" value={s?.activeRooms ?? 0} loading={!s} hint={s ? `${s.openRooms} open · ${s.occupiedRooms} occupied` : undefined} icon={<DoorOpen className="size-4" />} />
        <StatCard label="Waiting" value={s?.waiting ?? 0} loading={!s} hint="Active, no room yet" icon={<Hourglass className="size-4" />} />
        <StatCard label="Players joined" value={s?.playersJoined ?? 0} loading={!s} hint="Distinct real players" icon={<Users className="size-4" />} />
        <StatCard label="Matches" value={s?.matches ?? 0} loading={!s} icon={<Gamepad2 className="size-4" />} />
        <StatCard label="Active shift" value={s ? `Group ${s.shift.group}` : "—"} loading={!s} tone={s?.shift.paused ? "warning" : "accent"} hint={s?.shift.paused ? "Rotation paused" : s?.shift.endsAt ? `Group ${s.shift.nextGroup} ${until(s.shift.endsAt)}` : undefined} icon={<CalendarClock className="size-4" />} />
      </div>

      <ShiftPanel onChanged={reload} />

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={filter}
            onChange={(f) => { setFilter(f); setPage(1); }}
            className="border-b-0"
            tabs={[
              { value: "all", label: "All", count: s?.total },
              { value: "active", label: "Active", count: s?.active },
              { value: "inactive", label: "Inactive", count: s?.inactive },
              { value: "room_open", label: "Room open", count: s?.openRooms },
              { value: "room_occupied", label: "Occupied", count: s?.occupiedRooms },
              { value: "waiting", label: "Waiting", count: s?.waiting },
            ]}
          />
          <div className="flex gap-2">
            <Select
              aria-label="Shift group"
              className="w-36"
              value={filter.startsWith("group_") ? filter : ""}
              onChange={(e) => { setFilter((e.target.value || "all") as Filter); setPage(1); }}
            >
              <option value="">All groups</option>
              <option value="group_a">Group A</option>
              <option value="group_b">Group B</option>
              <option value="group_c">Group C</option>
            </Select>
            <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="HOST-001, username…" className="w-full sm:w-60" />
          </div>
        </div>
        <div className="p-4">
          <DataTable
            data={list.data}
            loading={list.loading}
            error={list.error}
            onRetry={list.reload}
            columns={columns}
            rowKey={(r) => r._id}
            onRowClick={(r) => router.push(`/super-admin/bot-users/${r.code}`)}
            onPage={setPage}
            empty={{ title: notSetUp && s?.total === 0 ? "No host accounts yet" : "No accounts match", description: notSetUp && s?.total === 0 ? "Create the 48 accounts with the button above." : "Try another filter or search." }}
          />
        </div>
      </Card>
    </div>
  );
}

function SetupCard({ total, onDone }: { total: number; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Card className="border-accent/30">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-semibold text-text">{total === 0 ? "Host accounts are not set up yet" : `${48 - total} host accounts are missing`}</div>
          <p className="text-sm text-text-3">Creates HOST-001 … HOST-048. Safe to run again: existing accounts are never duplicated.</p>
        </div>
        <Button loading={busy} icon={<Bot className="size-4" />} onClick={async () => {
          setBusy(true);
          try {
            const r = await post<{ created: number; total: number }>("/super-admin/hosts/initialize");
            toast.success(`${r.created} accounts created · ${r.total} in total`);
            onDone();
          } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
        }}>Create host accounts</Button>
      </div>
    </Card>
  );
}

function ShiftPanel({ onChanged }: { onChanged: () => void }) {
  const shift = useApi<ShiftInfo>("/super-admin/hosts/shift");
  useHostsLive(shift.reload);
  const [confirm, setConfirm] = useState<null | { action: "pause" | "resume" | "start_group"; group?: HostGroup }>(null);
  const d = shift.data;

  const act = async (action: "pause" | "resume" | "start_group", group?: HostGroup) => {
    try {
      const r = await post<ShiftInfo>("/super-admin/hosts/shift", { action, group });
      shift.setData(() => r);
      toast.success(action === "pause" ? "Rotation paused" : action === "resume" ? `Rotation resumed with group ${r.group}` : `Group ${r.group} is now on duty`);
      onChanged();
    } catch (err) { toast.error(errorMessage(err)); throw err; }
  };

  return (
    <Card>
      <CardHeader
        title="Shift rotation"
        subtitle="Group A → B → C, 8 hours each, run by the server. Only the group on duty opens rooms automatically. A shift change never closes a room: matches in progress always finish."
        icon={<CalendarClock className="size-4" />}
        action={d && (d.paused
          ? <Button size="sm" icon={<Play className="size-4" />} onClick={() => setConfirm({ action: "resume" })}>Resume</Button>
          : <Button size="sm" variant="outline" icon={<Pause className="size-4" />} onClick={() => setConfirm({ action: "pause" })}>Pause</Button>)}
      />
      {shift.error && !d ? <ErrorState error={shift.error} onRetry={shift.reload} compact /> : !d ? <Skeleton className="h-24" /> : (
        <div className="grid gap-3 md:grid-cols-3">
          {(d.groups ?? []).map((g) => {
            const onDuty = g.group === d.group;
            return (
              <div key={g.group} className={clsx("rounded-xl border p-4 transition-colors", onDuty ? (d.paused ? "border-warning/40 bg-warning-soft/30" : "border-accent/40 bg-accent-soft/30") : "border-line bg-surface-2/40")}>
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg font-bold text-text">Group {g.group}</span>
                  {onDuty ? <Badge tone={d.paused ? "warning" : "accent"} dot live={!d.paused}>{d.paused ? "Paused" : "On duty"}</Badge> : <Badge>Off duty</Badge>}
                </div>
                <div className="mt-1 font-mono text-xs text-text-3">{GROUP_RANGE[g.group]}</div>
                <div className="mt-3 text-sm text-text-2">{g.active}/{g.accounts} active</div>
                <div className="mt-1 text-xs text-text-3">
                  {d.paused ? (onDuty ? `Paused ${ago(d.pausedAt)}` : "Waits for resume")
                    : onDuty ? `Started ${date(d.startedAt, true)} · ends ${d.endsAt ? until(d.endsAt) : "—"}`
                    : g.nextStartAt ? `Starts ${date(g.nextStartAt, true)} (${until(g.nextStartAt)})` : "—"}
                </div>
                {!onDuty && !d.paused && (
                  <Button size="sm" variant="ghost" className="mt-2 -ml-2" onClick={() => setConfirm({ action: "start_group", group: g.group })}>Start now</Button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {d?.lastTickAt && <p className="mt-3 text-xs text-text-3">Scheduler last ran {ago(d.lastTickAt)} (every minute). Times shown in IST.</p>}
      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.action === "pause" ? "Pause the rotation?" : confirm?.action === "resume" ? "Resume the rotation?" : `Put group ${confirm?.group} on duty now?`}
        description={confirm?.action === "pause"
          ? "The group on duty stays on duty, and no rooms are opened automatically until you resume. Open rooms and matches are not affected."
          : confirm?.action === "resume"
            ? "The paused group gets a fresh 8-hour shift from now, then the rotation continues."
            : "This group gets a full 8-hour shift from now and opens its rooms. Rooms of the other groups stay open until they expire or finish."}
        confirmLabel={confirm?.action === "pause" ? "Pause" : confirm?.action === "resume" ? "Resume" : "Start group"}
        danger={confirm?.action === "pause"}
        onConfirm={() => (confirm ? act(confirm.action, confirm.group) : undefined)}
      />
    </Card>
  );
}
