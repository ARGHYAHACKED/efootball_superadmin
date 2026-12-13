"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, FileText, Plus } from "lucide-react";
import { date } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { MAIN_SITE_URL } from "@/lib/links";
import { DataTable, PageHeader, SearchInput, StatCard, Tabs, type Column } from "@/components/ui/data";
import { Badge, ButtonLink, Card } from "@/components/ui/primitives";

interface PostRow { _id: string; slug: string; title: string; description: string; keywords: string[]; category: string; status: "draft" | "published"; publishedAt?: string; updatedAt: string }

export default function BlogAdminPage() {
  const router = useRouter();
  const posts = useApi<PostRow[]>("/blog/admin/posts");
  const [tab, setTab] = useState<"all" | "published" | "draft">("all");
  const [q, setQ] = useState("");
  const all = posts.data ?? [];
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all.filter((p) => (tab === "all" || p.status === tab) && (!s || `${p.title} ${p.slug} ${p.keywords.join(" ")}`.toLowerCase().includes(s)));
  }, [all, tab, q]);
  const published = all.filter((p) => p.status === "published").length;

  const cols: Column<PostRow>[] = [
    {
      key: "t", header: "Post", sortValue: (p) => p.title,
      cell: (p) => (
        <div className="min-w-0">
          <div className="truncate font-medium text-text">{p.title}</div>
          <div className="truncate text-xs text-text-3">/blog/{p.slug}</div>
        </div>
      ),
    },
    { key: "c", header: "Category", hideOnMobile: true, sortValue: (p) => p.category, cell: (p) => <span className="text-text-2">{p.category}</span> },
    { key: "k", header: "Main keyword", hideOnMobile: true, cell: (p) => <span className="text-text-2">{p.keywords[0] ?? "–"}</span> },
    { key: "s", header: "Status", sortValue: (p) => p.status, cell: (p) => <Badge tone={p.status === "published" ? "success" : "neutral"} dot>{p.status === "published" ? "Published" : "Draft"}</Badge> },
    { key: "u", header: "Last updated", hideOnMobile: true, sortValue: (p) => p.updatedAt, cell: (p) => <span className="tabular text-text-2">{date(p.updatedAt)}</span> },
    {
      key: "v", header: "",
      cell: (p) => p.status === "published" ? (
        <a href={`${MAIN_SITE_URL}/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-xs text-text-3 hover:text-accent" aria-label={`View ${p.title} on site`}>
          View <ExternalLink className="size-3" />
        </a>
      ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blog"
        subtitle="Write and publish guides for the main site. Published posts are added to the sitemap and appear on the site within about a minute."
        actions={<ButtonLink href="/super-admin/blog/new" icon={<Plus className="size-4" />}>New post</ButtonLink>}
      />
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Total posts" value={all.length} loading={!posts.data} icon={<FileText className="size-4" />} />
        <StatCard label="Published" value={published} loading={!posts.data} tone="accent" />
        <StatCard label="Drafts" value={all.length - published} loading={!posts.data} />
      </div>
      <Card padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <Tabs tabs={[{ value: "all", label: "All", count: all.length }, { value: "published", label: "Published", count: published }, { value: "draft", label: "Drafts", count: all.length - published }]} value={tab} onChange={setTab} />
          <SearchInput value={q} onChange={setQ} placeholder="Search title, URL or keyword" className="w-full sm:w-72" />
        </div>
        <DataTable
          data={rows}
          loading={posts.loading}
          error={posts.error}
          onRetry={posts.reload}
          columns={cols}
          rowKey={(p) => p._id}
          onRowClick={(p) => router.push(`/super-admin/blog/${p._id}`)}
          empty={{ title: q || tab !== "all" ? "No posts match" : "No posts yet", description: "Write your first guide to start ranking for more searches." }}
        />
      </Card>
    </div>
  );
}
