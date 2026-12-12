"use client";

import { BadgeCheck, LogOut, Mail, Monitor, ShieldAlert, Trophy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { errorMessage, post, del } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ago, date } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { PageHeader } from "@/components/ui/data";
import { ConfirmDialog } from "@/components/ui/feedback";
import { Badge, Button, ButtonLink, Card, CardHeader, Field, Input, Skeleton, StatusBadge, Textarea } from "@/components/ui/primitives";

const PW = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

function PasswordCard() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const err = next && !PW.test(next) ? "8+ characters with a letter and a number" : confirm && next !== confirm ? "Passwords don't match" : undefined;
  return (
    <Card>
      <CardHeader title="Change password" subtitle="Other devices are signed out when you change it." />
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault();
        if (err || !next) return;
        setBusy(true);
        try {
          await post("/auth/change-password", { currentPassword: cur || undefined, newPassword: next });
          toast.success("Password changed");
          setCur(""); setNext(""); setConfirm("");
        } catch (e2) { toast.error(errorMessage(e2)); } finally { setBusy(false); }
      }}>
        <Field label="Current password" hint="Leave empty if you signed up with Google and never set one."><Input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="New password"><Input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></Field>
          <Field label="Confirm new password" error={err}><Input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        </div>
        <Button type="submit" loading={busy} disabled={!next || !!err}>Update password</Button>
      </form>
    </Card>
  );
}

interface Session { id: string; userAgent?: string; ip?: string; createdAt: string; lastUsedAt: string; current: boolean }

function SessionsCard() {
  const { logout } = useAuth();
  const sessions = useApi<Session[]>("/auth/sessions");
  const [all, setAll] = useState(false);
  const device = (ua = "") => /mobile|android|iphone/i.test(ua) ? "Mobile browser" : /windows/i.test(ua) ? "Windows" : /mac os/i.test(ua) ? "macOS" : /linux/i.test(ua) ? "Linux" : ua ? ua.slice(0, 40) : "Unknown device";
  return (
    <Card>
      <CardHeader title="Active sessions" subtitle="Devices signed in to your account." action={<Button size="sm" variant="danger" icon={<LogOut className="size-3.5" />} onClick={() => setAll(true)}>Sign out everywhere</Button>} />
      {!sessions.data ? <Skeleton className="h-24" /> : (
        <ul className="space-y-2">
          {sessions.data.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-lg bg-surface-2 px-3 py-2.5">
              <Monitor className="size-4 text-text-3" />
              <div className="min-w-0 flex-1">
                <div className="text-sm text-text">{device(s.userAgent)} {s.current && <Badge tone="accent" className="ml-1">This device</Badge>}</div>
                <div className="text-xs text-text-3">{s.ip ?? "—"} · signed in {date(s.createdAt)} · active {ago(s.lastUsedAt)}</div>
              </div>
              {!s.current && <Button size="sm" variant="ghost" onClick={async () => {
                try { await del(`/auth/sessions/${s.id}`); toast.success("Session revoked"); void sessions.reload(); } catch (e) { toast.error(errorMessage(e)); }
              }}>Revoke</Button>}
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={all} onClose={() => setAll(false)} title="Sign out of all devices?" description="You'll need to sign in again everywhere, including here." confirmLabel="Sign out everywhere" danger
        onConfirm={async () => { try { await post("/auth/logout-all"); } finally { await logout(); } }} />
    </Card>
  );
}

interface Application { _id: string; organizationName: string; status: string; reviewNote?: string; createdAt: string; reviewedAt?: string }

function OrganizerCard() {
  const { user } = useAuth();
  const app = useApi<Application | null>(user?.role === "player" ? "/organizer/applications/mine" : null);
  const [form, setForm] = useState({ organizationName: "", experience: "", socialLinks: "", contactPhone: "" });
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  if (user.role !== "player") {
    return (
      <Card>
        <CardHeader title="Organizer access" icon={<Trophy className="size-4" />} />
        <p className="text-sm text-text-2">Your account has {user.role.replace("_", " ")} access.</p>
        <ButtonLink href="/organizer/dashboard" variant="outline" size="sm" className="mt-3">Open organizer dashboard</ButtonLink>
      </Card>
    );
  }
  const errors = {
    organizationName: form.organizationName && form.organizationName.trim().length < 2 ? "At least 2 characters" : undefined,
    experience: form.experience && form.experience.trim().length < 20 ? "Tell us a bit more (20+ characters)" : undefined,
    contactPhone: form.contactPhone && !/^[6-9]\d{9}$/.test(form.contactPhone) ? "Enter a valid 10-digit Indian mobile number" : undefined,
  };
  const valid = form.organizationName.trim().length >= 2 && form.experience.trim().length >= 20 && /^[6-9]\d{9}$/.test(form.contactPhone);
  const pending = app.data?.status === "pending";
  return (
    <Card>
      <div id="organizer" />
      <CardHeader title="Become an organizer" subtitle="Run tournaments on KickOff Arena. Applications are reviewed by the platform team." icon={<Trophy className="size-4" />} />
      {app.loading && !app.data ? <Skeleton className="h-20" /> : app.data && (pending || app.data.status === "rejected") ? (
        <div className="mb-4 rounded-lg bg-surface-2 p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-text">{app.data.organizationName}</span>
            <StatusBadge status={app.data.status} />
          </div>
          <p className="mt-1 text-xs text-text-3">Submitted {date(app.data.createdAt)}{app.data.reviewNote ? ` · ${app.data.reviewNote}` : ""}</p>
        </div>
      ) : null}
      {!pending && (
        <form className="space-y-3" onSubmit={async (e) => {
          e.preventDefault();
          if (!valid) return;
          setBusy(true);
          try {
            await post("/organizer/applications", { ...form, socialLinks: form.socialLinks || undefined });
            toast.success("Application submitted. We'll notify you once it's reviewed.");
            void app.reload();
          } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
        }}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Organization / community name" required error={errors.organizationName}><Input value={form.organizationName} maxLength={100} onChange={(e) => setForm({ ...form, organizationName: e.target.value })} /></Field>
            <Field label="Contact mobile" required error={errors.contactPhone}><Input inputMode="numeric" maxLength={10} value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value.replace(/\D/g, "") })} /></Field>
          </div>
          <Field label="Experience running tournaments" required error={errors.experience}><Textarea rows={3} maxLength={2000} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="Events you've run, community size, formats…" /></Field>
          <Field label="Social / community links"><Input maxLength={300} value={form.socialLinks} onChange={(e) => setForm({ ...form, socialLinks: e.target.value })} placeholder="Discord, Instagram, YouTube…" /></Field>
          <Button type="submit" loading={busy} disabled={!valid}>{app.data?.status === "rejected" ? "Apply again" : "Submit application"}</Button>
        </form>
      )}
    </Card>
  );
}

/** Account security screen shared by every workspace. Organizer applications are offered only to players. */
export function AccountSettings({ showOrganizer = false }: { showOrganizer?: boolean }) {
  const { user } = useAuth();
  const [sending, setSending] = useState(false);
  if (!user) return null;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Settings" subtitle="Account security and access." />
      <Card>
        <CardHeader title="Account" icon={<Mail className="size-4" />} />
        <dl className="space-y-2.5 text-sm">
          <div className="flex justify-between"><dt className="text-text-3">Username</dt><dd className="text-text">{user.username}</dd></div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-text-3">Email</dt>
            <dd className="flex items-center gap-2 text-text">
              {user.email}
              {user.emailVerified ? <Badge tone="success"><BadgeCheck className="size-3" />Verified</Badge> : <Badge tone="warning">Unverified</Badge>}
            </dd>
          </div>
          <div className="flex justify-between"><dt className="text-text-3">Role</dt><dd className="capitalize text-text">{user.role.replace("_", " ")}</dd></div>
        </dl>
        {!user.emailVerified && (
          <div className="mt-4 flex flex-col gap-2 rounded-lg bg-warning-soft p-3 sm:flex-row sm:items-center">
            <ShieldAlert className="size-4 shrink-0 text-warning" />
            <p className="flex-1 text-sm text-text-2">Verify your email to secure your account and receive tournament updates.</p>
            <Button size="sm" variant="outline" loading={sending} onClick={async () => {
              setSending(true);
              try { await post("/auth/resend-verification"); toast.success("Verification email sent"); } catch (e) { toast.error(errorMessage(e)); } finally { setSending(false); }
            }}>Resend email</Button>
          </div>
        )}
      </Card>
      <PasswordCard />
      <SessionsCard />
      {showOrganizer && <OrganizerCard />}
    </div>
  );
}
