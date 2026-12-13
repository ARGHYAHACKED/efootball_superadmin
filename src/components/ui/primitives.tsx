"use client";

import clsx from "clsx";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { initials } from "@/lib/format";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:bg-accent-strong font-semibold",
  secondary: "bg-surface-3 text-text hover:bg-line-strong border border-line-strong",
  outline: "border border-line-strong text-text hover:border-accent hover:text-accent",
  ghost: "text-text-2 hover:text-text hover:bg-surface-2",
  danger: "bg-danger-soft text-danger border border-danger/30 hover:bg-danger hover:text-white",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-[15px] gap-2",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, icon, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={clsx(
        "btn-fx inline-flex items-center justify-center rounded-lg whitespace-nowrap select-none", variant === "primary" && "btn-shine",
        "disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  );
});

export function ButtonLink({ href, variant = "primary", size = "md", icon, className, children }: { href: string; variant?: Variant; size?: Size; icon?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={clsx("btn-fx inline-flex items-center justify-center rounded-lg whitespace-nowrap", variant === "primary" && "btn-shine", variants[variant], sizes[size], className)}>
      {icon}
      {children}
    </Link>
  );
}

const fieldBase =
  "w-full rounded-lg bg-surface-2 border border-line-strong text-text placeholder:text-text-3 text-sm transition-colors focus:border-accent focus:outline-none disabled:opacity-60";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; leading?: ReactNode }>(function Input(
  { className, invalid, leading, ...rest },
  ref,
) {
  return (
    <div className="relative">
      {leading && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-3">{leading}</span>}
      <input ref={ref} className={clsx(fieldBase, "h-10 px-3", leading && "pl-9", invalid && "border-danger", className)} aria-invalid={invalid || undefined} {...rest} />
    </div>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(function Textarea(
  { className, invalid, rows = 4, ...rest },
  ref,
) {
  return <textarea ref={ref} rows={rows} className={clsx(fieldBase, "px-3 py-2.5 resize-y", invalid && "border-danger", className)} aria-invalid={invalid || undefined} {...rest} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(function Select(
  { className, invalid, children, ...rest },
  ref,
) {
  return (
    <select ref={ref} className={clsx(fieldBase, "h-10 px-3 pr-8 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 fill=%22none%22 stroke=%22%237d8782%22 stroke-width=%222%22><path d=%22M2 4l4 4 4-4%22/></svg>')] bg-no-repeat bg-[right_12px_center]", invalid && "border-danger", className)} {...rest}>
      {children}
    </select>
  );
});

export function Field({ label, error, hint, required, children, className, htmlFor }: { label?: string; error?: string; hint?: ReactNode; required?: boolean; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={clsx("space-y-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-[13px] font-medium text-text-2">
          {label}
          {required && <span className="text-accent"> *</span>}
        </label>
      )}
      {children}
      {error ? <p className="text-xs text-danger" role="alert">{error}</p> : hint ? <p className="text-xs text-text-3">{hint}</p> : null}
    </div>
  );
}

export function Checkbox({ label, checked, onChange, disabled }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={clsx("flex items-center gap-2.5 text-sm text-text-2 cursor-pointer select-none", disabled && "opacity-50")}>
      <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={clsx("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50", checked ? "bg-accent" : "bg-line-strong")}
    >
      <span className={clsx("absolute top-0.5 size-5 rounded-full bg-white transition-transform", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
    </button>
  );
}

type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";
const tones: Record<Tone, string> = {
  neutral: "bg-surface-3 text-text-2 border-line-strong",
  accent: "bg-accent-soft text-accent border-accent/25",
  success: "bg-accent-soft text-accent border-accent/25",
  warning: "bg-warning-soft text-warning border-warning/25",
  danger: "bg-danger-soft text-danger border-danger/25",
  info: "bg-info-soft text-info border-info/25",
};

export function Badge({ tone = "neutral", children, className, dot, live }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean; live?: boolean }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap", tones[tone], className)}>
      {dot && <span className={clsx("relative size-1.5 rounded-full bg-current", live && "live-dot")} />}
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  open: "success", full: "warning", in_progress: "info", completed: "neutral", cancelled: "danger",
  confirmed: "success", pending_confirmation: "warning", disputed: "danger", rejected: "danger", awaiting_result: "info", scheduled: "neutral",
  draft: "neutral", pending_approval: "warning", upcoming: "info", registration_open: "success", registration_closed: "warning", ongoing: "info",
  pending_payment: "warning", refunded: "neutral", created: "neutral", paid: "success", failed: "danger", partially_refunded: "warning",
  requested: "warning", approved: "info", processed: "success", active: "success", suspended: "warning", banned: "danger",
  pending: "warning", actioned: "success", dismissed: "neutral", answered: "info", resolved: "success", closed: "neutral",
};

const LIVE_STATUSES = new Set(["open", "in_progress", "ongoing", "registration_open", "awaiting_result", "pending_confirmation", "disputed", "pending_approval", "requested", "pending"]);

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <Badge tone={STATUS_TONE[status] ?? "neutral"} dot live={LIVE_STATUSES.has(status)}>
      {label ?? status.replace(/_/g, " ")}
    </Badge>
  );
}

export function Avatar({ src, name, size = 36, className }: { src?: string | null; name?: string; size?: number; className?: string }) {
  return (
    <span
      className={clsx("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-3 border border-line-strong font-semibold text-accent", className)}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36) }}
      aria-hidden={!name}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name ?? ""} className="size-full object-cover" loading="lazy" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

export function Card({ children, className, padded = true }: { children: ReactNode; className?: string; padded?: boolean }) {
  return <div className={clsx("card", padded && "p-5", className)}>{children}</div>;
}

export function CardHeader({ title, subtitle, action, icon }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && <span className="text-accent">{icon}</span>}
        <div className="min-w-0">
          <h3 className="font-semibold text-text truncate">{title}</h3>
          {subtitle && <p className="text-xs text-text-3 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={clsx("relative overflow-hidden rounded-md bg-surface-2", className)}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/[0.04] to-transparent" />
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx("animate-spin text-accent", className ?? "size-5")} />;
}

export function Divider({ className }: { className?: string }) {
  return <hr className={clsx("border-line", className)} />;
}
