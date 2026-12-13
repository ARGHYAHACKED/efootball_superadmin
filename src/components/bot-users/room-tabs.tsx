"use client";

import clsx from "clsx";
import {
  Bell, CheckCheck, CheckCircle2, Copy, DoorClosed, DoorOpen, Eye, EyeOff, ExternalLink, Gamepad2, History, Mail, MessageSquare, Pencil, Play, RefreshCw, Send, Users, XCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { SocketEvent, type Paginated } from "@kickoff/shared";
import { errorMessage, patch, post, qs } from "@/lib/api";
import { PLATFORM_LABEL, ago, date, humanize, until } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { MAIN_SITE_URL } from "@/lib/links";
import { useSocket, useSocketEvent } from "@/lib/socket";
import { DataTable, Pagination, Tabs, type Column } from "@/components/ui/data";
import { ConfirmDialog, EmptyState, ErrorState, Modal } from "@/components/ui/feedback";
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, Skeleton, StatusBadge, Textarea } from "@/components/ui/primitives";
import { useHostsLive, type HostDetail, type HostRoom } from "./types";

const playerUrl = (username: string) => `${MAIN_SITE_URL}/players/${encodeURIComponent(username)}`;

function copy(text: string, label: string) {
  navigator.clipboard.writeText(text).then(() => toast.success(`${label} copied`), () => toast.error("Couldn't copy"));
}

// ------------------------------------------------------------------ Room management

export function RoomTab({ host: h, onChanged }: { host: HostDetail; onChanged: (h?: HostDetail) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const history = useApi<Paginated<HostRoom>>(`/super-admin/hosts/${h.code}/rooms?limit=10`);
  const r = h.room;

  const run = async (key: string, fn: () => Promise<HostDetail | unknown>, msg: string) => {
    setBusy(key);
    try {
      const next = await fn();
      toast.success(msg);
      if (next && typeof next === "object" && "code" in (next as object)) onChanged(next as HostDetail);
      else onChanged();
      void history.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const players = r?.participants?.filter((p) => !p.isOwner) ?? [];

  return (
    <div className="space-y-5">
      {!r ? (
        <Card>
          <EmptyState
            icon={<DoorClosed className="size-6" />}
            title="No active room"
            description={!h.active ? "This account is inactive. Activate it in Settings to open rooms." : h.lastRoom ? `Last room “${h.lastRoom.title}” is ${h.lastRoom.status}${h.lastRoom.closedAt ? ` (${ago(h.lastRoom.closedAt)})` : ""}.` : "Open a room so players can join this account."}
            action={h.active && (
              <div className="flex gap-2">
                <Button loading={busy === "open"} icon={<DoorOpen className="size-4" />} onClick={() => run("open", () => post<HostDetail>(`/super-admin/hosts/${h.code}/room/open`), "Room opened")}>{h.lastRoom ? "Reopen room" : "Open room"}</Button>
                <Button variant="ghost" icon={<RefreshCw className="size-4" />} onClick={() => onChanged()}>Refresh</Button>
              </div>
            )}
          />
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          <Card>
            <CardHeader
              title={r.title}
              subtitle={<span className="flex flex-wrap items-center gap-2"><StatusBadge status={r.status} /><Badge>{humanize(r.matchType)}</Badge><Badge>{PLATFORM_LABEL[r.platform] ?? r.platform}</Badge><Badge tone="info">Official</Badge></span>}
              action={<Button size="sm" variant="ghost" icon={<RefreshCw className="size-4" />} onClick={() => onChanged()}>Refresh status</Button>}
            />
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <Info label="Room ID"><span className="flex items-center gap-1.5 font-mono text-xs">{r._id}<button aria-label="Copy room ID" onClick={() => copy(r._id, "Room ID")} className="text-text-3 hover:text-accent"><Copy className="size-3.5" /></button></span></Info>
              <Info label="Created">{date(r.createdAt, true)}</Info>
              <Info label="Expires">{r.status === "open" && r.participantCount <= 1 && r.expiresAt ? `${date(r.expiresAt, true)} (${until(r.expiresAt)})` : "Kept open: a player is in"}</Info>
              <Info label="Players">{players.length} joined · {r.participantCount}/{r.capacity} seats</Info>
            </dl>
            <div className="mt-4 rounded-lg bg-surface-2 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="label-caps">In-game room</span>
                <Button size="sm" variant="ghost" icon={<Pencil className="size-3.5" />} onClick={() => setEditOpen(true)}>Edit</Button>
              </div>
              {r.gameRoomId || r.gameRoomPassword ? (
                <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-sm text-text">
                  <span>ID {r.gameRoomId ?? "—"}</span>
                  <span className="flex items-center gap-1.5">Password {r.gameRoomPassword ? (showPw ? r.gameRoomPassword : "••••••") : "—"}
                    {r.gameRoomPassword && <button aria-label={showPw ? "Hide password" : "Show password"} onClick={() => setShowPw((s) => !s)} className="text-text-3 hover:text-accent">{showPw ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}</button>}
                  </span>
                </div>
              ) : <p className="text-sm text-warning">Add the eFootball room ID and password so joined players can find the match.</p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {r.status === "full" && <Button loading={busy === "start"} icon={<Play className="size-4" />} onClick={() => run("start", () => post(`/super-admin/hosts/${h.code}/room/start`), "Match started. Submit or confirm the score in Matches.")}>Start match</Button>}
              <Button variant="outline" icon={<Eye className="size-4" />} onClick={() => setViewOpen(true)}>View room</Button>
              {r.status !== "in_progress" ? (
                <Button variant="danger" icon={<XCircle className="size-4" />} onClick={() => setConfirmClose(true)}>Close room</Button>
              ) : <span className="self-center text-xs text-text-3">Match in progress: the room closes by itself after the result is confirmed.</span>}
            </div>
          </Card>
          <Card>
            <CardHeader title="Players in this room" icon={<Users className="size-4" />} />
            {players.length === 0 ? <EmptyState compact title="Waiting for a player" description="You get a notification and an email the moment someone joins." /> : (
              <div className="space-y-2">
                {players.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 rounded-lg bg-surface-2 px-3 py-2.5">
                    <Avatar src={p.profile?.avatarUrl} name={p.username} size={36} />
                    <div className="min-w-0 flex-1">
                      <a href={playerUrl(p.username)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-sm font-medium text-text hover:text-accent">{p.username}<ExternalLink className="size-3" /></a>
                      <div className="text-xs text-text-3">{p.profile?.elo ?? "—"} ELO{p.profile?.efootballId ? ` · eFootball ID ${p.profile.efootballId}` : ""} · joined {ago(p.joinedAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <Card>
        <CardHeader title="Room history" icon={<History className="size-4" />} />
        <DataTable
          data={history.data}
          loading={history.loading}
          error={history.error}
          onRetry={history.reload}
          rowKey={(x) => x._id}
          dense
          empty={{ title: "No rooms yet" }}
          columns={[
            { key: "t", header: "Room", cell: (x) => <span><span className="block font-medium text-text">{x.title}</span><span className="font-mono text-xs text-text-3">{x._id}</span></span> },
            { key: "s", header: "Status", cell: (x) => <StatusBadge status={x.status} /> },
            { key: "p", header: "Seats", cell: (x) => `${x.participantCount}/${x.capacity}` },
            { key: "c", header: "Opened", cell: (x) => <span className="text-xs">{date(x.createdAt, true)}</span> },
            { key: "e", header: "Closed", hideOnMobile: true, cell: (x) => <span className="text-xs text-text-3">{x.closedAt ? date(x.closedAt, true) : "—"}</span> },
          ]}
        />
      </Card>

      {r && <EditRoom key={editOpen ? "edit-open" : "edit-closed"} open={editOpen} onClose={() => setEditOpen(false)} code={h.code} room={r} onSaved={onChanged} />}
      {r && (
        <Modal open={viewOpen} onClose={() => setViewOpen(false)} title={r.title} description="Exactly what joined players see (plus the private fields only room members see)." size="lg">
          <dl className="space-y-1 text-sm">
            {([
              ["Room ID", r._id], ["Status", humanize(r.status)], ["Match type", humanize(r.matchType)], ["Platform", PLATFORM_LABEL[r.platform] ?? r.platform],
              ["Visibility", humanize(r.visibility)], ["Seats", `${r.participantCount}/${r.capacity}`], ["Created", date(r.createdAt, true)],
              ["Expires", r.expiresAt ? date(r.expiresAt, true) : "—"], ["Match", r.match ?? "Not started"], ["Description", r.description || "—"], ["Requirements", r.requirements || "—"],
            ] as [string, string][]).map(([k, v]) => <Info key={k} label={k}>{v}</Info>)}
          </dl>
          <div className="mt-4 label-caps">Participants</div>
          <ul className="mt-2 space-y-1 text-sm">
            {(r.participants ?? []).map((p) => <li key={p.id} className="flex justify-between"><span>{p.username}{p.isOwner ? " (host)" : ""}</span><span className="text-text-3">{date(p.joinedAt, true)}</span></li>)}
          </ul>
        </Modal>
      )}
      <ConfirmDialog
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        title="Close this room?"
        description={players.length ? `${players.length} player(s) are in this room and will lose their seat.` : "The room is empty. It will be closed now."}
        confirmLabel="Close room"
        danger
        onConfirm={async () => {
          try {
            const next = await post<HostDetail>(`/super-admin/hosts/${h.code}/room/close`);
            toast.success("Room closed");
            onChanged(next);
            void history.reload();
          } catch (err) { toast.error(errorMessage(err)); throw err; }
        }}
      />
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-md px-1 py-1">
      <dt className="text-text-3">{label}</dt>
      <dd className="text-right text-text">{children}</dd>
    </div>
  );
}

/** Mounted fresh each time it opens (key), so the form starts from the room's current values. */
function EditRoom({ open, onClose, code, room, onSaved }: { open: boolean; onClose: () => void; code: string; room: HostRoom; onSaved: (h?: HostDetail) => void }) {
  const [f, setF] = useState(() => ({ title: room.title, gameRoomId: room.gameRoomId ?? "", gameRoomPassword: room.gameRoomPassword ?? "", description: room.description ?? "" }));
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Edit room details" description="Joined players see the room ID and password; everyone else only sees that details exist." size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={f.title.trim().length < 3} onClick={async () => {
        setBusy(true);
        try {
          const next = await patch<HostDetail>(`/super-admin/hosts/${code}/room`, { title: f.title.trim(), gameRoomId: f.gameRoomId.trim(), gameRoomPassword: f.gameRoomPassword.trim(), description: f.description });
          toast.success("Room updated");
          onSaved(next);
          onClose();
        } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
      }}>Save</Button></>}>
      <div className="space-y-4">
        <Field label="Title" required><Input value={f.title} maxLength={80} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="eFootball room ID"><Input value={f.gameRoomId} maxLength={40} onChange={(e) => setF({ ...f, gameRoomId: e.target.value })} /></Field>
        <Field label="Room password"><Input value={f.gameRoomPassword} maxLength={40} onChange={(e) => setF({ ...f, gameRoomPassword: e.target.value })} /></Field>
        <Field label="Description"><Textarea rows={3} maxLength={500} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

// ------------------------------------------------------------------ Joined players

interface JoinRow {
  _id: string; playerId: string; username: string; playerStatus?: string; avatarUrl?: string; elo?: number;
  joinedAt: string; rejoinedAt?: string;
  room: { _id: string; title: string; status: string } | null;
  match: { _id: string; status: string; score?: (number | null)[]; confirmedAt?: string } | null;
  result: "player_won" | "host_won" | "draw" | null;
}
const RESULT_LABEL = { player_won: "Player won", host_won: "Host won", draw: "Draw" } as const;

export function PlayersTab({ code }: { code: string }) {
  const [page, setPage] = useState(1);
  const data = useApi<Paginated<JoinRow>>(`/super-admin/hosts/${code}/players?page=${page}&limit=20`);
  useHostsLive(data.reload, code);
  const columns: Column<JoinRow>[] = [
    {
      key: "p", header: "Player",
      cell: (r) => (
        <a href={playerUrl(r.username)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="flex items-center gap-2.5 hover:text-accent">
          <Avatar src={r.avatarUrl} name={r.username} size={30} />
          <span><span className="flex items-center gap-1 font-medium text-text">{r.username}<ExternalLink className="size-3 text-text-3" /></span><span className="font-mono text-[11px] text-text-3">{r.playerId}</span></span>
        </a>
      ),
    },
    { key: "j", header: "Joined", sortValue: (r) => r.joinedAt, cell: (r) => <span className="text-xs">{date(r.joinedAt, true)}{r.rejoinedAt && <span className="block text-text-3">rejoined {ago(r.rejoinedAt)}</span>}</span> },
    { key: "r", header: "Room ID", hideOnMobile: true, cell: (r) => r.room ? <span className="font-mono text-xs text-text-3" title={r.room.title}>{r.room._id}</span> : "—" },
    { key: "m", header: "Match", cell: (r) => r.match ? <StatusBadge status={r.match.status} /> : <span className="text-xs text-text-3">Not started</span> },
    {
      key: "res", header: "Result",
      cell: (r) => r.result ? <span className="text-sm">{RESULT_LABEL[r.result]}{r.match?.score ? <span className="ml-1.5 font-mono text-text-3">{r.match.score.join("–")}</span> : null}</span> : <span className="text-text-3">—</span>,
    },
  ];
  return (
    <Card>
      <CardHeader title="Joined players" subtitle="Every registered player who joined this account's rooms. Click a name to open their public profile." />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(r) => r._id} onPage={setPage}
        empty={{ title: "No players yet", description: "When someone joins this account's room, they appear here." }} />
    </Card>
  );
}

// ------------------------------------------------------------------ Notifications

interface HostNotification {
  _id: string; title: string; body?: string; read: boolean; createdAt: string; link?: string;
  emailStatus?: "pending" | "sent" | "failed" | "skipped"; emailError?: string; emailedAt?: string;
  data?: { roomId?: string; playerId?: string; playerUsername?: string };
}
const EMAIL_TONE = { sent: "success", failed: "danger", skipped: "neutral", pending: "warning" } as const;
const EMAIL_LABEL = { sent: "Email sent", failed: "Email failed", skipped: "Email not sent", pending: "Sending…" } as const;

export function NotificationsTab({ code, onChanged }: { code: string; onChanged: () => void }) {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(1);
  const data = useApi<Paginated<HostNotification>>(`/super-admin/hosts/${code}/notifications${qs({ page, limit: 20, unread: filter === "unread" ? "true" : undefined })}`);
  useHostsLive(data.reload, code);

  const markRead = async (id: string) => {
    try {
      await patch(`/super-admin/hosts/${code}/notifications/${id}/read`);
      data.setData((d) => (d ? { ...d, items: d.items.map((n) => (n._id === id ? { ...n, read: true } : n)) } : d));
      onChanged();
    } catch (err) { toast.error(errorMessage(err)); }
  };
  const markAll = async () => {
    try {
      const r = await patch<{ updated: number }>(`/super-admin/hosts/${code}/notifications/read-all`);
      toast.success(r.updated ? `Marked ${r.updated} as read` : "All caught up");
      void data.reload();
      onChanged();
    } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <Card>
      <CardHeader title="Join notifications" subtitle="Sent to super admins in real time and by email (when EMAIL_* is set on the server)." icon={<Bell className="size-4" />}
        action={<Button size="sm" variant="outline" icon={<CheckCheck className="size-4" />} onClick={markAll}>Mark all read</Button>} />
      <Tabs className="mb-3" value={filter} onChange={(f) => { setFilter(f); setPage(1); }} tabs={[{ value: "all" as const, label: "All" }, { value: "unread" as const, label: "Unread" }]} />
      {data.error && !data.data ? <ErrorState error={data.error} onRetry={data.reload} compact /> : !data.data ? <Skeleton className="h-48" /> :
        data.data.items.length === 0 ? <EmptyState compact icon={<Bell className="size-5" />} title={filter === "unread" ? "No unread alerts" : "No notifications yet"} description="An alert is created each time a registered player joins this account's room." /> : (
          <div className="divide-y divide-line">
            {data.data.items.map((n) => (
              <div key={n._id} className={clsx("flex flex-col gap-2 py-3 sm:flex-row sm:items-start", !n.read && "rounded-lg bg-accent-soft/20 px-2")}>
                <span className={clsx("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} aria-label={n.read ? "Read" : "Unread"} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={clsx("text-sm", n.read ? "text-text-2" : "font-semibold text-text")}>{n.title}</span>
                    {n.emailStatus && <Badge tone={EMAIL_TONE[n.emailStatus]}><Mail className="size-3" />{EMAIL_LABEL[n.emailStatus]}</Badge>}
                  </div>
                  <div className="mt-1 grid gap-x-4 text-xs text-text-3 sm:grid-cols-2">
                    <span>Player: <span className="text-text-2">{n.data?.playerUsername ?? "—"}</span> <span className="font-mono">{n.data?.playerId}</span></span>
                    <span>Room ID: <span className="font-mono">{n.data?.roomId ?? "—"}</span></span>
                    <span>{date(n.createdAt, true)} · {ago(n.createdAt)}</span>
                    {n.emailError && <span className={n.emailStatus === "failed" ? "text-danger" : ""}>{n.emailError}</span>}
                  </div>
                </div>
                {!n.read && <Button size="sm" variant="ghost" icon={<CheckCircle2 className="size-4" />} onClick={() => markRead(n._id)}>Mark read</Button>}
              </div>
            ))}
            <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onPage={setPage} />
          </div>
        )}
    </Card>
  );
}

// ------------------------------------------------------------------ Matches

interface ResultRow {
  _id: string; status: string; scoreA: number; scoreB: number; notes?: string; createdAt: string; submitterSide: number;
  submittedBy?: { username: string }; respondedBy?: { username: string }; disputeReason?: string;
}
interface MatchRow {
  _id: string; status: string; category: string; createdAt: string; confirmedAt?: string; winnerSide: number | null;
  room?: { _id: string; title: string }; hostSide: number; opponents: { _id: string; username: string }[];
  sides: { score?: number; users: { _id: string; username: string }[] }[];
  currentResult?: string; results: ResultRow[];
}

export function MatchesTab({ code, onChanged }: { code: string; onChanged: () => void }) {
  const [page, setPage] = useState(1);
  const data = useApi<Paginated<MatchRow>>(`/super-admin/hosts/${code}/matches?page=${page}&limit=10`);
  useHostsLive(data.reload, code);
  const [scoreFor, setScoreFor] = useState<MatchRow | null>(null);
  const [disputeFor, setDisputeFor] = useState<ResultRow | null>(null);

  const confirm = async (r: ResultRow) => {
    try {
      await post(`/super-admin/hosts/${code}/results/${r._id}/confirm`);
      toast.success("Result confirmed");
      void data.reload();
      onChanged();
    } catch (err) { toast.error(errorMessage(err)); }
  };

  if (data.error && !data.data) return <Card><ErrorState error={data.error} onRetry={data.reload} /></Card>;
  if (!data.data) return <Skeleton className="h-64" />;
  if (!data.data.items.length) return <Card><EmptyState icon={<Gamepad2 className="size-6" />} title="No matches yet" description="A match is created when you press Start match in the Room tab once a player has joined." /></Card>;

  return (
    <div className="space-y-4">
      {data.data.items.map((m) => {
        const pending = m.results.find((r) => r.status === "pending_confirmation");
        const hostSubmitted = pending && pending.submitterSide === m.hostSide;
        const canSubmit = ["awaiting_result", "rejected", "scheduled"].includes(m.status);
        return (
          <Card key={m._id}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={m.status} />
                  <Badge>{humanize(m.category)}</Badge>
                  <span className="text-xs text-text-3">{date(m.createdAt, true)}</span>
                </div>
                <div className="mt-2 font-display text-lg font-bold text-text">
                  Host <span className="mx-2 font-mono tabular text-accent">{m.sides[m.hostSide]?.score ?? "–"} : {m.sides[1 - m.hostSide]?.score ?? "–"}</span>
                  {m.opponents.map((o) => <a key={o._id} href={playerUrl(o.username)} target="_blank" rel="noopener noreferrer" className="hover:text-accent">{o.username}</a>)}
                </div>
                <div className="mt-1 text-xs text-text-3">Room <span className="font-mono">{m.room?._id ?? "—"}</span> · Match <span className="font-mono">{m._id}</span></div>
              </div>
              <div className="flex flex-wrap gap-2">
                {canSubmit && <Button size="sm" icon={<Send className="size-4" />} onClick={() => setScoreFor(m)}>Submit score</Button>}
                {pending && !hostSubmitted && (
                  <>
                    <Button size="sm" icon={<CheckCircle2 className="size-4" />} onClick={() => confirm(pending)}>Confirm {pending.scoreA}–{pending.scoreB}</Button>
                    <Button size="sm" variant="danger" onClick={() => setDisputeFor(pending)}>Dispute</Button>
                  </>
                )}
                {pending && hostSubmitted && <span className="self-center text-xs text-text-3">Waiting for the player to confirm</span>}
              </div>
            </div>
            {m.results.length > 0 && (
              <div className="mt-4 border-t border-line pt-3">
                <div className="label-caps mb-2">Result history</div>
                <ul className="space-y-1.5 text-sm">
                  {m.results.map((r) => (
                    <li key={r._id} className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={r.status} />
                      <span className="font-mono tabular">{r.scoreA}–{r.scoreB}</span>
                      <span className="text-text-3">by {r.submitterSide === m.hostSide ? "host" : r.submittedBy?.username ?? "player"} · {ago(r.createdAt)}</span>
                      {r.respondedBy && <span className="text-text-3">· answered by {r.respondedBy.username}</span>}
                      {r.disputeReason && <span className="text-danger">· “{r.disputeReason}”</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        );
      })}
      <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onPage={setPage} />
      <ScoreModal key={scoreFor?._id ?? "none"} match={scoreFor} code={code} onClose={() => setScoreFor(null)} onDone={() => { void data.reload(); onChanged(); }} />
      <ConfirmDialog
        open={disputeFor !== null}
        onClose={() => setDisputeFor(null)}
        title="Dispute this score?"
        description="The match goes to an admin to settle. The player is notified."
        confirmLabel="Dispute"
        danger
        requireReason
        reasonLabel="What is wrong with this score?"
        onConfirm={async (reason) => {
          try {
            await post(`/super-admin/hosts/${code}/results/${disputeFor!._id}/dispute`, { reason });
            toast.success("Result disputed");
            void data.reload();
          } catch (err) { toast.error(errorMessage(err)); throw err; }
        }}
      />
    </div>
  );
}

function ScoreModal({ match, code, onClose, onDone }: { match: MatchRow | null; code: string; onClose: () => void; onDone: () => void }) {
  // Remounted per match (key), so the fields start empty.
  const [hostGoals, setHostGoals] = useState("");
  const [oppGoals, setOppGoals] = useState("");
  const [busy, setBusy] = useState(false);
  const ok = /^\d{1,2}$/.test(hostGoals) && /^\d{1,2}$/.test(oppGoals);
  return (
    <Modal open={match !== null} onClose={onClose} title="Submit the final score" description="The player must confirm it, exactly like any other match." size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={!ok} onClick={async () => {
        if (!match) return;
        setBusy(true);
        const h = Number(hostGoals);
        const o = Number(oppGoals);
        try {
          await post(`/super-admin/hosts/${code}/matches/${match._id}/result`, match.hostSide === 0 ? { scoreA: h, scoreB: o } : { scoreA: o, scoreB: h });
          toast.success("Score submitted. Waiting for the player to confirm.");
          onDone();
          onClose();
        } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
      }}>Submit</Button></>}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Host goals"><Input inputMode="numeric" value={hostGoals} maxLength={2} onChange={(e) => setHostGoals(e.target.value.replace(/\D/g, ""))} /></Field>
        <Field label={`${match?.opponents[0]?.username ?? "Player"} goals`}><Input inputMode="numeric" value={oppGoals} maxLength={2} onChange={(e) => setOppGoals(e.target.value.replace(/\D/g, ""))} /></Field>
      </div>
    </Modal>
  );
}

// ------------------------------------------------------------------ Chat

interface ChatMessage { _id: string; body: string; createdAt: string; author?: { _id: string; username: string } }
interface ChatRes { room: { _id: string; title: string; status: string } | null; messages: ChatMessage[] }

export function ChatTab({ host: h }: { host: HostDetail }) {
  const chat = useApi<ChatRes>(`/super-admin/hosts/${h.code}/messages`);
  const socket = useSocket();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const roomId = chat.data?.room?._id;

  useEffect(() => {
    if (!socket || !roomId) return;
    socket.emit(SocketEvent.ROOM_SUBSCRIBE, roomId);
    return () => { socket.emit(SocketEvent.ROOM_UNSUBSCRIBE, roomId); };
  }, [socket, roomId]);
  useSocketEvent<ChatMessage & { room: string }>(SocketEvent.ROOM_MESSAGE, (m) => {
    if (m.room !== roomId) return;
    chat.setData((d) => (d && !d.messages.some((x) => x._id === m._id) ? { ...d, messages: [...d.messages, m] } : d));
  });
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === "visible") void chat.reload(); }, 20_000);
    return () => clearInterval(timer);
  }, [chat.reload]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [chat.data?.messages.length]);

  if (chat.error && !chat.data) return <Card><ErrorState error={chat.error} onRetry={chat.reload} /></Card>;
  if (!chat.data) return <Skeleton className="h-96" />;
  const d = chat.data;
  if (!d.room) return <Card><EmptyState icon={<MessageSquare className="size-6" />} title="No room yet" description="The chat belongs to a room. Open a room in the Room tab first." /></Card>;
  const canWrite = ["open", "full", "in_progress", "completed"].includes(d.room.status);
  const hostUser = h.user._id;

  const send = async () => {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const m = await post<ChatMessage>(`/super-admin/hosts/${h.code}/rooms/${d.room!._id}/messages`, { body: text.trim() });
      chat.setData((x) => (x && !x.messages.some((y) => y._id === m._id) ? { ...x, messages: [...x.messages, m] } : x));
      setText("");
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <Card padded={false} className="flex min-h-[480px] flex-col">
      <div className="flex items-center justify-between border-b border-line p-4">
        <div>
          <div className="font-semibold text-text">{d.room.title}</div>
          <div className="text-xs text-text-3"><StatusBadge status={d.room.status} /> <span className="ml-1 font-mono">{d.room._id}</span></div>
        </div>
        <Button size="sm" variant="ghost" icon={<RefreshCw className="size-4" />} onClick={() => void chat.reload()}>Refresh</Button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" style={{ maxHeight: 520 }}>
        {d.messages.length === 0 ? <EmptyState compact icon={<MessageSquare className="size-5" />} title="No messages" description="Messages between this host and joined players appear here." /> :
          d.messages.map((m) => {
            const mine = m.author?._id === hostUser;
            return (
              <div key={m._id} className={clsx("flex", mine && "justify-end")}>
                <div className={clsx("max-w-[80%] rounded-2xl px-4 py-2.5", mine ? "rounded-tr-sm border border-accent/25 bg-accent-soft/40" : "rounded-tl-sm bg-surface-2")}>
                  <div className="mb-0.5 flex gap-2 text-xs text-text-3"><span className="font-medium text-text-2">{mine ? `${h.code} (you)` : m.author?.username ?? "player"}</span><span>{ago(m.createdAt)}</span></div>
                  <p className="whitespace-pre-wrap break-words text-sm text-text">{m.body}</p>
                </div>
              </div>
            );
          })}
        <div ref={endRef} />
      </div>
      <div className="border-t border-line p-4">
        {canWrite ? (
          <div className="flex gap-2">
            <Textarea rows={2} value={text} maxLength={1000} placeholder={`Message as ${h.user.username}…`} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
            <Button loading={busy} disabled={!text.trim()} icon={<Send className="size-4" />} onClick={send}>Send</Button>
          </div>
        ) : <p className="text-center text-sm text-text-3">This room is closed. The conversation is read-only.</p>}
        <p className="mt-2 text-xs text-text-3">You write as the room host, through the same room chat players use. Messages are audited.</p>
      </div>
    </Card>
  );
}

// ------------------------------------------------------------------ Activity

interface ActivityRow {
  _id: string; type: string; message: string; createdAt: string;
  actor?: { username: string; role?: string }; player?: { username: string }; room?: { _id: string; title: string };
}
const ACTIVITY_FILTERS = [
  { value: "", label: "All" }, { value: "room", label: "Rooms" }, { value: "player", label: "Players" },
  { value: "match", label: "Matches" }, { value: "result", label: "Results" }, { value: "admin", label: "Admin actions" }, { value: "shift", label: "Shifts" },
] as const;

export function ActivityTab({ code }: { code: string }) {
  const [type, setType] = useState<string>("");
  const [page, setPage] = useState(1);
  const data = useApi<Paginated<ActivityRow>>(`/super-admin/hosts/${code}/activity${qs({ page, limit: 25, type: type || undefined })}`);
  useHostsLive(data.reload, code);
  return (
    <Card>
      <CardHeader title="Activity log" subtitle="Everything that happened to this account, newest first. Admin actions are also in Audit Logs." icon={<History className="size-4" />} />
      <Tabs className="mb-3" value={type} onChange={(v) => { setType(v); setPage(1); }} tabs={ACTIVITY_FILTERS.map((f) => ({ value: f.value as string, label: f.label }))} />
      <DataTable
        data={data.data}
        loading={data.loading}
        error={data.error}
        onRetry={data.reload}
        rowKey={(r) => r._id}
        onPage={setPage}
        dense
        empty={{ title: "No activity yet" }}
        columns={[
          { key: "w", header: "When", cell: (r) => <span className="whitespace-nowrap text-xs">{date(r.createdAt, true)}</span> },
          { key: "t", header: "Event", cell: (r) => <Badge tone={r.type.startsWith("admin") ? "info" : r.type.startsWith("player") ? "accent" : r.type.includes("expired") ? "warning" : "neutral"}>{r.type.replace(/[._]/g, " ")}</Badge> },
          { key: "m", header: "Details", cell: (r) => <span className="text-sm text-text">{r.message}</span> },
          { key: "a", header: "By", hideOnMobile: true, cell: (r) => <span className="text-xs text-text-3">{r.actor?.username ?? (r.player ? r.player.username : "system")}</span> },
        ]}
      />
    </Card>
  );
}
