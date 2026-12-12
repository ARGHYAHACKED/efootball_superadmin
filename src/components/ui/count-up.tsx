"use client";

import { useEffect, useRef, useState } from "react";

const NUM = /^([^\d-]*)(-?[\d,]*\.?\d+)([\s\S]*)$/;

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Animates a number (or a formatted string such as "₹1,24,500" / "62%" / "1,480") from its
 * previous value to the new one. Non-numeric text is rendered unchanged.
 */
export function CountUp({ value, duration = 900 }: { value: string | number; duration?: number }) {
  const text = String(value);
  const m = NUM.exec(text);
  const target = m ? Number(m[2].replace(/,/g, "")) : NaN;
  const decimals = m && m[2].includes(".") ? m[2].split(".")[1].length : 0;
  const grouped = m ? m[2].includes(",") : false;
  const [shown, setShown] = useState(Number.isFinite(target) ? 0 : target);
  const from = useRef(0);

  useEffect(() => {
    if (!Number.isFinite(target)) return;
    if (reducedMotion()) { setShown(target); from.current = target; return; }
    const start = performance.now();
    const origin = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(origin + (target - origin) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  if (!m || !Number.isFinite(target)) return <>{text}</>;
  const n = grouped
    ? shown.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : shown.toFixed(decimals);
  return <span aria-label={text}><span aria-hidden>{m[1]}{n}{m[3]}</span></span>;
}
