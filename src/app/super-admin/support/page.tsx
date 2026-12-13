"use client";

import clsx from "clsx";
import { ArrowLeft, CheckCircle2, Inbox, LifeBuoy, Lock, Mail, MessageSquare, RotateCcw, Send, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { errorMessage, patch, post, qs } from "@/lib/api";
import { ago, date } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import { useSocketEvent } from "@/lib/socket";
import { PageHeader, SearchInput, StatCard, Tabs } from "@/components/ui/data";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Avatar, Badge, Button, Card, Select, Skeleton, StatusBadge, Textarea } from "@/components/ui/primitives";

const CATEGORY_LABEL: Record<string, string> = {
  account: "Account & login",
  tournament: "Tournament",
  match_result: "Match result",
  payment: "Payment or refund",
  bug: "Something is broken",
  feedback: "Feedback or idea",
  other: "Something else",
};
const STATUS_LABEL: Record<string, string> = { open: "Needs reply", answered: "Replied", resolved: "Resolved", closed: "Closed" };

type Status = "open" | "answered" | "resolved" | "closed" | "all";
interface UserRef { _id: string; username: string; email?: string; avatarUrl?: string; role?: string; status?: string; createdAt?: string }
interface Row {
  _id: string;
  subject: string;
  category: string;
  status: string;
  unreadForStaff: boolean;
  createdAt: string;
  updatedAt: string;
  user: UserRef | null;
  lastMessage: { body: string; staff: boolean } | null;
}
interface Counts { open: number; answered: number; resolved: number; closed: number; unread: number; all: number }
interface ListRes { items: Row[]; total: number; counts: Counts }
interface Ticket extends Omit<Row, "lastMessage"> {
  messages: { _id: string; body: string; staff: boolean; createdAt: string; author?: { username: string; avatarUrl?: string } }[];
}

/** Reload when the API says a request changed, and every 20 s while the tab is visible. */
function useSupportLive(reload: () => unknown, ticketId?: string) {
  const ref = useRef(reload);
  ref.current = reload;
  useSocketEvent<{ ticketId?: string }>("support:updated", (p) => {
    if (!ticketId || p?.ticketId === ticketId) void ref.current();
  });
  useEffect(() => {
    const tick = () => { if (document.visibilityState === "visible") void ref.current(); };
    const timer = setInterval(tick, 20_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, []);
}

export default function SupportInboxPage() {
  const [status, setStatus] = useState<Status>("open");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const q = useDebounced(search, 300);
  const list = useApi<ListRes>(`/support/admin/tickets${qs({ status, category: category || undefined, search: q.trim() || undefined, limit: 50 })}`);
  const [selected, setSelected] = useState<string | null>(null);
  useSupportLive(list.reload);
  const counts = list.data?.counts;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer support"
        subtitle="Questions sent by players and organizers from the Customer support button. Your replies show in their support page and arrive as a notification and email."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Needs reply" value={counts?.open ?? 0} loading={!counts} tone={counts?.open ? "warning" : "default"} icon={<Inbox className="size-4" />} />
        <StatCard label="Unread" value={counts?.unread ?? 0} loading={!counts} tone={counts?.unread ? "accent" : "default"} icon={<Mail className="size-4" />} />
        <StatCard label="Replied" value={counts?.answered ?? 0} loading={!counts} icon={<MessageSquare className="size-4" />} />
        <StatCard label="Resolved" value={(counts?.resolved ?? 0) + (counts?.closed ?? 0)} loading={!counts} icon={<CheckCircle2 className="size-4" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(320px,420px)_1fr]">
        {/* Inbox list */}
        <Card padded={false} className={clsx("flex min-h-[520px] flex-col", selected && "hidden lg:flex")}>
          <div className="space-y-3 border-b border-line p-3">
            <Tabs
              value={status}
              onChange={(s) => { setStatus(s); setSelected(null); }}
              tabs={[
                { value: "open", label: "Needs reply", count: counts?.open },
                { value: "answered", label: "Replied", count: counts?.answered },
                { value: "resolved", label: "Resolved", count: counts?.resolved },
                { value: "closed", label: "Closed", count: counts?.closed },
                { value: "all", label: "All", count: counts?.all },
              ]}
            />
            <div className="flex gap-2">
              <SearchInput value={search} onChange={setSearch} placeholder="Search subject…" className="flex-1 sm:w-auto" />
              <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-40" aria-label="Category">
                <option value="">All topics</option>
                {Object.entries(CATEGORY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {list.error && !list.data ? <div className="p-4"><ErrorState error={list.error} onRetry={list.reload} compact /></div> :
              !list.data ? <div className="space-y-2 p-3">{[0, 1, 2, 3].map((n) => <Skeleton key={n} className="h-16" />)}</div> :
              list.data.items.length === 0 ? <EmptyState compact icon={<LifeBuoy className="size-5" />} title={status === "open" ? "Inbox zero" : "Nothing here"} description={status === "open" ? "No one is waiting for a reply." : "No requests match these filters."} /> :
              list.data.items.map((t) => (
                <button
                  key={t._id}
                  onClick={() => setSelected(t._id)}
                  className={clsx(
                    "flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left transition-colors last:border-0",
                    selected === t._id ? "bg-accent-soft" : "hover:bg-surface-2/60",
                  )}
                >
                  <Avatar src={t.user?.avatarUrl} name={t.user?.username} size={34} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={clsx("truncate text-sm", t.unreadForStaff ? "font-semibold text-text" : "text-text-2")}>{t.subject}</span>
                      {t.unreadForStaff && <span className="size-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                    </div>
                    <div className="truncate text-xs text-text-3">@{t.user?.username ?? "deleted user"} · {CATEGORY_LABEL[t.category] ?? t.category}</div>
                    {t.lastMessage && <p className="mt-1 line-clamp-1 text-xs text-text-3">{t.lastMessage.staff ? "You: " : ""}{t.lastMessage.body}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-[11px] text-text-3">{ago(t.updatedAt)}</span>
                    {status === "all" && <StatusBadge status={t.status} label={STATUS_LABEL[t.status]} />}
                  </div>
                </button>
              ))}
          </div>
        </Card>

        {/* Conversation */}
        <div className={clsx(!selected && "hidden lg:block")}>
          {selected ? (
            <Conversation key={selected} id={selected} onBack={() => setSelected(null)} onChanged={() => void list.reload()} />
          ) : (
            <Card className="flex min-h-[520px] items-center justify-center">
              <EmptyState icon={<MessageSquare className="size-6" />} title="Pick a request" description="Select a request on the left to read it and reply." />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Conversation({ id, onBack, onChanged }: { id: string; onBack: () => void; onChanged: () => void }) {
  const t = useApi<Ticket>(`/support/admin/tickets/${id}`);
  useSupportLive(t.reload, id);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [after, setAfter] = useState<"answered" | "resolved">("answered");

  // Refresh the list once the ticket is opened (it is marked read on the server).
  const loaded = Boolean(t.data);
  useEffect(() => {
    if (loaded) onChanged();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const send = async () => {
    if (!reply.trim()) return;
    setBusy(true);
    try {
      const updated = await post<Ticket>(`/support/admin/tickets/${id}/messages`, { message: reply.trim(), status: after });
      t.setData(() => updated);
      setReply("");
      toast.success(after === "resolved" ? "Reply sent and request resolved" : "Reply sent");
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const setStatus = async (status: string) => {
    try {
      const updated = await patch<Ticket>(`/support/admin/tickets/${id}`, { status });
      t.setData(() => updated);
      toast.success(`Marked ${STATUS_LABEL[status]?.toLowerCase() ?? status}`);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (t.error && !t.data) return <Card><ErrorState error={t.error} onRetry={t.reload} /></Card>;
  if (!t.data) return <Card className="space-y-3"><Skeleton className="h-8 w-2/3" /><Skeleton className="h-72" /></Card>;
  const d = t.data;

  return (
    <Card padded={false} className="flex min-h-[520px] flex-col">
      <div className="flex flex-wrap items-start gap-3 border-b border-line p-4">
        <button onClick={onBack} className="rounded-md p-1 text-text-3 hover:bg-surface-2 lg:hidden" aria-label="Back to inbox"><ArrowLeft className="size-5" /></button>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-text">{d.subject}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-3">
            <StatusBadge status={d.status} label={STATUS_LABEL[d.status]} />
            <span>{CATEGORY_LABEL[d.category] ?? d.category}</span>
            <span>· opened {date(d.createdAt, true)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {d.status !== "resolved" && d.status !== "closed" && <Button size="sm" variant="outline" icon={<CheckCircle2 className="size-4" />} onClick={() => setStatus("resolved")}>Resolve</Button>}
          {d.status !== "closed" && <Button size="sm" variant="ghost" icon={<Lock className="size-4" />} onClick={() => setStatus("closed")}>Close</Button>}
          {(d.status === "resolved" || d.status === "closed") && <Button size="sm" variant="outline" icon={<RotateCcw className="size-4" />} onClick={() => setStatus("open")}>Reopen</Button>}
        </div>
      </div>

      {d.user && (
        <div className="flex items-center gap-3 border-b border-line bg-surface-2/40 px-4 py-3 text-sm">
          <Avatar src={d.user.avatarUrl} name={d.user.username} size={32} />
          <div className="min-w-0 flex-1">
            <div className="font-medium text-text">@{d.user.username} <Badge className="ml-1">{d.user.role}</Badge>{d.user.status && d.user.status !== "active" && <Badge tone="warning" className="ml-1">{d.user.status}</Badge>}</div>
            <div className="truncate text-xs text-text-3">{d.user.email}{d.user.createdAt ? ` · member since ${date(d.user.createdAt)}` : ""}</div>
          </div>
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {d.messages.map((m) => (
          <div key={m._id} className={clsx("flex gap-3", m.staff && "flex-row-reverse")}>
            {m.staff ? (
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"><ShieldCheck className="size-4" /></span>
            ) : (
              <Avatar src={m.author?.avatarUrl} name={m.author?.username} size={32} />
            )}
            <div className={clsx("max-w-[80%] rounded-2xl px-4 py-3", m.staff ? "rounded-tr-sm border border-accent/25 bg-accent-soft/40" : "rounded-tl-sm bg-surface-2")}>
              <div className="mb-1 flex items-center gap-2 text-xs text-text-3">
                <span className="font-medium text-text-2">{m.staff ? `Support (${m.author?.username ?? "team"})` : `@${m.author?.username ?? "user"}`}</span>
                <span>{ago(m.createdAt)}</span>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text">{m.body}</p>
            </div>
          </div>
        ))}
      </div>

      {d.status === "closed" ? (
        <div className="border-t border-line p-4 text-center text-sm text-text-3">This request is closed. Reopen it to reply.</div>
      ) : (
        <div className="border-t border-line p-4">
          <Textarea rows={4} value={reply} maxLength={4000} onChange={(e) => setReply(e.target.value)} placeholder={`Reply to @${d.user?.username ?? "user"}…`} />
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            <Select value={after} onChange={(e) => setAfter(e.target.value as "answered" | "resolved")} className="w-auto" aria-label="After sending">
              <option value="answered">Send and keep open</option>
              <option value="resolved">Send and resolve</option>
            </Select>
            <Button onClick={send} loading={busy} disabled={!reply.trim()} icon={<Send className="size-4" />}>Send reply</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
