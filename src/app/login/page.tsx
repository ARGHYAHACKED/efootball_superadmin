"use client";

import { Lock, ShieldCheck, User } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { MAIN_SITE_URL } from "@/lib/links";
import { Button, Field, Input, Spinner } from "@/components/ui/primitives";
import { Logo } from "@/components/shell/logo";

/** Only allow same-site relative redirects inside the console. */
const safeNext = (n: string | null) => (n && n.startsWith("/super-admin") && !n.startsWith("//") ? n : null);

export default function ConsoleLogin() {
  const { login, logout, user, initializing } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(params.get("denied") ? "This console is for super admins only." : null);

  useEffect(() => {
    if (initializing || !user) return;
    if (user.role === "super_admin") router.replace(next ?? "/super-admin/dashboard");
    else {
      // Signed in with a non-super-admin account: refuse and sign out of the console.
      setError("This console is for super admins only. Use the main site with this account.");
      void logout();
    }
  }, [initializing, user, router, next, logout]);

  if (initializing) return <div className="grid min-h-screen place-items-center"><Spinner className="size-6" /></div>;

  return (
    <div className="pitch-lines pitch-drift relative grid min-h-screen place-items-center overflow-hidden px-4">
      <div aria-hidden className="glow-orb -left-20 top-1/4 size-[320px]" />
      <div className="anim-pop card relative w-full max-w-sm p-6 sm:p-8">
        <Logo href="/login" />
        <div className="mt-6 flex items-center gap-2 text-accent"><ShieldCheck className="size-5" /><span className="label-caps text-accent">Super Admin Console</span></div>
        <h1 className="mt-2 font-display text-3xl font-bold text-text">Sign in</h1>
        <p className="mt-1 text-sm text-text-3">Restricted area. Every action is recorded in the audit log.</p>
        <form
          className="mt-6 space-y-4"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            if (identifier.trim().length < 3 || !password) { setError("Enter your username or email and password."); return; }
            setBusy(true);
            setError(null);
            try {
              await login(identifier.trim(), password);
            } catch (err) {
              setError(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Email or username" htmlFor="identifier">
            <Input id="identifier" autoComplete="username" leading={<User className="size-4" />} value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="password">
            <Input id="password" type="password" autoComplete="current-password" leading={<Lock className="size-4" />} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>Sign in</Button>
        </form>
        <a href={`${MAIN_SITE_URL}/forgot-password`} className="mt-5 block text-center text-xs text-text-3 hover:text-accent">Forgot password? Reset it on the main site</a>
      </div>
    </div>
  );
}
