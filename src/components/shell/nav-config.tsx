import {
  Activity, BadgeIndianRupee, Bot, BarChart3, Bell, ClipboardCheck, CreditCard, FileClock, Flag, Gamepad2, Gavel, Gift, GitBranch,
  HeartPulse, Home, KeyRound, LayoutDashboard, ListChecks, MessagesSquare, Percent, ReceiptIndianRupee, Settings, Shield,
  ShieldCheck, Swords, Globe, LifeBuoy, PenSquare, Search, Trophy, Undo2, User, UserCog, Users, Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Role } from "@kickoff/shared";
import { MAIN_SITE_URL } from "@/lib/links";

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  /** Highlight for nested routes too (default true). */
  prefix?: boolean;
}
export interface NavSection {
  title?: string;
  items: NavItem[];
}

const i = (Icon: typeof Home) => <Icon className="size-[18px]" strokeWidth={1.8} />;

export const SUPER_ADMIN_NAV: NavSection[] = [
  {
    items: [
      { href: "/super-admin/dashboard", label: "Platform Overview", icon: i(LayoutDashboard) },
      { href: "/super-admin/analytics", label: "Financial Analytics", icon: i(BadgeIndianRupee) },
      { href: "/super-admin/support", label: "Customer Support", icon: i(LifeBuoy) },
    ],
  },
  {
    title: "Platform hosts",
    items: [
      { href: "/super-admin/bot-users", label: "Bot Users", icon: i(Bot) },
    ],
  },
  {
    title: "Website",
    items: [
      { href: "/super-admin/traffic", label: "Visitors & Sources", icon: i(Globe) },
      { href: "/super-admin/seo", label: "Google Search", icon: i(Search) },
      { href: "/super-admin/blog", label: "Blog", icon: i(PenSquare) },
    ],
  },
  {
    title: "Access",
    items: [
      { href: "/super-admin/admins", label: "Admins", icon: i(ShieldCheck) },
      { href: "/super-admin/permissions", label: "Roles & Permissions", icon: i(KeyRound) },
    ],
  },
  {
    title: "Configuration",
    items: [
      { href: "/super-admin/settings", label: "Platform Settings", icon: i(Settings) },
      { href: "/super-admin/payments", label: "Payment Gateway", icon: i(CreditCard) },
      { href: "/super-admin/commissions", label: "Commission", icon: i(Percent) },
    ],
  },
  {
    title: "Security",
    items: [
      { href: "/super-admin/audit-logs", label: "Audit Logs", icon: i(FileClock) },
      { href: "/super-admin/system-health", label: "System Health", icon: i(HeartPulse) },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/super-admin/notifications", label: "Notifications", icon: i(Bell) },
      { href: "/super-admin/account", label: "Account & Security", icon: i(User) },
    ],
  },
];

export const WORKSPACES: { role: Role; label: string; href: string; icon: ReactNode }[] = [
  { role: "super_admin", label: "Super Admin Console", href: "/super-admin/dashboard", icon: i(Activity) },
  { role: "admin", label: "Admin area (main site)", href: `${MAIN_SITE_URL}/admin/dashboard`, icon: i(Shield) },
];

/** Only super admins may use this console. The API enforces the same rule on every request. */
export const WORKSPACE_ACCESS: Record<Role, Role[]> = {
  player: [],
  organizer: [],
  admin: [],
  super_admin: ["super_admin", "admin"],
};

export function accountLinks(_role: Role) {
  return { profile: null as string | null, settings: "/super-admin/account", notifications: "/super-admin/notifications" };
}
