"use client";

import { ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useApi } from "@/lib/hooks";
import { Tabs } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Avatar, Badge, Button, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { useHostsLive, type HostDetail } from "@/components/bot-users/types";
import { OverviewTab, ProfileTab, SettingsTab, profileKey, settingsKey } from "@/components/bot-users/account-tabs";
import { ActivityTab, ChatTab, MatchesTab, NotificationsTab, PlayersTab, RoomTab } from "@/components/bot-users/room-tabs";

type Tab = "overview" | "profile" | "room" | "players" | "notifications" | "matches" | "chat" | "activity" | "settings";

export default function BotUserDashboard() {
  const { code: raw } = useParams<{ code: string }>();
  const code = decodeURIComponent(raw).toUpperCase();
  const host = useApi<HostDetail>(`/super-admin/hosts/${code}`);
  const [tab, setTab] = useState<Tab>("overview");
  useHostsLive(host.reload, code);

  if (host.error && !host.data) {
    return (
      <div className="space-y-4">
        <BackLink />
        <ErrorState error={host.error} onRetry={host.reload} />
      </div>
    );
  }
  if (!host.data) return <div className="space-y-4"><BackLink /><Skeleton className="h-28" /><Skeleton className="h-10" /><Skeleton className="h-80" /></div>;
  const h = host.data;
  const onChanged = (next?: HostDetail) => (next ? host.setData(() => next) : void host.reload());

  return (
    <div className="space-y-5">
      <BackLink />
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <Avatar src={h.avatarUrl} name={h.displayName} size={64} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-accent">{h.code}</span>
            {h.active ? <StatusBadge status="active" /> : <Badge tone="warning" dot>Inactive</Badge>}
            <Badge tone={h.shift.onShift ? "accent" : "neutral"} dot={h.shift.onShift} live={h.shift.onShift}>Group {h.group}{h.shift.onShift ? " · on duty" : ""}</Badge>
            <Badge tone="info">Platform host</Badge>
          </div>
          <h1 className="mt-1 truncate font-display text-2xl font-bold text-text">{h.user.username}</h1>
          <p className="text-sm text-text-3">{h.displayName}</p>
        </div>
        <Button variant="ghost" icon={<RefreshCw className="size-4" />} onClick={() => void host.reload()}>Refresh</Button>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "profile", label: "Profile" },
          { value: "room", label: "Room" },
          { value: "players", label: "Joined players", count: h.counts.playersJoined },
          { value: "notifications", label: "Notifications", count: h.counts.unreadNotifications || undefined },
          { value: "matches", label: "Matches", count: h.counts.matchesPlayed },
          { value: "chat", label: "Chat" },
          { value: "activity", label: "Activity" },
          { value: "settings", label: "Settings" },
        ]}
      />

      <div key={tab} className="anim-pop">
        {tab === "overview" && <OverviewTab host={h} onTab={setTab} />}
        {tab === "profile" && <ProfileTab key={profileKey(h)} host={h} onChanged={onChanged} />}
        {tab === "room" && <RoomTab host={h} onChanged={onChanged} />}
        {tab === "players" && <PlayersTab code={h.code} />}
        {tab === "notifications" && <NotificationsTab code={h.code} onChanged={() => onChanged()} />}
        {tab === "matches" && <MatchesTab code={h.code} onChanged={() => onChanged()} />}
        {tab === "chat" && <ChatTab host={h} />}
        {tab === "activity" && <ActivityTab code={h.code} />}
        {tab === "settings" && <SettingsTab key={settingsKey(h)} host={h} onChanged={onChanged} />}
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/super-admin/bot-users" className="inline-flex items-center gap-1.5 text-sm text-text-3 hover:text-text">
      <ArrowLeft className="size-4" /> All bot users
    </Link>
  );
}
