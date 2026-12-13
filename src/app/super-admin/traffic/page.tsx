"use client";

import { useState } from "react";
import { Apple, ExternalLink, Laptop, Monitor, Smartphone, Tablet } from "lucide-react";
import { ago, date } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { MAIN_SITE_URL } from "@/lib/links";
import { PageHeader, SegmentedControl, StatCard } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Badge, Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { BreakdownBars, ChartCard, MultiLineChart } from "@/components/charts/charts";

interface Row { label: string; value: number; visitors: number }
interface Traffic {
  days: number;
  totals: { views: number; visitors: number; sessions: number; newVisitors: number; liveVisitors: number; pagesPerSession: number };
  daily: { date: string; views: number; visitors: number }[];
  channels: Row[]; sources: Row[]; referrers: Row[]; landingPages: Row[]; topPages: Row[];
  countries: Row[]; cities: Row[]; devices: Row[]; campaigns: Row[]; blog: Row[]; oses: Row[]; browsers: Row[];
}
interface Visit {
  _id: string; createdAt: string; lastSeen?: string; path: string; channel?: string; source?: string; referrerHost?: string; utmCampaign?: string;
  newVisitor?: boolean; country?: string; region?: string; city?: string; device?: string; os?: string; browser?: string; ipMasked?: string;
  pageCount: number; pages: string[];
}

const n = (v: number) => v.toLocaleString("en-IN");
const REGION = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const countryName = (code: string) => {
  try {
    return REGION?.of(code) ?? code;
  } catch {
    return code;
  }
};

function RankTable({ title, subtitle, rows, unit, labelCell, loading }: {
  title: string; subtitle?: string; rows?: Row[]; unit: string; labelCell?: (r: Row) => React.ReactNode; loading: boolean;
}) {
  const max = Math.max(1, ...(rows ?? []).map((r) => r.value));
  return (
    <Card padded={false}>
      <div className="px-5 pt-5"><CardHeader title={title} subtitle={subtitle} /></div>
      {loading ? (
        <div className="space-y-2 p-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-7" />)}</div>
      ) : !rows?.length ? (
        <p className="px-5 pb-6 pt-2 text-sm text-text-3">No data for this period yet.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-text-3">
              <th className="px-5 py-2 font-medium">Name</th>
              <th className="px-3 py-2 text-right font-medium">{unit}</th>
              <th className="px-5 py-2 text-right font-medium">Visitors</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-line/60 last:border-0">
                <td className="relative px-5 py-2.5">
                  <span aria-hidden className="absolute inset-y-1 left-0 rounded-r bg-accent/10" style={{ width: `${(r.value / max) * 100}%` }} />
                  <span className="relative block max-w-[320px] truncate text-text">{labelCell ? labelCell(r) : r.label}</span>
                </td>
                <td className="px-3 py-2.5 text-right tabular text-text">{n(r.value)}</td>
                <td className="px-5 py-2.5 text-right tabular text-text-2">{n(r.visitors)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function OsIcon({ os, device }: { os?: string; device?: string }) {
  const cls = "size-4 shrink-0 text-text-3";
  if (os === "macOS" || os?.startsWith("iOS") || os === "iPadOS") return <Apple className={cls} />;
  if (device === "Mobile") return <Smartphone className={cls} />;
  if (device === "Tablet") return <Tablet className={cls} />;
  if (os === "Windows") return <Monitor className={cls} />;
  return <Laptop className={cls} />;
}

function RecentVisitors() {
  const v = useApi<Visit[]>("/traffic/recent?limit=50");
  return (
    <Card padded={false}>
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <CardHeader title="Recent visitors" subtitle="Latest 50 visits: location, masked IP, device, where they came from and what they viewed" />
        <button onClick={v.reload} className="shrink-0 rounded-md px-2 py-1 text-xs text-text-3 hover:bg-surface-2 hover:text-text">Refresh</button>
      </div>
      {v.error && !v.data ? <div className="p-5"><ErrorState error={v.error} onRetry={v.reload} compact /></div> : !v.data ? (
        <div className="space-y-2 p-5">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
      ) : v.data.length === 0 ? <p className="px-5 pb-6 pt-2 text-sm text-text-3">No visits recorded yet.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-text-3">
                <th className="px-5 py-2 font-medium">When</th>
                <th className="px-3 py-2 font-medium">Location</th>
                <th className="px-3 py-2 font-medium">IP (masked)</th>
                <th className="px-3 py-2 font-medium">System</th>
                <th className="px-3 py-2 font-medium">Came from</th>
                <th className="px-5 py-2 font-medium">Pages viewed</th>
              </tr>
            </thead>
            <tbody>
              {v.data.map((r) => (
                <tr key={r._id} className="border-b border-line/60 align-top last:border-0">
                  <td className="whitespace-nowrap px-5 py-3">
                    <div className="text-text">{ago(r.createdAt)}</div>
                    {r.newVisitor && <Badge tone="info" className="mt-1">New visitor</Badge>}
                  </td>
                  <td className="px-3 py-3">
                    <div className="text-text">{[r.city, r.region].filter(Boolean).join(", ") || "Unknown"}</div>
                    <div className="text-xs text-text-3">{r.country ? countryName(r.country) : "–"}</div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-text-2">{r.ipMasked ?? "–"}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2 text-text"><OsIcon os={r.os} device={r.device} />{r.os ?? "Unknown"}</div>
                    <div className="text-xs text-text-3">{[r.browser, r.device].filter(Boolean).join(" · ")}</div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="text-text">{r.source ?? "Direct"}</div>
                    <div className="text-xs text-text-3">{r.channel}{r.utmCampaign ? ` · ${r.utmCampaign}` : ""}</div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="text-text-2"><span className="tabular text-text">{r.pageCount}</span> {r.pageCount === 1 ? "page" : "pages"}</div>
                    <div className="mt-1 max-w-[340px] truncate text-xs text-text-3" title={r.pages.join("  →  ")}>{r.pages.join(" → ")}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

const pageLink = (r: Row) => (
  <a href={`${MAIN_SITE_URL}${r.label}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-accent">
    {r.label}<ExternalLink className="size-3 opacity-50" />
  </a>
);

export default function TrafficPage() {
  const [days, setDays] = useState("30");
  const t = useApi<Traffic>(`/traffic/overview?days=${days}`);
  if (t.error && !t.data) return <ErrorState error={t.error} onRetry={t.reload} />;
  const d = t.data;
  const loading = !d;
  const ai = d?.channels.find((c) => c.label === "AI assistants")?.value ?? 0;
  const search = d?.channels.find((c) => c.label === "Search engines")?.value ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visitors & sources"
        subtitle="Anonymous visits to the main site: how many people come, where they come from and which pages they land on."
        actions={<SegmentedControl options={[{ value: "1", label: "Today" }, { value: "7", label: "7d" }, { value: "30", label: "30d" }, { value: "90", label: "90d" }, { value: "365", label: "1y" }]} value={days} onChange={setDays} />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Visitors" value={d ? n(d.totals.visitors) : "–"} hint={d ? `${n(d.totals.newVisitors)} new` : undefined} loading={loading} tone="accent" />
        <StatCard label="Visits (sessions)" value={d ? n(d.totals.sessions) : "–"} hint={d ? `${d.totals.pagesPerSession} pages per visit` : undefined} loading={loading} />
        <StatCard label="Page views" value={d ? n(d.totals.views) : "–"} loading={loading} />
        <StatCard
          label="On the site now"
          value={d ? <span className="inline-flex items-center gap-2">{n(d.totals.liveVisitors)}<Badge tone="accent" live dot>live</Badge></span> : "–"}
          hint="Active in the last 5 minutes"
          loading={loading}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="From search engines" value={d ? n(search) : "–"} hint="Visits from Google, Bing and others" loading={loading} />
        <StatCard label="From AI assistants" value={d ? n(ai) : "–"} hint="ChatGPT, Perplexity, Claude, Gemini, Copilot" loading={loading} />
      </div>

      <ChartCard
        title="Daily visitors and page views"
        subtitle="India time (IST)"
        table={d ? { columns: ["Date", "Visitors", "Page views"], rows: d.daily.map((r) => [date(r.date), n(r.visitors), n(r.views)]) } : undefined}
      >
        {loading ? <Skeleton className="h-[260px]" /> : <MultiLineChart data={d.daily} x="date" series={[{ key: "visitors", label: "Visitors" }, { key: "views", label: "Page views" }]} height={260} />}
      </ChartCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Traffic channels" subtitle="Where visits start" table={d ? { columns: ["Channel", "Visits", "Visitors"], rows: d.channels.map((r) => [r.label, n(r.value), n(r.visitors)]) } : undefined}>
          {loading ? <Skeleton className="h-40" /> : d.channels.length === 0 ? <p className="py-10 text-center text-sm text-text-3">No visits yet.</p> : <BreakdownBars data={d.channels} label="Visits" />}
        </ChartCard>
        <ChartCard title="Devices" table={d ? { columns: ["Device", "Visits", "Visitors"], rows: d.devices.map((r) => [r.label, n(r.value), n(r.visitors)]) } : undefined}>
          {loading ? <Skeleton className="h-40" /> : d.devices.length === 0 ? <p className="py-10 text-center text-sm text-text-3">No visits yet.</p> : <BreakdownBars data={d.devices} label="Visits" />}
        </ChartCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Operating systems" subtitle="macOS, Windows, iPhone, Android…" table={d ? { columns: ["System", "Visits", "Visitors"], rows: d.oses.map((r) => [r.label, n(r.value), n(r.visitors)]) } : undefined}>
          {loading ? <Skeleton className="h-40" /> : d.oses.length === 0 ? <p className="py-10 text-center text-sm text-text-3">No visits yet.</p> : <BreakdownBars data={d.oses} label="Visits" />}
        </ChartCard>
        <ChartCard title="Browsers" table={d ? { columns: ["Browser", "Visits", "Visitors"], rows: d.browsers.map((r) => [r.label, n(r.value), n(r.visitors)]) } : undefined}>
          {loading ? <Skeleton className="h-40" /> : d.browsers.length === 0 ? <p className="py-10 text-center text-sm text-text-3">No visits yet.</p> : <BreakdownBars data={d.browsers} label="Visits" />}
        </ChartCard>
      </div>

      <RecentVisitors />

      <div className="grid gap-5 lg:grid-cols-2">
        <RankTable title="Top sources" subtitle="Google, ChatGPT, Instagram, other websites…" rows={d?.sources} unit="Visits" loading={loading} />
        <RankTable title="Landing pages" subtitle="The first page people see" rows={d?.landingPages} unit="Visits" labelCell={pageLink} loading={loading} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <RankTable title="Countries" rows={d?.countries} unit="Visits" labelCell={(r) => countryName(r.label)} loading={loading} />
        <RankTable title="Cities" rows={d?.cities} unit="Visits" loading={loading} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <RankTable title="Most viewed blog posts" rows={d?.blog} unit="Views" labelCell={pageLink} loading={loading} />
        <RankTable title="Most viewed pages" rows={d?.topPages} unit="Views" labelCell={pageLink} loading={loading} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <RankTable title="Referring websites" subtitle="Exact domains that linked to you" rows={d?.referrers} unit="Visits" loading={loading} />
        <RankTable title="Campaigns" subtitle="Links tagged with utm_campaign" rows={d?.campaigns} unit="Visits" loading={loading} />
      </div>

      <p className="text-xs text-text-3">
        Visitors are counted with a random browser id; no account details are stored. IP addresses are stored masked (the last part is removed), so they show the network and area, not the exact person. Location comes from the hosting network and is approximate.
        Visitors who block tracking or use &quot;Do Not Track&quot; are not counted. Data is kept for about 13 months.
      </p>
    </div>
  );
}
