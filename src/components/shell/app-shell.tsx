"use client";

import clsx from "clsx";
import { Bell, Check, ChevronDown, LogOut, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { SocketEvent, type Paginated, type Role } from "@kickoff/shared";
import { homeFor, useAuth } from "@/lib/auth";
import { openLink } from "@/lib/links";
import { get, patch } from "@/lib/api";
import { useApi, useDebounced } from "@/lib/hooks";
import { useSocketEvent } from "@/lib/socket";
import { ago } from "@/lib/format";
import { Avatar, Spinner } from "@/components/ui/primitives";
import { Logo } from "./logo";
import { WORKSPACES, WORKSPACE_ACCESS, accountLinks, type NavSection } from "./nav-config";

interface NotificationItem {
  _id: string;
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNav({ sections, onNavigate }: { sections: NavSection[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main">
      {sections.map((s, idx) => (
        <div key={idx}>
          {s.title && <div className="label-caps mb-1.5 px-3">{s.title}</div>}
          <ul className="space-y-0.5">
            {s.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200 hover:translate-x-0.5",
                      active ? "bg-accent-soft text-text font-medium" : "text-text-2 hover:bg-surface-2 hover:text-text",
                    )}
                  >
                    {active && <span className="nav-indicator absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-accent" />}
                    <span className={clsx("transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6", active ? "text-accent" : "text-text-3 group-hover:text-text-2")}>{item.icon}</span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const count = useApi<{ count: number }>("/notifications/unread-count");
  const list = useApi<Paginated<NotificationItem>>(open ? "/notifications?limit=8" : null);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useSocketEvent<NotificationItem>(SocketEvent.NOTIFICATION, (n) => {
    count.setData((c) => ({ count: (c?.count ?? 0) + 1 }));
    list.setData((l) => (l ? { ...l, items: [n, ...l.items].slice(0, 8) } : l));
    toast(n.title, { description: n.body, action: n.link ? { label: "Open", onClick: () => openLink(router, n.link!) } : undefined });
  });

  useEffect(() => {
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const markAll = async () => {
    await patch("/notifications/read-all");
    count.setData(() => ({ count: 0 }));
    list.setData((l) => (l ? { ...l, items: l.items.map((n) => ({ ...n, read: true })) } : l));
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="relative rounded-lg p-2 text-text-2 hover:bg-surface-2 hover:text-text" aria-label="Notifications">
        <Bell key={count.data?.count ?? 0} className={clsx("size-5", (count.data?.count ?? 0) > 0 && "bell-ring")} />
        {(count.data?.count ?? 0) > 0 && (
          <span key={`b${count.data!.count}`} className="badge-pop absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-ink tabular">
            {Math.min(99, count.data!.count)}
          </span>
        )}
      </button>
      {open && (
        <div className="dropdown-in absolute right-0 top-11 z-40 w-[340px] max-w-[calc(100vw-24px)] card shadow-2xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-sm font-semibold">Notifications</span>
            <button onClick={markAll} className="flex items-center gap-1 text-xs text-accent hover:underline"><Check className="size-3" /> Mark all read</button>
          </div>
          <div className="max-h-[360px] overflow-y-auto">
            {list.loading && !list.data ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : list.data?.items.length ? (
              list.data.items.map((n) => (
                <button
                  key={n._id}
                  onClick={async () => {
                    setOpen(false);
                    if (!n.read) {
                      void patch(`/notifications/${n._id}/read`);
                      count.setData((c) => ({ count: Math.max(0, (c?.count ?? 1) - 1) }));
                    }
                    if (n.link) openLink(router, n.link);
                  }}
                  className="flex w-full gap-3 border-b border-line px-4 py-3 text-left last:border-0 hover:bg-surface-2"
                >
                  <span className={clsx("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} />
                  <span className="min-w-0">
                    <span className="block text-sm text-text">{n.title}</span>
                    {n.body && <span className="mt-0.5 block truncate text-xs text-text-3">{n.body}</span>}
                    <span className="mt-1 block text-[11px] text-text-3">{ago(n.createdAt)}</span>
                  </span>
                </button>
              ))
            ) : (
              <p className="py-10 text-center text-sm text-text-3">You&apos;re all caught up</p>
            )}
          </div>
          <Link href={user ? accountLinks(user.role).notifications : "/app/notifications"} onClick={() => setOpen(false)} className="block border-t border-line py-2.5 text-center text-xs font-medium text-text-2 hover:text-accent">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);
  if (!user) return null;
  const workspaces = WORKSPACES.filter((w) => WORKSPACE_ACCESS[user.role].includes(w.role));
  const links = accountLinks(user.role);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-surface-2" aria-label="Account menu">
        <Avatar src={user.avatarUrl} name={user.username} size={30} />
        <span className="hidden text-sm font-medium text-text sm:block">{user.username}</span>
        <ChevronDown className="hidden size-4 text-text-3 sm:block" />
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-40 w-60 card p-1.5 shadow-2xl">
          <div className="px-3 py-2.5">
            <div className="text-sm font-medium text-text">{user.username}</div>
            <div className="truncate text-xs text-text-3">{user.email}</div>
            <div className="label-caps mt-1.5 text-accent">{user.role.replace("_", " ")}</div>
          </div>
          {workspaces.length > 1 && (
            <>
              <div className="label-caps px-3 pb-1 pt-2">Switch workspace</div>
              {workspaces.map((w) => (
                <Link key={w.role} href={w.href} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-2 hover:bg-surface-2 hover:text-text">
                  <span className="text-text-3">{w.icon}</span>
                  {w.label}
                </Link>
              ))}
              <div className="my-1.5 border-t border-line" />
            </>
          )}
          {links.profile && <Link href={links.profile} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2 text-sm text-text-2 hover:bg-surface-2 hover:text-text">My profile</Link>}
          <Link href={links.settings} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2 text-sm text-text-2 hover:bg-surface-2 hover:text-text">Settings</Link>
          <button onClick={() => void logout()} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-danger hover:bg-danger-soft">
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Client-side guard for UX only; every protected operation is enforced by the API.
 * `workspace` is the area being opened. Users who may not open it are sent to their own home.
 */
export function RoleGuard({ workspace, children }: { workspace: Role; children: ReactNode }) {
  const { user, initializing } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = Boolean(user && WORKSPACE_ACCESS[user.role].includes(workspace));

  useEffect(() => {
    if (initializing) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (!allowed) router.replace(homeFor(user));
  }, [initializing, user, allowed, router, pathname]);

  if (initializing || !user || !allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="size-6" />
      </div>
    );
  }
  return <>{children}</>;
}

export function AppShell({ sections, workspaceLabel, children, mobileTabs }: { sections: NavSection[]; workspaceLabel: string; children: ReactNode; mobileTabs?: NavSection["items"] }) {
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();
  useEffect(() => setDrawer(false), [pathname]);

  return (
    <div className="min-h-screen lg:pl-[248px]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-line px-5">
          <Logo />
          <span className="ml-auto rounded bg-surface-3 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-text-3">{workspaceLabel}</span>
        </div>
        <SidebarNav sections={sections} />
      </aside>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[280px] flex-col border-r border-line bg-surface">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <Logo />
              <button onClick={() => setDrawer(false)} className="rounded-md p-1.5 text-text-3 hover:bg-surface-2" aria-label="Close menu"><X className="size-5" /></button>
            </div>
            <SidebarNav sections={sections} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-md sm:px-6">
        <button onClick={() => setDrawer(true)} className="rounded-lg p-2 text-text-2 hover:bg-surface-2 lg:hidden" aria-label="Open menu"><Menu className="size-5" /></button>
        <div className="lg:hidden"><Logo compact /></div>
        <span className="hidden font-display text-lg font-bold tracking-wide text-text-2 sm:block">Super Admin Console</span>
        <div className="ml-auto flex items-center gap-1.5">
          <NotificationBell />
          <UserMenu />
        </div>
      </header>

      <main className={clsx("mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8", mobileTabs && "pb-24 lg:pb-8")}>
        <Suspense fallback={<div className="flex justify-center py-20"><Spinner /></div>}><div key={pathname} className="anim-page">{children}</div></Suspense>
      </main>

      {mobileTabs && (
        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface/95 backdrop-blur-md lg:hidden" aria-label="Quick">
          {mobileTabs.map((t) => {
            const active = isActive(pathname, t.href);
            return (
              <Link key={t.href} href={t.href} className={clsx("flex flex-1 flex-col items-center gap-1 py-2.5 text-[10.5px]", active ? "text-accent" : "text-text-3")}>
                {t.icon}
                {t.label}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
