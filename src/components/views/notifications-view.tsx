"use client";

import clsx from "clsx";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { SocketEvent, type Paginated } from "@kickoff/shared";
import { del, errorMessage, patch } from "@/lib/api";
import { ago } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { openLink } from "@/lib/links";
import { useSocketEvent } from "@/lib/socket";
import type { Notification } from "@/lib/types";
import { PageHeader, Pagination, Tabs } from "@/components/ui/data";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Button, Card, Skeleton } from "@/components/ui/primitives";

/** Notification inbox shared by every workspace. */
export function NotificationsView() {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(1);
  const data = useApi<Paginated<Notification>>(`/notifications?page=${page}&limit=20${filter === "unread" ? "&unread=true" : ""}`);
  useSocketEvent(SocketEvent.NOTIFICATION, () => { if (page === 1) void data.reload(); });

  const markAll = async () => {
    try {
      await patch("/notifications/read-all");
      data.setData((d) => (d ? { ...d, items: d.items.map((n) => ({ ...n, read: true })) } : d));
      toast.success("All caught up");
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const items = (data.data?.items ?? []).filter((n) => filter === "all" || !n.read);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Notifications" actions={<Button variant="outline" icon={<CheckCheck className="size-4" />} onClick={markAll}>Mark all read</Button>} />
      <Tabs tabs={[{ value: "all" as const, label: "All" }, { value: "unread" as const, label: "Unread" }]} value={filter} onChange={(f) => { setFilter(f); setPage(1); }} />
      {data.error && !data.data ? <ErrorState error={data.error} onRetry={data.reload} /> : !data.data ? <Skeleton className="h-96" /> :
        items.length === 0 ? <EmptyState icon={<Bell className="size-6" />} title={filter === "unread" ? "No unread notifications" : "No notifications yet"} description="Room invites, result confirmations and tournament updates show up here." /> : (
          <>
            <Card padded={false}>
              {items.map((n) => (
                <div key={n._id} className="group flex items-start gap-3 border-b border-line px-4 py-3.5 last:border-0 hover:bg-surface-2/60">
                  <span className={clsx("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-surface-3" : "bg-accent")} />
                  <button
                    className="min-w-0 flex-1 text-left"
                    onClick={async () => {
                      if (!n.read) {
                        void patch(`/notifications/${n._id}/read`).catch(() => {});
                        data.setData((d) => (d ? { ...d, items: d.items.map((x) => (x._id === n._id ? { ...x, read: true } : x)) } : d));
                      }
                      if (n.link) openLink(router, n.link);
                    }}
                  >
                    <div className={clsx("text-sm", n.read ? "text-text-2" : "font-medium text-text")}>{n.title}</div>
                    {n.body && <div className="mt-0.5 text-sm text-text-3">{n.body}</div>}
                    <div className="mt-1 text-xs text-text-3">{ago(n.createdAt)}</div>
                  </button>
                  <button
                    aria-label="Delete notification"
                    className="rounded-md p-1.5 text-text-3 opacity-0 transition-opacity hover:bg-danger-soft hover:text-danger group-hover:opacity-100 focus:opacity-100"
                    onClick={async () => {
                      try {
                        await del(`/notifications/${n._id}`);
                        data.setData((d) => (d ? { ...d, items: d.items.filter((x) => x._id !== n._id), total: d.total - 1 } : d));
                      } catch (err) { toast.error(errorMessage(err)); }
                    }}
                  ><Trash2 className="size-4" /></button>
                </div>
              ))}
            </Card>
            <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onPage={setPage} />
          </>
        )}
    </div>
  );
}
