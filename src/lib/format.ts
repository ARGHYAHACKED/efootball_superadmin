import { formatDistanceToNowStrict } from "date-fns";

/** Paise -> "₹1,234" (or with paise when not whole). */
export function inr(paise: number | undefined | null, opts: { compact?: boolean } = {}) {
  const rupees = (paise ?? 0) / 100;
  if (opts.compact && rupees >= 100000) {
    return `₹${(rupees / 100000).toLocaleString("en-IN", { maximumFractionDigits: 1 })}L`;
  }
  return rupees.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  });
}

export const toPaise = (rupees: number) => Math.round(rupees * 100);

export function date(d: string | Date | undefined | null, withTime = false) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Asia/Kolkata",
  });
}

export function ago(d: string | Date | undefined | null) {
  if (!d) return "";
  return `${formatDistanceToNowStrict(new Date(d))} ago`;
}

export function until(d: string | Date) {
  const ms = new Date(d).getTime() - Date.now();
  if (ms <= 0) return "now";
  return `in ${formatDistanceToNowStrict(new Date(d))}`;
}

export const humanize = (s: string | undefined | null) =>
  (s ?? "").replace(/_/g, " ").replace(/\b2v2\b/i, "2v2").replace(/^\w/, (c) => c.toUpperCase());

export const PLATFORM_LABEL: Record<string, string> = {
  mobile: "Mobile",
  ps5: "PS5",
  ps4: "PS4",
  xbox: "Xbox",
  pc: "PC (Steam)",
  crossplay: "Cross-play",
};

export const FORMAT_LABEL: Record<string, string> = {
  knockout: "1v1 Knockout",
  league: "League",
  group_knockout: "Groups + Knockout",
  duo_knockout: "2v2 Knockout",
};

export const POST_CATEGORY_LABEL: Record<string, string> = {
  looking_for_match: "Looking for match",
  match_challenge: "Match challenge",
  tournament_announcement: "Tournament",
  match_results: "Match result",
  general: "General",
  recruitment: "Recruitment",
};

export const PERMISSION_LABEL: Record<string, string> = {
  "users.manage": "Manage players",
  "organizers.manage": "Manage organizers",
  "tournaments.manage": "Approve tournaments",
  "rooms.monitor": "Monitor rooms",
  "disputes.resolve": "Resolve disputes",
  "community.moderate": "Moderate community",
  "transactions.view": "View transactions",
  "refunds.manage": "Manage refunds",
  "prizes.manage": "Manage prizes",
  "analytics.view": "View analytics",
};

export function winRate(s?: { played: number; wins: number }) {
  if (!s?.played) return 0;
  return Math.round((s.wins / s.played) * 1000) / 10;
}

export function initials(name?: string) {
  return (name ?? "?")
    .split(/[\s_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}
