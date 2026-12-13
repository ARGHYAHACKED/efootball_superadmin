"use client";

import { Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { errorMessage, patch } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { PageHeader } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Button, Card, CardHeader, Field, Input, Skeleton, Textarea, Toggle } from "@/components/ui/primitives";
import type { Integrations } from "@/components/views/integrations";

export interface PlatformSettings {
  platformName: string;
  commissionPercent: number;
  paymentsEnabled: boolean;
  registrationsEnabled: boolean;
  tournamentApprovalRequired: boolean;
  maintenanceMode: boolean;
  maintenanceMessage?: string;
  eloKFactor: number;
  resultConfirmationHours: number;
  maxOpenRoomsPerUser: number;
  roomOpenHours: number;
  supportEmail?: string;
  updatedAt?: string;
}

const EDITABLE = ["platformName", "paymentsEnabled", "registrationsEnabled", "tournamentApprovalRequired", "maintenanceMode", "maintenanceMessage", "eloKFactor", "resultConfirmationHours", "maxOpenRoomsPerUser", "roomOpenHours", "supportEmail"] as const;

function ToggleRow({ title, desc, checked, onChange }: { title: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-3 last:border-0">
      <div><div className="text-sm font-medium text-text">{title}</div><div className="text-xs text-text-3">{desc}</div></div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

export default function SettingsPage() {
  const s = useApi<{ settings: PlatformSettings; integrations: Integrations }>("/settings");
  const [f, setF] = useState<PlatformSettings | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (s.data) setF(s.data.settings); }, [s.data]);

  if (s.error && !s.data) return <ErrorState error={s.error} onRetry={s.reload} />;
  if (!f || !s.data) return <Skeleton className="h-96" />;

  const orig = s.data.settings;
  const changes: Record<string, unknown> = {};
  for (const k of EDITABLE) if ((f[k] ?? "") !== (orig[k] ?? "")) changes[k] = f[k];
  if (changes.supportEmail === "") delete changes.supportEmail;
  const intOk = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;
  const errors = {
    platformName: f.platformName.trim().length < 2 ? "Required" : undefined,
    eloKFactor: intOk(f.eloKFactor, 8, 64) ? undefined : "Whole number 8–64",
    resultConfirmationHours: intOk(f.resultConfirmationHours, 1, 168) ? undefined : "Whole number 1–168",
    maxOpenRoomsPerUser: intOk(f.maxOpenRoomsPerUser, 1, 10) ? undefined : "Whole number 1–10",
    roomOpenHours: intOk(f.roomOpenHours, 1, 48) ? undefined : "Whole number 1–48",
    supportEmail: f.supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.supportEmail) ? "Invalid email" : undefined,
  };
  const invalid = Object.values(errors).some(Boolean);
  const dirty = Object.keys(changes).length > 0;
  const num = (k: "eloKFactor" | "resultConfirmationHours" | "maxOpenRoomsPerUser" | "roomOpenHours") => ({
    type: "number", value: Number.isNaN(f[k]) ? "" : f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.valueAsNumber }),
  });

  return (
    <div className="space-y-5">
      <PageHeader title="Platform settings" subtitle="Changes apply immediately and are recorded in the audit log. Commission is managed under Commissions."
        actions={<><Button variant="ghost" disabled={!dirty || busy} onClick={() => setF(orig)}>Discard</Button><Button icon={<Save className="size-4" />} loading={busy} disabled={!dirty || invalid} onClick={async () => {
          setBusy(true);
          try { await patch("/settings", changes); toast.success("Settings saved"); await s.reload(); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
        }}>Save changes</Button></>} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="General" />
          <div className="mt-3 space-y-3">
            <Field label="Platform name" error={errors.platformName}><Input value={f.platformName} maxLength={60} onChange={(e) => setF({ ...f, platformName: e.target.value })} /></Field>
            <Field label="Support email" error={errors.supportEmail} hint="Shown as the Contact support link in the site footer"><Input type="email" value={f.supportEmail ?? ""} onChange={(e) => setF({ ...f, supportEmail: e.target.value })} /></Field>
          </div>
        </Card>
        <Card>
          <CardHeader title="Features" />
          <div className="mt-1">
            <ToggleRow title="New registrations" desc="Allow new accounts to sign up" checked={f.registrationsEnabled} onChange={(v) => setF({ ...f, registrationsEnabled: v })} />
            <ToggleRow title="Paid entry fees" desc="Allow paid tournaments and Razorpay checkout. Requires Razorpay keys." checked={f.paymentsEnabled} onChange={(v) => setF({ ...f, paymentsEnabled: v })} />
            <ToggleRow title="Tournament approval" desc="New tournaments need admin review before going live" checked={f.tournamentApprovalRequired} onChange={(v) => setF({ ...f, tournamentApprovalRequired: v })} />
          </div>
          {f.paymentsEnabled && !s.data.integrations.razorpay.configured && <p className="mt-2 text-xs text-warning">Razorpay is not configured on the server, so checkout will be unavailable until keys are added.</p>}
        </Card>
        <Card>
          <CardHeader title="Competition rules" />
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field label="ELO K-factor" error={errors.eloKFactor} hint="Rating swing per ranked match"><Input {...num("eloKFactor")} min={8} max={64} /></Field>
            <Field label="Confirm window (hours)" error={errors.resultConfirmationHours} hint="Before a result auto-confirms"><Input {...num("resultConfirmationHours")} min={1} max={168} /></Field>
            <Field label="Open rooms per user" error={errors.maxOpenRoomsPerUser}><Input {...num("maxOpenRoomsPerUser")} min={1} max={10} /></Field>
            <Field label="Room open time (hours)" error={errors.roomOpenHours} hint="Rooms nobody joins close after this"><Input {...num("roomOpenHours")} min={1} max={48} /></Field>
          </div>
          {s.data.integrations.email && !s.data.integrations.email.configured && <p className="mt-3 text-xs text-warning">Email is not set up on the server (EMAIL_HOST, EMAIL_USER, EMAIL_PASSWORD, EMAIL_FROM in Render), so &quot;someone joined your room&quot; emails are not sent yet. In-app notifications still work.</p>}
        </Card>
        <Card>
          <CardHeader title="Maintenance" />
          <ToggleRow title="Maintenance mode" desc="Non-staff users see the maintenance message and cannot make changes" checked={f.maintenanceMode} onChange={(v) => setF({ ...f, maintenanceMode: v })} />
          <Field label="Maintenance message" className="mt-3"><Textarea rows={3} maxLength={300} value={f.maintenanceMessage ?? ""} onChange={(e) => setF({ ...f, maintenanceMessage: e.target.value })} /></Field>
        </Card>
      </div>
    </div>
  );
}
