"use client";

import { AdminPermission } from "@kickoff/shared";
import { PERMISSION_LABEL } from "@/lib/format";
import { Checkbox } from "@/components/ui/primitives";

export const ALL_PERMISSIONS = Object.values(AdminPermission) as string[];

export const PERMISSION_HELP: Record<string, string> = {
  "users.manage": "Search players, view history, suspend and ban",
  "organizers.manage": "Approve organizer applications, revoke access",
  "tournaments.manage": "Approve, feature and cancel tournaments",
  "rooms.monitor": "View all rooms, close abusive rooms",
  "disputes.resolve": "Review evidence and resolve disputed results",
  "community.moderate": "Handle reports, hide and delete posts",
  "transactions.view": "View payment transactions",
  "refunds.manage": "Approve and reject refunds",
  "prizes.manage": "Approve prizes and record payouts",
  "analytics.view": "View growth analytics",
};

export function PermissionPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {ALL_PERMISSIONS.map((p) => (
        <div key={p} className="rounded-lg border border-line p-2.5">
          <Checkbox
            checked={value.includes(p)}
            onChange={(on) => onChange(on ? [...value, p] : value.filter((x) => x !== p))}
            label={<span><span className="block text-sm text-text">{PERMISSION_LABEL[p] ?? p}</span><span className="block text-xs text-text-3">{PERMISSION_HELP[p]}</span></span>}
          />
        </div>
      ))}
    </div>
  );
}
