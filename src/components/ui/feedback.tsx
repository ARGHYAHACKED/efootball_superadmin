"use client";

import clsx from "clsx";
import { AlertTriangle, Inbox, RefreshCw, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button, Skeleton, Textarea, Field } from "./primitives";
import { errorMessage } from "@/lib/api";

export function EmptyState({ icon, title, description, action, compact }: { icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={clsx("anim-rise flex flex-col items-center justify-center text-center", compact ? "py-8" : "py-14")}>
      <div className="float-y mb-3 flex size-11 items-center justify-center rounded-xl border border-line-strong bg-surface-2 text-text-3">{icon ?? <Inbox className="size-5" />}</div>
      <p className="font-medium text-text">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-text-3">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  return (
    <div className={clsx("flex flex-col items-center justify-center text-center", compact ? "py-8" : "py-14")} role="alert">
      <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-danger/30 bg-danger-soft text-danger">
        <AlertTriangle className="size-5" />
      </div>
      <p className="font-medium text-text">Couldn&apos;t load this</p>
      <p className="mt-1 max-w-sm text-sm text-text-3">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" icon={<RefreshCw className="size-3.5" />} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Standard loading / error / empty switch for a data block. */
export function DataState<T>({
  loading, error, data, empty, onRetry, skeleton, children,
}: {
  loading: boolean; error?: unknown; data: T | undefined; empty?: (d: T) => boolean; onRetry?: () => void;
  skeleton?: ReactNode; children: (d: T) => ReactNode;
} & { emptyState?: ReactNode }) {
  if (error && !data) return <ErrorState error={error} onRetry={onRetry} compact />;
  if (loading && !data) return <>{skeleton ?? <ListSkeleton />}</>;
  if (!data) return null;
  return <>{children(data)}</>;
}

export function ListSkeleton({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div className={clsx("space-y-3", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, description, children, footer, size = "md" }: {
  open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children?: ReactNode; footer?: ReactNode; size?: "sm" | "md" | "lg";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
      <div className="modal-backdrop absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        className={clsx(
          "modal-panel relative w-full card shadow-2xl outline-none max-h-[90vh] flex flex-col rounded-b-none sm:rounded-b-[var(--radius)]",
          size === "sm" ? "sm:max-w-md" : size === "lg" ? "sm:max-w-3xl" : "sm:max-w-xl",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-semibold text-text">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-text-3">{description}</p>}
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-text-3 hover:bg-surface-2 hover:text-text" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        {children && <div className="overflow-y-auto px-5 py-4">{children}</div>}
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Confirmation dialog, optionally requiring a reason (for moderation and financial actions). */
export function ConfirmDialog({
  open, onClose, onConfirm, title, description, confirmLabel = "Confirm", danger, requireReason, reasonLabel = "Reason", children,
}: {
  open: boolean; onClose: () => void; onConfirm: (reason: string) => Promise<unknown> | void; title: string; description?: ReactNode;
  confirmLabel?: string; danger?: boolean; requireReason?: boolean; reasonLabel?: string; children?: ReactNode;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const tooShort = requireReason && reason.trim().length < 5;
  useEffect(() => {
    if (open) setReason("");
  }, [open]);
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button
            variant={danger ? "danger" : "primary"}
            loading={busy}
            disabled={tooShort}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm(reason.trim());
                onClose();
              } catch {
                /* the caller reports the error (toast); keep the dialog open so the user can retry */
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
      {requireReason && (
        <Field label={reasonLabel} required hint="At least 5 characters. This is recorded in the audit log.">
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} autoFocus />
        </Field>
      )}
    </Modal>
  );
}
