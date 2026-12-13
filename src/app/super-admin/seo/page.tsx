"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { del, errorMessage, post } from "@/lib/api";
import { date } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { PageHeader, SegmentedControl, StatCard } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Badge, Button, Card, CardHeader, Input, Skeleton } from "@/components/ui/primitives";
import { ChartCard, MultiLineChart } from "@/components/charts/charts";

interface Status { configured: boolean; siteUrl: string | null; serviceAccount: string | null }
interface Kw { _id: string; keyword: string; match: "exact" | "related" | "none"; position: number | null; clicks: number; impressions: number; ctr: number; variants: number; change: number | null }
interface Row { clicks: number; impressions: number; ctr: number; position: number }
interface Seo extends Status {
  range: { startDate: string; endDate: string };
  totals: { clicks: number; impressions: number; ctr: number; position: number | null };
  daily: { date: string; clicks: number; impressions: number; position: number }[];
  keywords: Kw[];
  queries: (Row & { query: string })[];
  pages: (Row & { page: string })[];
  countries: { country: string; clicks: number; impressions: number }[];
  devices: { device: string; clicks: number; impressions: number }[];
}

const n = (v: number) => v.toLocaleString("en-IN");
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const pos = (v: number | null | undefined) => (v == null ? "–" : v.toFixed(1));
const REGION = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const ISO3: Record<string, string> = { ind: "IN", usa: "US", gbr: "GB", are: "AE", bgd: "BD", npl: "NP", pak: "PK", lka: "LK", sau: "SA", can: "CA", aus: "AU", deu: "DE", idn: "ID", mys: "MY", sgp: "SG" };
const countryName = (c: string) => {
  try {
    return REGION?.of(ISO3[c.toLowerCase()] ?? c.toUpperCase()) ?? c.toUpperCase();
  } catch {
    return c.toUpperCase();
  }
};

function rankLabel(p: number | null) {
  if (p == null) return { text: "Not ranking yet", tone: "neutral" as const };
  if (p <= 3) return { text: "Top 3", tone: "success" as const };
  if (p <= 10) return { text: "Page 1", tone: "success" as const };
  if (p <= 20) return { text: "Page 2", tone: "warning" as const };
  return { text: `Page ${Math.ceil(p / 10)}`, tone: "neutral" as const };
}

function Change({ v }: { v: number | null }) {
  if (v == null || Math.abs(v) < 0.1) return <span className="inline-flex items-center gap-1 text-xs text-text-3"><Minus className="size-3" />–</span>;
  const up = v > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${up ? "text-accent" : "text-danger"}`} title={up ? "Moved up (better)" : "Moved down"}>
      {up ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}{Math.abs(v).toFixed(1)}
    </span>
  );
}

function Setup({ status }: { status?: Status }) {
  return (
    <Card>
      <CardHeader title="Connect Google Search Console" subtitle="Shows your real Google rankings, clicks and the searches people use to find you. One-time setup, about 10 minutes." />
      <ol className="mt-5 space-y-4 text-sm text-text-2">
        <li><span className="font-semibold text-text">1. Create a Google Cloud project.</span> Go to console.cloud.google.com, create a project (any name), then open <em>APIs &amp; Services → Library</em> and enable <strong className="text-text">Google Search Console API</strong>.</li>
        <li><span className="font-semibold text-text">2. Create a service account.</span> <em>IAM &amp; Admin → Service Accounts → Create</em>. No roles needed. Open it → <em>Keys → Add key → JSON</em>. A .json file downloads.</li>
        <li><span className="font-semibold text-text">3. Give it access to your site.</span> In Search Console → <em>Settings → Users and permissions → Add user</em>, paste the service account email (ends in <code>iam.gserviceaccount.com</code>) with <strong className="text-text">Restricted</strong> permission.</li>
        <li>
          <span className="font-semibold text-text">4. Add 3 variables in Render</span> (efootball-backend → Environment), from the JSON file:
          <div className="mt-2 overflow-x-auto rounded-lg border border-line bg-bg p-3 font-mono text-xs leading-relaxed text-text">
            GSC_SITE_URL=https://efootball-frontend-sigma.vercel.app/<br />
            GSC_CLIENT_EMAIL=<span className="text-text-3">the &quot;client_email&quot; value</span><br />
            GSC_PRIVATE_KEY=<span className="text-text-3">the &quot;private_key&quot; value, including -----BEGIN PRIVATE KEY----- and -----END PRIVATE KEY-----</span>
          </div>
          <p className="mt-2 text-xs text-text-3">GSC_SITE_URL must match the property exactly as shown in Search Console, including the trailing slash. Never paste the key anywhere else.</p>
        </li>
        <li><span className="font-semibold text-text">5. Save, rebuild and deploy,</span> then refresh this page.</li>
      </ol>
      {status?.configured === false && <p className="mt-5 text-xs text-text-3">Status: not connected yet.</p>}
    </Card>
  );
}

function KeywordManager({ onChange }: { onChange: () => void }) {
  const [kw, setKw] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (kw.trim().length < 2) return;
        setBusy(true);
        try {
          await post("/seo/keywords", { keyword: kw });
          setKw("");
          toast.success("Keyword added");
          onChange();
        } catch (err) {
          toast.error(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="Add a keyword to track, e.g. efootball tournament kolkata" maxLength={80} />
      <Button type="submit" disabled={busy || kw.trim().length < 2} icon={<Plus className="size-4" />}>Track</Button>
    </form>
  );
}

export default function SeoPage() {
  const [days, setDays] = useState("28");
  const status = useApi<Status>("/seo/status");
  const connected = status.data?.configured;
  const seo = useApi<Seo>(connected ? `/seo/overview?days=${days}` : null);
  const d = seo.data;

  const remove = async (k: Kw) => {
    try {
      await del(`/seo/keywords/${k._id}`);
      toast.success(`Stopped tracking "${k.keyword}"`);
      seo.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Google Search"
        subtitle={d ? `Real data from Google Search Console · ${date(d.range.startDate)} – ${date(d.range.endDate)} (Google reports with a 2–3 day delay)` : "Real rankings, clicks and searches from Google Search Console."}
        actions={connected ? <SegmentedControl options={[{ value: "7", label: "7d" }, { value: "28", label: "28d" }, { value: "90", label: "3m" }, { value: "180", label: "6m" }]} value={days} onChange={setDays} /> : undefined}
      />

      {status.error && !status.data ? <ErrorState error={status.error} onRetry={status.reload} /> : !status.data ? <Skeleton className="h-60" /> : !connected ? <Setup status={status.data} /> : seo.error && !d ? (
        <ErrorState error={seo.error} onRetry={seo.reload} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Clicks from Google" value={d ? n(d.totals.clicks) : "–"} hint="People who clicked through to the site" loading={!d} tone="accent" />
            <StatCard label="Impressions" value={d ? n(d.totals.impressions) : "–"} hint="Times the site appeared in results" loading={!d} />
            <StatCard label="Click-through rate" value={d ? pct(d.totals.ctr) : "–"} loading={!d} />
            <StatCard label="Average position" value={d ? pos(d.totals.position) : "–"} hint="1 = first result; lower is better" loading={!d} />
          </div>

          <Card padded={false}>
            <div className="space-y-4 p-5">
              <CardHeader title="Tracked keywords" subtitle="Where you rank on Google for the searches you are targeting. Position is the average over the selected period." />
              <KeywordManager onChange={seo.reload} />
            </div>
            {!d ? <div className="space-y-2 p-5">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9" />)}</div> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead>
                    <tr className="border-y border-line text-left text-xs text-text-3">
                      <th className="px-5 py-2 font-medium">#</th>
                      <th className="px-3 py-2 font-medium">Keyword</th>
                      <th className="px-3 py-2 text-right font-medium">Position</th>
                      <th className="px-3 py-2 font-medium">Where</th>
                      <th className="px-3 py-2 text-right font-medium">7-day change</th>
                      <th className="px-3 py-2 text-right font-medium">Clicks</th>
                      <th className="px-3 py-2 text-right font-medium">Impressions</th>
                      <th className="px-5 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {d.keywords.map((k, i) => {
                      const r = rankLabel(k.position);
                      return (
                        <tr key={k._id} className="border-b border-line/60 last:border-0">
                          <td className="px-5 py-3 tabular text-text-3">{i + 1}</td>
                          <td className="px-3 py-3">
                            <div className="text-text">{k.keyword}</div>
                            {k.match === "related" && <div className="text-xs text-text-3">from {k.variants} similar {k.variants === 1 ? "search" : "searches"}</div>}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold tabular text-text">{pos(k.position)}</td>
                          <td className="px-3 py-3"><Badge tone={r.tone}>{r.text}</Badge></td>
                          <td className="px-3 py-3 text-right"><Change v={k.change} /></td>
                          <td className="px-3 py-3 text-right tabular">{n(k.clicks)}</td>
                          <td className="px-3 py-3 text-right tabular">{n(k.impressions)}</td>
                          <td className="px-5 py-3 text-right">
                            <button onClick={() => remove(k)} className="rounded p-1 text-text-3 hover:bg-surface-2 hover:text-danger" aria-label={`Stop tracking ${k.keyword}`}><Trash2 className="size-4" /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {d.keywords.every((k) => k.position == null) && (
                  <p className="border-t border-line px-5 py-4 text-xs text-text-3">No tracked keyword has appeared in Google yet. This is normal for a new site; positions usually show up within a few weeks of indexing.</p>
                )}
              </div>
            )}
          </Card>

          <ChartCard title="Clicks and impressions per day" table={d ? { columns: ["Date", "Clicks", "Impressions", "Avg. position"], rows: d.daily.map((r) => [date(r.date), n(r.clicks), n(r.impressions), pos(r.position)]) } : undefined}>
            {!d ? <Skeleton className="h-[240px]" /> : d.daily.length === 0 ? <p className="py-16 text-center text-sm text-text-3">No Google data for this period yet.</p> : (
              <MultiLineChart data={d.daily} x="date" series={[{ key: "clicks", label: "Clicks" }, { key: "impressions", label: "Impressions" }]} height={240} />
            )}
          </ChartCard>

          <div className="grid gap-5 xl:grid-cols-2">
            <Card padded={false}>
              <div className="px-5 pt-5"><CardHeader title="What people searched" subtitle="Real Google searches where your site appeared" /></div>
              <Table rows={d?.queries.map((q) => ({ key: q.query, label: q.query, ...q }))} />
            </Card>
            <Card padded={false}>
              <div className="px-5 pt-5"><CardHeader title="Pages on Google" subtitle="Which pages appear in results" /></div>
              <Table rows={d?.pages.map((p) => ({ key: p.page, label: p.page.replace(/^https?:\/\/[^/]+/, "") || "/", href: p.page, ...p }))} />
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader title="Countries" />
              <ul className="mt-3 space-y-2 text-sm">
                {(d?.countries ?? []).map((c) => <li key={c.country} className="flex justify-between"><span className="text-text">{countryName(c.country)}</span><span className="tabular text-text-2">{n(c.clicks)} clicks · {n(c.impressions)} impressions</span></li>)}
                {d && d.countries.length === 0 && <li className="text-text-3">No data yet.</li>}
              </ul>
            </Card>
            <Card>
              <CardHeader title="Devices" />
              <ul className="mt-3 space-y-2 text-sm">
                {(d?.devices ?? []).map((c) => <li key={c.device} className="flex justify-between"><span className="capitalize text-text">{c.device.toLowerCase()}</span><span className="tabular text-text-2">{n(c.clicks)} clicks · {n(c.impressions)} impressions</span></li>)}
                {d && d.devices.length === 0 && <li className="text-text-3">No data yet.</li>}
              </ul>
            </Card>
          </div>
          <p className="text-xs text-text-3">Connected property: {d?.siteUrl ?? status.data.siteUrl}</p>
        </>
      )}
    </div>
  );
}

function Table({ rows }: { rows?: (Row & { key: string; label: string; href?: string })[] }) {
  if (!rows) return <div className="space-y-2 p-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-8" />)}</div>;
  if (!rows.length) return <p className="px-5 pb-6 pt-2 text-sm text-text-3">No data for this period yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-text-3">
            <th className="px-5 py-2 font-medium">Search / page</th>
            <th className="px-3 py-2 text-right font-medium">Clicks</th>
            <th className="px-3 py-2 text-right font-medium">Impr.</th>
            <th className="px-3 py-2 text-right font-medium">CTR</th>
            <th className="px-5 py-2 text-right font-medium">Position</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-line/60 last:border-0">
              <td className="max-w-[300px] truncate px-5 py-2.5 text-text">
                {r.href ? <a href={r.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-accent">{r.label}<ExternalLink className="size-3 opacity-50" /></a> : r.label}
              </td>
              <td className="px-3 py-2.5 text-right tabular">{n(r.clicks)}</td>
              <td className="px-3 py-2.5 text-right tabular">{n(r.impressions)}</td>
              <td className="px-3 py-2.5 text-right tabular">{pct(r.ctr)}</td>
              <td className="px-5 py-2.5 text-right font-medium tabular text-text">{pos(r.position)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
