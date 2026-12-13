"use client";

import { Camera, DoorOpen, Gamepad2, Info, Power, Save, Users } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { GAMING_PLATFORMS } from "@kickoff/shared";
import { errorMessage, patch, uploadImage } from "@/lib/api";
import { PLATFORM_LABEL, ago, date, until } from "@/lib/format";
import { StatCard } from "@/components/ui/data";
import { ConfirmDialog } from "@/components/ui/feedback";
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, Select, StatusBadge, Textarea, Toggle } from "@/components/ui/primitives";
import type { HostDetail, HostGroup } from "./types";
import { GROUP_RANGE } from "./types";

const PREFIX = "OfficialHost_";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-2.5 text-sm last:border-0">
      <span className="text-text-3">{label}</span>
      <span className="text-right text-text">{children}</span>
    </div>
  );
}

/** Keys that remount the edit forms when the saved values change (not on every live refresh). */
export const profileKey = (h: HostDetail) => [h.user.username, h.displayName, h.bio, h.notes, h.avatarUrl].join("|");
export const settingsKey = (h: HostDetail) => JSON.stringify([h.group, h.autoOpenRoom, h.roomTemplate]);

export function OverviewTab({ host: h, onTab }: { host: HostDetail; onTab: (t: "room" | "players" | "matches") => void }) {
  const r = h.room;
  const joined = r ? Math.max(0, r.participantCount - 1) : 0;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Players joined" value={h.counts.playersJoined} icon={<Users className="size-4" />} tone="accent" />
        <StatCard label="Matches" value={h.counts.matchesPlayed} icon={<Gamepad2 className="size-4" />} />
        <StatCard label="Rooms opened" value={h.counts.roomsOpened} icon={<DoorOpen className="size-4" />} />
        <StatCard label="Unread alerts" value={h.counts.unreadNotifications} tone={h.counts.unreadNotifications ? "warning" : "default"} icon={<Info className="size-4" />} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Account" />
          <div className="mb-3 flex items-center gap-3">
            <Avatar src={h.avatarUrl} name={h.displayName} size={48} />
            <div>
              <div className="font-semibold text-text">{h.user.username}</div>
              <div className="text-xs text-text-3">{h.displayName}</div>
            </div>
          </div>
          <Row label="Account ID"><span className="font-mono">{h.code}</span></Row>
          <Row label="Created">{date(h.createdAt, true)}</Row>
          <Row label="Status">{h.active ? <StatusBadge status="active" /> : <Badge tone="warning" dot>Inactive</Badge>}</Row>
          <Row label="Login">Cannot sign in (operated from this console)</Row>
          <Row label="Last activity">{h.lastActivityAt ? `${ago(h.lastActivityAt)} · ${date(h.lastActivityAt, true)}` : "—"}</Row>
        </Card>
        <Card>
          <CardHeader title="Shift and room" action={<Button size="sm" variant="outline" onClick={() => onTab("room")}>Manage room</Button>} />
          <Row label="Shift group">Group {h.group} <span className="text-text-3">({GROUP_RANGE[h.group]})</span></Row>
          <Row label="Current shift">
            {h.shift.paused ? <Badge tone="warning">Rotation paused (group {h.shift.currentGroup})</Badge>
              : h.shift.onShift ? <Badge tone="accent" dot live>On duty{h.shift.currentEndsAt ? ` · ends ${until(h.shift.currentEndsAt)}` : ""}</Badge>
              : <span>Off duty{h.shift.nextStartAt ? ` · next shift ${until(h.shift.nextStartAt)}` : ""}</span>}
          </Row>
          <Row label="Room status">{r ? <StatusBadge status={r.status} /> : <span className="text-text-3">No active room</span>}</Row>
          <Row label="Current room ID">{r ? <span className="font-mono text-xs">{r._id}</span> : h.lastRoom ? <span className="text-text-3">Last: <span className="font-mono text-xs">{h.lastRoom._id}</span> ({h.lastRoom.status})</span> : "—"}</Row>
          <Row label="Players in room">{r ? `${joined} of ${r.capacity - 1}` : "—"}</Row>
          <Row label="Total matches"><button className="text-accent hover:underline" onClick={() => onTab("matches")}>{h.counts.matchesPlayed}</button></Row>
          <Row label="Auto-open room">{h.autoOpenRoom ? "On during its shift" : "Off"}</Row>
        </Card>
      </div>
    </div>
  );
}

export function ProfileTab({ host: h, onChanged }: { host: HostDetail; onChanged: (h?: HostDetail) => void }) {
  // The page remounts this tab (key) when the saved profile changes, so state starts from the latest values.
  const [f, setF] = useState(() => ({ suffix: h.user.username.startsWith(PREFIX) ? h.user.username.slice(PREFIX.length) : "", displayName: h.displayName, bio: h.bio, notes: h.notes, avatarUrl: h.avatarUrl ?? "" }));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const username = `${PREFIX}${f.suffix}`;
  const suffixOk = /^[A-Za-z0-9_]{1,7}$/.test(f.suffix);
  const valid = suffixOk && f.displayName.trim().length >= 3;

  const save = async () => {
    setBusy(true);
    try {
      const next = await patch<HostDetail>(`/super-admin/hosts/${h.code}/profile`, {
        username: username !== h.user.username ? username : undefined,
        displayName: f.displayName.trim(), bio: f.bio, notes: f.notes, avatarUrl: f.avatarUrl,
      });
      toast.success("Profile saved");
      onChanged(next);
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <Card>
        <CardHeader title="Public profile" subtitle="Players see the username and picture on room cards, always with an “Official” label." />
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar src={f.avatarUrl} name={f.displayName} size={72} />
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setUploading(true);
                try {
                  const r = await uploadImage(file, "avatars");
                  setF((x) => ({ ...x, avatarUrl: r.url }));
                  toast.success("Picture uploaded. Save to apply it.");
                } catch (err) { toast.error(errorMessage(err)); } finally { setUploading(false); }
              }} />
              <Button size="sm" variant="outline" loading={uploading} icon={<Camera className="size-4" />} onClick={() => fileRef.current?.click()}>Change picture</Button>
              {f.avatarUrl && <Button size="sm" variant="ghost" onClick={() => setF({ ...f, avatarUrl: "" })}>Remove</Button>}
            </div>
          </div>
          <Field label="Username" required hint="Host usernames always start with OfficialHost_ so players can tell them apart (up to 7 more characters)." error={f.suffix && !suffixOk ? "Letters, numbers or underscore, 1–7 characters" : undefined}>
            <div className="flex items-center rounded-lg border border-line-strong bg-surface-2 focus-within:border-accent">
              <span className="pl-3 font-mono text-sm text-text-3">{PREFIX}</span>
              <input className="h-10 flex-1 bg-transparent pr-3 font-mono text-sm text-text outline-none" value={f.suffix} maxLength={7} onChange={(e) => setF({ ...f, suffix: e.target.value })} aria-label="Username suffix" />
            </div>
          </Field>
          <Field label="Display name" required><Input value={f.displayName} maxLength={60} onChange={(e) => setF({ ...f, displayName: e.target.value })} /></Field>
          <Field label="Bio"><Textarea rows={3} maxLength={500} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
          <Field label="Internal notes" hint="Only super admins see these."><Textarea rows={3} maxLength={1000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          <div className="flex justify-end"><Button loading={busy} disabled={!valid} icon={<Save className="size-4" />} onClick={save}>Save profile</Button></div>
        </div>
      </Card>
      <div className="space-y-5">
        <StatusCard host={h} onChanged={onChanged} />
        <Card>
          <CardHeader title="Account metadata" />
          <Row label="Account ID"><span className="font-mono">{h.code}</span></Row>
          <Row label="Database ID"><span className="font-mono text-xs">{h._id}</span></Row>
          <Row label="User ID"><span className="font-mono text-xs">{h.user._id}</span></Row>
          <Row label="Classification">Platform host (not a player)</Row>
          <Row label="Sign-in">Disabled: no password, no Google link</Row>
          <Row label="ELO / tournaments">Excluded</Row>
          <Row label="Created">{date(h.createdAt, true)}</Row>
          <Row label="Updated">{date(h.updatedAt, true)}</Row>
        </Card>
      </div>
    </div>
  );
}

function StatusCard({ host: h, onChanged }: { host: HostDetail; onChanged: (h?: HostDetail) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <CardHeader title="Account status" subtitle={h.active ? "Active: it opens rooms during its shift." : `Inactive${h.user.statusReason ? `: ${h.user.statusReason}` : ""}`} />
      <Button variant={h.active ? "danger" : "primary"} icon={<Power className="size-4" />} onClick={() => setOpen(true)}>{h.active ? "Deactivate account" : "Activate account"}</Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={h.active ? `Deactivate ${h.code}?` : `Activate ${h.code}?`}
        description={h.active
          ? "It stops opening rooms. An empty waiting room is closed; a room with a player or a match in progress is left to finish."
          : "It opens rooms again during its group's shift."}
        confirmLabel={h.active ? "Deactivate" : "Activate"}
        danger={h.active}
        requireReason={h.active}
        reasonLabel="Reason"
        onConfirm={async (reason) => {
          try {
            const next = await patch<HostDetail>(`/super-admin/hosts/${h.code}/status`, { active: !h.active, reason: reason || undefined });
            toast.success(h.active ? "Account deactivated" : "Account activated");
            onChanged(next);
          } catch (err) { toast.error(errorMessage(err)); throw err; }
        }}
      />
    </Card>
  );
}

export function SettingsTab({ host: h, onChanged }: { host: HostDetail; onChanged: (h?: HostDetail) => void }) {
  const init = () => ({
    group: h.group, autoOpenRoom: h.autoOpenRoom, roomTitle: h.roomTemplate.title ?? "", platform: h.roomTemplate.platform,
    roomDescription: h.roomTemplate.description ?? "", roomRequirements: h.roomTemplate.requirements ?? "",
  });
  // Remounted by the page (key) when saved settings change.
  const [f, setF] = useState(init);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(f) !== JSON.stringify(init());

  const save = async () => {
    setBusy(true);
    try {
      const next = await patch<HostDetail>(`/super-admin/hosts/${h.code}/settings`, f);
      toast.success("Settings saved");
      onChanged(next);
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <Card>
        <CardHeader title="Shift and room availability" subtitle="Changes apply to the next room this account opens. Every change is written to the audit log." />
        <div className="space-y-4">
          <Field label="Shift group" hint="The group decides which 8-hour shift this account works.">
            <Select value={f.group} onChange={(e) => setF({ ...f, group: e.target.value as HostGroup })}>
              {(["A", "B", "C"] as const).map((g) => <option key={g} value={g}>Group {g} (default {GROUP_RANGE[g]})</option>)}
            </Select>
          </Field>
          <div className="flex items-center justify-between rounded-lg bg-surface-2 px-4 py-3">
            <div>
              <div className="text-sm font-medium text-text">Open a room automatically</div>
              <div className="text-xs text-text-3">While its group is on duty, the scheduler keeps one room open (checked every minute).</div>
            </div>
            <Toggle checked={f.autoOpenRoom} onChange={(v) => setF({ ...f, autoOpenRoom: v })} label="Open a room automatically" />
          </div>
          <Field label="Room title" hint={`Empty uses “Official room · ${h.code}”.`}><Input value={f.roomTitle} maxLength={80} onChange={(e) => setF({ ...f, roomTitle: e.target.value })} /></Field>
          <Field label="Platform">
            <Select value={f.platform} onChange={(e) => setF({ ...f, platform: e.target.value })}>
              {GAMING_PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p] ?? p}</option>)}
            </Select>
          </Field>
          <Field label="Room description"><Textarea rows={3} maxLength={500} value={f.roomDescription} onChange={(e) => setF({ ...f, roomDescription: e.target.value })} /></Field>
          <Field label="Requirements"><Input value={f.roomRequirements} maxLength={200} onChange={(e) => setF({ ...f, roomRequirements: e.target.value })} /></Field>
          <div className="flex justify-end gap-2">
            {dirty && <Button variant="ghost" onClick={() => setF(init())}>Reset</Button>}
            <Button loading={busy} disabled={!dirty} icon={<Save className="size-4" />} onClick={save}>Save settings</Button>
          </div>
        </div>
      </Card>
      <div className="space-y-5">
        <StatusCard host={h} onChanged={onChanged} />
        <Card>
          <CardHeader title="Configuration" subtitle="Fixed rules for platform host rooms." />
          <Row label="Match type">Friendly (casual, never ELO)</Row>
          <Row label="Visibility">Public, labelled “Official”</Row>
          <Row label="Rooms at a time">One</Row>
          <Row label="Empty room closes">After the platform “room open time”</Row>
          <Row label="Room limits">Same platform limits as players</Row>
        </Card>
      </div>
    </div>
  );
}
