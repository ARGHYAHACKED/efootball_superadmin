"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { del, errorMessage, patch, post } from "@/lib/api";
import { MAIN_SITE_URL } from "@/lib/links";
import { Tabs } from "@/components/ui/data";
import { ConfirmDialog } from "@/components/ui/feedback";
import { Badge, Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { Markdown, wordCount } from "./markdown";

export const CATEGORIES = ["Tournaments", "Rankings", "Guides", "Tips & tactics", "Organizers", "Community"] as const;

export type PostInput = {
  title: string;
  slug: string;
  description: string;
  keywords: string[];
  category: string;
  body: string;
  faq: { q: string; a: string }[];
  status: "draft" | "published";
};
export type SavedPost = PostInput & {
  _id: string;
  publishedAt?: string;
  updatedAt?: string;
};

const EMPTY: PostInput = { title: "", slug: "", description: "", keywords: [], category: "Guides", body: "", faq: [], status: "draft" };

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);

const HELP = [
  ["## Heading", "Section heading"],
  ["### Smaller heading", "Sub-heading"],
  ["**bold text**", "Bold"],
  ["[link text](/tournaments)", "Link (site path or full URL)"],
  ["- item", "Bullet list (one per line)"],
  ["1. step", "Numbered list"],
  ["> Callout text", "Highlighted box"],
  ["| A | B |\\n|---|---|\\n| 1 | 2 |", "Table"],
];

function Counter({ value, min, ideal, max }: { value: number; min: number; ideal: number; max: number }) {
  const tone = value < min || value > max ? "text-danger" : value > ideal ? "text-warning" : "text-text-3";
  return <span className={`tabular text-xs ${tone}`}>{value}/{ideal}</span>;
}

export function PostEditor({ initial }: { initial?: SavedPost }) {
  const router = useRouter();
  const [p, setP] = useState<PostInput>(initial ? { ...EMPTY, ...initial, faq: initial.faq ?? [] } : EMPTY);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [keywordText, setKeywordText] = useState((initial?.keywords ?? []).join(", "));
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dirty, setDirty] = useState(false);

  const set = <K extends keyof PostInput>(k: K, v: PostInput[K]) => {
    setDirty(true);
    setP((cur) => ({ ...cur, [k]: v }));
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const words = useMemo(() => wordCount(p.body), [p.body]);
  const mainKeyword = p.keywords[0]?.toLowerCase();
  const checks = [
    { ok: p.title.length >= 20 && p.title.length <= 65, text: "Title is 20–65 characters" },
    { ok: p.description.length >= 70 && p.description.length <= 160, text: "Description is 70–160 characters" },
    { ok: p.keywords.length > 0, text: "At least one keyword (main keyword first)" },
    { ok: !!mainKeyword && p.title.toLowerCase().includes(mainKeyword), text: "Main keyword appears in the title" },
    { ok: !!mainKeyword && p.description.toLowerCase().includes(mainKeyword), text: "Main keyword appears in the description" },
    { ok: words >= 300, text: `At least 300 words (now ${words})` },
    { ok: (p.body.match(/^## /gm) ?? []).length >= 2, text: "At least 2 section headings (## )" },
    { ok: /\]\(\/[^)]+\)/.test(p.body), text: "Links to another page on the site" },
  ];

  async function save(status = p.status) {
    const keywords = keywordText.split(",").map((k) => k.trim()).filter(Boolean);
    const body: PostInput = { ...p, status, keywords, faq: p.faq.filter((f) => f.q.trim() && f.a.trim()) };
    setBusy(true);
    try {
      const saved = initial ? await patch<SavedPost>(`/blog/admin/posts/${initial._id}`, body) : await post<SavedPost>("/blog/admin/posts", body);
      setDirty(false);
      setP({ ...body, status: saved.status });
      toast.success(status === "published" ? (initial?.status === "published" ? "Changes published" : "Post published") : "Draft saved");
      if (!initial) router.replace(`/super-admin/blog/${saved._id}`);
      else router.refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const liveUrl = `${MAIN_SITE_URL}/blog/${p.slug}`;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-5">
        <Card>
          <div className="space-y-4">
            <Field label="Title" required hint={<Counter value={p.title.length} min={5} ideal={65} max={140} />}>
              <Input
                value={p.title}
                placeholder="e.g. eFootball Tournaments in India: The Complete Guide"
                onChange={(e) => {
                  set("title", e.target.value);
                  if (!slugTouched) set("slug", slugify(e.target.value));
                }}
              />
            </Field>
            <Field label="URL slug" required hint={<span className="text-xs text-text-3">{MAIN_SITE_URL.replace(/^https?:\/\//, "")}/blog/{p.slug || "your-post"}</span>}>
              <Input
                value={p.slug}
                placeholder="efootball-tournaments-india"
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", slugify(e.target.value));
                }}
              />
            </Field>
            <Field label="Meta description" required hint={<Counter value={p.description.length} min={50} ideal={160} max={200} />}>
              <Textarea rows={2} value={p.description} placeholder="One or two sentences shown under the title in Google. Include the main keyword." onChange={(e) => set("description", e.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
              <Field label="Keywords" hint="Comma separated. Put the main keyword first.">
                <Input value={keywordText} placeholder="eFootball tournament India, eFootball 1v1" onChange={(e) => { setDirty(true); setKeywordText(e.target.value); set("keywords", e.target.value.split(",").map((k) => k.trim()).filter(Boolean)); }} />
              </Field>
              <Field label="Category">
                <Select value={p.category} onChange={(e) => set("category", e.target.value)}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </Field>
            </div>
          </div>
        </Card>

        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Tabs tabs={[{ value: "write", label: "Write" }, { value: "preview", label: "Preview" }]} value={tab} onChange={setTab} />
            <span className="text-xs text-text-3">{words} words · about {Math.max(1, Math.round(words / 220))} min read</span>
          </div>
          {tab === "write" ? (
            <Textarea
              rows={28}
              value={p.body}
              onChange={(e) => set("body", e.target.value)}
              className="font-mono text-[13px] leading-relaxed"
              placeholder={"Start with an introduction paragraph.\n\n## First section heading\n\nWrite the section here. Leave a blank line between paragraphs.\n\n- A bullet point\n- Another bullet point"}
            />
          ) : (
            <div className="min-h-[300px] rounded-lg border border-line bg-bg p-6">
              {p.body.trim() ? <Markdown source={p.body} /> : <p className="text-sm text-text-3">Nothing to preview yet.</p>}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="FAQ (optional)" subtitle="Questions and answers shown at the end of the post. Google can show them directly in search results." />
          <div className="mt-4 space-y-3">
            {p.faq.map((f, i) => (
              <div key={i} className="rounded-lg border border-line p-3">
                <div className="flex gap-2">
                  <Input value={f.q} placeholder="Question" onChange={(e) => set("faq", p.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
                  <Button variant="ghost" size="sm" aria-label="Remove question" onClick={() => set("faq", p.faq.filter((_, j) => j !== i))}><Trash2 className="size-4" /></Button>
                </div>
                <Textarea className="mt-2" rows={2} value={f.a} placeholder="Answer" onChange={(e) => set("faq", p.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} />
              </div>
            ))}
            {p.faq.length < 12 && <Button variant="secondary" size="sm" icon={<Plus className="size-4" />} onClick={() => set("faq", [...p.faq, { q: "", a: "" }])}>Add question</Button>}
          </div>
        </Card>
      </div>

      <aside className="space-y-5 xl:sticky xl:top-20 xl:self-start">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-text">Status</span>
            <Badge tone={p.status === "published" ? "success" : "neutral"} dot>{p.status === "published" ? "Published" : "Draft"}</Badge>
          </div>
          <div className="mt-4 grid gap-2">
            {p.status === "published" ? (
              <>
                <Button disabled={busy} onClick={() => save("published")}>Update published post</Button>
                <Button variant="secondary" disabled={busy} onClick={() => save("draft")}>Unpublish (back to draft)</Button>
              </>
            ) : (
              <>
                <Button disabled={busy} onClick={() => save("published")}>Publish</Button>
                <Button variant="secondary" disabled={busy} onClick={() => save("draft")}>Save draft</Button>
              </>
            )}
            {initial && p.status === "published" && (
              <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-1.5 py-1 text-sm text-text-2 hover:text-accent">
                View on site <ExternalLink className="size-3.5" />
              </a>
            )}
          </div>
          <p className="mt-3 text-xs text-text-3">Published changes appear on the site within about a minute.</p>
        </Card>

        <Card>
          <div className="text-sm font-semibold text-text">Google preview</div>
          <div className="mt-3 rounded-lg bg-white p-4 font-sans">
            <div className="truncate text-xs text-[#4d5156]">{liveUrl.replace(/^https?:\/\//, "")}</div>
            <div className="mt-1 line-clamp-2 text-[17px] leading-snug text-[#1a0dab]">{p.title || "Post title"} · KickOff Arena</div>
            <div className="mt-1 line-clamp-2 text-[13px] leading-snug text-[#4d5156]">{p.description || "The meta description appears here."}</div>
          </div>
        </Card>

        <Card>
          <div className="text-sm font-semibold text-text">SEO checklist</div>
          <ul className="mt-3 space-y-2 text-sm">
            {checks.map((c) => (
              <li key={c.text} className="flex gap-2">
                <span className={c.ok ? "text-accent" : "text-text-3"}>{c.ok ? "✓" : "○"}</span>
                <span className={c.ok ? "text-text-2" : "text-text-3"}>{c.text}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <div className="text-sm font-semibold text-text">Formatting</div>
          <dl className="mt-3 space-y-2 text-xs">
            {HELP.map(([code, label]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="truncate font-mono text-text-2">{code}</dt>
                <dd className="shrink-0 text-text-3">{label}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-text-3">Leave a blank line between paragraphs, headings and lists.</p>
        </Card>

        {initial && (
          <Button variant="danger" className="w-full" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)}>Delete post</Button>
        )}
      </aside>

      {initial && (
        <ConfirmDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          danger
          title="Delete this post?"
          description={`"${p.title}" will be removed from the site permanently. This cannot be undone. To hide it but keep it, unpublish instead.`}
          confirmLabel="Delete permanently"
          onConfirm={async () => {
            await del(`/blog/admin/posts/${initial._id}`);
            setDirty(false);
            toast.success("Post deleted");
            router.replace("/super-admin/blog");
          }}
        />
      )}
    </div>
  );
}
