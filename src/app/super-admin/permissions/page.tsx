"use client";

import { Check, Minus } from "lucide-react";
import { PERMISSION_LABEL } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { PageHeader } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { ButtonLink, Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { PERMISSION_HELP } from "@/components/domain/permission-picker";

interface Admin { _id: string; username: string; role: string; permissions: string[] }

const ROLES = [
  { role: "Player", desc: "Plays matches, joins rooms and tournaments, posts in the community, pays entry fees." },
  { role: "Organizer", desc: "Everything a player can do, plus creating and running their own tournaments (after approval)." },
  { role: "Admin", desc: "Staff with only the specific permissions granted below. Cannot act on equal or higher accounts." },
  { role: "Super Admin", desc: "Full access: admins, permissions, platform settings, financials, audit logs and system health." },
];

export default function PermissionsPage() {
  const perms = useApi<{ permissions: string[] }>("/super-admin/permissions");
  const admins = useApi<Admin[]>("/super-admin/admins");
  if (perms.error && !perms.data) return <ErrorState error={perms.error} onRetry={perms.reload} />;
  const staff = (admins.data ?? []).filter((a) => a.role === "admin");

  return (
    <div className="space-y-5">
      <PageHeader title="Roles & permissions" subtitle="Roles are hierarchical. Admin capabilities are granted per permission and enforced by the API on every request." actions={<ButtonLink href="/super-admin/admins">Edit admin permissions</ButtonLink>} />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {ROLES.map((r) => <Card key={r.role}><div className="font-semibold text-text">{r.role}</div><p className="mt-1.5 text-sm text-text-3">{r.desc}</p></Card>)}
      </div>
      <Card padded={false}>
        <div className="p-4 pb-2"><CardHeader title="Permission matrix" subtitle="Which admin holds which permission" /></div>
        {!perms.data || !admins.data ? <div className="p-4"><Skeleton className="h-64" /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-line bg-surface-2/60">
                  <th className="px-4 py-2.5 text-left label-caps">Permission</th>
                  {staff.map((a) => <th key={a._id} className="px-3 py-2.5 text-center label-caps">{a.username}</th>)}
                </tr>
              </thead>
              <tbody>
                {perms.data.permissions.map((p) => (
                  <tr key={p} className="border-b border-line last:border-0">
                    <td className="px-4 py-2.5"><div className="text-text">{PERMISSION_LABEL[p] ?? p}</div><div className="text-xs text-text-3">{PERMISSION_HELP[p]}</div></td>
                    {staff.map((a) => (
                      <td key={a._id} className="px-3 py-2.5 text-center">
                        {a.permissions.includes(p) ? <Check className="mx-auto size-4 text-accent" aria-label="Granted" /> : <Minus className="mx-auto size-4 text-text-3" aria-label="Not granted" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {staff.length === 0 && <p className="px-4 py-6 text-sm text-text-3">No admins yet. Add one from the Admins page.</p>}
          </div>
        )}
      </Card>
    </div>
  );
}
