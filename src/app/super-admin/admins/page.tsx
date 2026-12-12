"use client";

import { ShieldCheck, UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { errorMessage, patch, post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PERMISSION_LABEL, ago } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { DataTable, PageHeader, SegmentedControl, type Column } from "@/components/ui/data";
import { ConfirmDialog, Modal } from "@/components/ui/feedback";
import { Badge, Button, Field, Input, StatusBadge } from "@/components/ui/primitives";
import { ALL_PERMISSIONS, PermissionPicker } from "@/components/domain/permission-picker";

interface Admin { _id: string; email: string; username: string; role: "admin" | "super_admin"; permissions: string[]; status: string; lastLoginAt?: string; createdAt: string }

function CreateAdmin({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [f, setF] = useState({ existingUsername: "", email: "", username: "", password: "" });
  const [perms, setPerms] = useState<string[]>(["users.manage", "disputes.resolve", "community.moderate"]);
  const [busy, setBusy] = useState(false);
  const valid = perms.length > 0 && (mode === "existing"
    ? /^[a-zA-Z0-9_]{3,20}$/.test(f.existingUsername)
    : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) && /^[a-zA-Z0-9_]{3,20}$/.test(f.username) && /^(?=.*[A-Za-z])(?=.*\d).{10,72}$/.test(f.password));
  return (
    <Modal open={open} onClose={onClose} title="Add an admin" description="Admins only get the permissions you tick. Every admin action is audited." size="lg"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={!valid} onClick={async () => {
        setBusy(true);
        try {
          await post("/super-admin/admins", mode === "existing" ? { existingUsername: f.existingUsername, permissions: perms } : { email: f.email, username: f.username, password: f.password, permissions: perms });
          toast.success("Admin added");
          setF({ existingUsername: "", email: "", username: "", password: "" });
          onDone();
          onClose();
        } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
      }}>Create admin</Button></>}>
      <div className="space-y-4">
        <SegmentedControl options={[{ value: "existing", label: "Promote existing user" }, { value: "new", label: "Create new account" }]} value={mode} onChange={setMode} />
        {mode === "existing" ? (
          <Field label="Username" hint="The user keeps their account and gains admin access."><Input value={f.existingUsername} onChange={(e) => setF({ ...f, existingUsername: e.target.value.trim() })} /></Field>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Username"><Input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></Field>
            <Field label="Temporary password" hint="10+ chars, letters & numbers"><Input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          </div>
        )}
        <div><div className="mb-2 text-[13px] font-medium text-text-2">Permissions</div><PermissionPicker value={perms} onChange={setPerms} /></div>
      </div>
    </Modal>
  );
}

export default function AdminsPage() {
  const { user } = useAuth();
  const admins = useApi<Admin[]>("/super-admin/admins");
  const [create, setCreate] = useState(false);
  const [edit, setEdit] = useState<Admin | null>(null);
  const [perms, setPerms] = useState<string[]>([]);
  const [demote, setDemote] = useState<Admin | null>(null);
  const [busy, setBusy] = useState(false);

  const columns: Column<Admin>[] = [
    { key: "u", header: "Admin", cell: (a) => <span><span className="block font-medium text-text">{a.username}{a._id === user?.id && <span className="ml-1 text-xs text-text-3">(you)</span>}</span><span className="block text-xs text-text-3">{a.email}</span></span> },
    { key: "r", header: "Role", cell: (a) => <Badge tone={a.role === "super_admin" ? "accent" : "info"}>{a.role.replace("_", " ")}</Badge> },
    { key: "p", header: "Permissions", cell: (a) => a.role === "super_admin" ? <span className="text-xs text-text-3">All permissions</span> : (
      <span className="flex max-w-md flex-wrap gap-1">{a.permissions.length ? a.permissions.map((p) => <Badge key={p}>{PERMISSION_LABEL[p] ?? p}</Badge>) : <span className="text-xs text-warning">None</span>}</span>
    ) },
    { key: "s", header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
    { key: "l", header: "Last login", hideOnMobile: true, cell: (a) => (a.lastLoginAt ? ago(a.lastLoginAt) : "Never") },
    {
      key: "x", header: "", cell: (a) => a.role === "admin" ? (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={<ShieldCheck className="size-4" />} onClick={() => { setEdit(a); setPerms(a.permissions); }}>Permissions</Button>
          <Button size="sm" variant="ghost" icon={<UserMinus className="size-4" />} aria-label={`Demote ${a.username}`} onClick={() => setDemote(a)} />
        </div>
      ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Admins" subtitle="Grant least-privilege access to your moderation and finance team." actions={<Button icon={<UserPlus className="size-4" />} onClick={() => setCreate(true)}>Add admin</Button>} />
      <DataTable data={admins.data} loading={admins.loading} error={admins.error} onRetry={admins.reload} columns={columns} rowKey={(a) => a._id} empty={{ title: "No admins" }} />
      <CreateAdmin open={create} onClose={() => setCreate(false)} onDone={admins.reload} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title={`Permissions · ${edit?.username}`} size="lg"
        footer={<><Button variant="ghost" onClick={() => setPerms(perms.length === ALL_PERMISSIONS.length ? [] : ALL_PERMISSIONS)}>{perms.length === ALL_PERMISSIONS.length ? "Clear all" : "Select all"}</Button><Button loading={busy} onClick={async () => {
          setBusy(true);
          try { await patch(`/super-admin/admins/${edit!._id}/permissions`, { permissions: perms }); toast.success("Permissions updated"); setEdit(null); void admins.reload(); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
        }}>Save</Button></>}>
        <PermissionPicker value={perms} onChange={setPerms} />
      </Modal>
      <ConfirmDialog open={!!demote} onClose={() => setDemote(null)} title={`Remove admin access from ${demote?.username}?`} description="They become a regular player and their sessions are signed out." confirmLabel="Remove access" danger requireReason
        onConfirm={async (reason) => {
          try { await post(`/super-admin/admins/${demote!._id}/demote`, { reason }); toast.success("Admin access removed"); void admins.reload(); } catch (err) { toast.error(errorMessage(err)); throw err; }
        }} />
    </div>
  );
}
