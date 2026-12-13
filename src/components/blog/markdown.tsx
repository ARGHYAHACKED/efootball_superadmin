import Link from "next/link";
import type { ReactNode } from "react";

/** Inline: **bold** and [text](href). Internal links use next/link. */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={`${key}-${i++}`} className="font-semibold text-text">{m[1]}</strong>);
    else {
      const href = m[3];
      const cls = "font-medium text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent";
      out.push(
        href.startsWith("/")
          ? <Link key={`${key}-${i++}`} href={href} className={cls}>{m[2]}</Link>
          : <a key={`${key}-${i++}`} href={href} className={cls} rel="noopener noreferrer" target="_blank">{m[2]}</a>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function slugifyHeading(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function headingsOf(body: string) {
  return body.split(/\n{2,}/).filter((b) => b.startsWith("## ")).map((b) => b.slice(3).trim());
}

export function wordCount(body: string) {
  return body.split(/\s+/).filter(Boolean).length;
}

export function Markdown({ source }: { source: string }) {
  const blocks = source.trim().split(/\n{2,}/);
  return (
    <div className="space-y-5 text-[17px] leading-[1.75] text-text-2">
      {blocks.map((raw, bi) => {
        const b = raw.trim();
        const k = `b${bi}`;
        if (b.startsWith("## ")) {
          const t = b.slice(3).trim();
          return <h2 key={k} id={slugifyHeading(t)} className="scroll-mt-24 pt-6 font-display text-[28px] font-bold leading-tight text-text">{t}</h2>;
        }
        if (b.startsWith("### ")) return <h3 key={k} className="pt-2 text-xl font-semibold text-text">{inline(b.slice(4).trim(), k)}</h3>;
        const lines = b.split("\n");
        if (lines.every((l) => /^- /.test(l))) {
          return (
            <ul key={k} className="space-y-2 pl-1">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-3"><span aria-hidden className="mt-[11px] size-1.5 shrink-0 rounded-full bg-accent" /><span>{inline(l.slice(2), `${k}-${li}`)}</span></li>
              ))}
            </ul>
          );
        }
        if (lines.every((l) => /^\d+\. /.test(l))) {
          return (
            <ol key={k} className="space-y-2 pl-1">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-3">
                  <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">{li + 1}</span>
                  <span>{inline(l.replace(/^\d+\. /, ""), `${k}-${li}`)}</span>
                </li>
              ))}
            </ol>
          );
        }
        if (lines.length > 2 && lines.every((l) => l.startsWith("|"))) {
          const cells = (l: string) => l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
          const [head, , ...rows] = lines;
          return (
            <div key={k} className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-[15px]">
                <thead className="bg-surface-2 text-text"><tr>{cells(head).map((c, ci) => <th key={ci} className="px-4 py-3 font-semibold">{inline(c, `${k}-h${ci}`)}</th>)}</tr></thead>
                <tbody>{rows.map((r, ri) => <tr key={ri} className="border-t border-line">{cells(r).map((c, ci) => <td key={ci} className="px-4 py-3">{inline(c, `${k}-${ri}-${ci}`)}</td>)}</tr>)}</tbody>
              </table>
            </div>
          );
        }
        if (lines.every((l) => l.startsWith("> "))) {
          return (
            <aside key={k} className="rounded-xl border border-accent/25 bg-accent-soft/60 px-5 py-4 text-[16px] text-text">
              {inline(lines.map((l) => l.slice(2)).join(" "), k)}
            </aside>
          );
        }
        return <p key={k}>{inline(lines.join(" "), k)}</p>;
      })}
    </div>
  );
}
