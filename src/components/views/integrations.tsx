"use client";

import { CheckCircle2, CircleDashed } from "lucide-react";

export interface Integrations {
  razorpay: { configured: boolean; keyId: string | null; mode: string | null; webhookConfigured: boolean };
  google: { configured: boolean };
  cloudinary: { configured: boolean };
  email: { configured: boolean; host: string | null };
  redis: { configured: boolean };
  database: { atlas: boolean };
}

/** Read-only integration status. Secrets live in server environment variables and are never shown or editable here. */
export function IntegrationList({ i }: { i: Integrations }) {
  const rows = [
    { name: "Razorpay payments", ok: i.razorpay.configured, detail: i.razorpay.configured ? `${i.razorpay.mode ?? ""} key ${i.razorpay.keyId ?? ""}` : "RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET not set", env: "RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET" },
    { name: "Razorpay webhooks", ok: i.razorpay.webhookConfigured, detail: i.razorpay.webhookConfigured ? "Signature verification active" : "RAZORPAY_WEBHOOK_SECRET not set: payments rely on checkout verification only", env: "RAZORPAY_WEBHOOK_SECRET" },
    { name: "Google sign-in", ok: i.google.configured, detail: i.google.configured ? "Enabled on login & register" : "GOOGLE_CLIENT_ID not set: button hidden", env: "GOOGLE_CLIENT_ID" },
    { name: "Cloudinary uploads", ok: i.cloudinary.configured, detail: i.cloudinary.configured ? "Images stored on Cloudinary" : "Using local disk storage (development only)", env: "CLOUDINARY_*" },
    { name: "Email", ok: i.email.configured, detail: i.email.configured ? `Host ${i.email.host}` : "Emails are logged to the server console", env: "EMAIL_HOST, EMAIL_USER, EMAIL_PASSWORD" },
    { name: "Redis", ok: i.redis.configured, detail: i.redis.configured ? "REDIS_URL configured" : "Not configured (in-memory caches)", env: "REDIS_URL" },
    { name: "MongoDB Atlas", ok: i.database.atlas, detail: i.database.atlas ? "Production database" : "Local / in-memory database", env: "MONGODB_URI" },
  ];
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.name} className="flex items-start gap-3 py-3">
          {r.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" /> : <CircleDashed className="mt-0.5 size-4 shrink-0 text-warning" />}
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-text">{r.name}</div>
            <div className="text-xs text-text-3">{r.detail}</div>
          </div>
          <code className="hidden shrink-0 rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-text-3 sm:block">{r.env}</code>
        </li>
      ))}
    </ul>
  );
}
