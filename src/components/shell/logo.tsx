import Link from "next/link";

/** Original wordmark: a hexagonal "pitch" mark with a centre spot. */
export function Logo({ compact, href = "/" }: { compact?: boolean; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2" aria-label="KickOff Arena home">
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden>
        <path d="M16 2l12.1 7v14L16 30 3.9 23V9L16 2z" fill="#0f1211" stroke="var(--accent)" strokeWidth="2" />
        <path d="M16 8v16M9 12.5h14M9 19.5h14" stroke="var(--accent)" strokeOpacity=".35" strokeWidth="1.4" />
        <circle cx="16" cy="16" r="3.2" fill="var(--accent)" />
      </svg>
      {!compact && (
        <span className="font-display text-[19px] font-bold leading-none tracking-wide text-text">
          KICKOFF<span className="text-accent">ARENA</span>
        </span>
      )}
    </Link>
  );
}
