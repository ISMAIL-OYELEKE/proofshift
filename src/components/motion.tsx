"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** Fades and lifts its content into place the first time it scrolls into view. */
export function Reveal({ children, delay = 0, className, as: Tag = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section" }) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    // @ts-expect-error one ref type for the three tags
    <Tag ref={ref} data-reveal={shown ? "in" : ""} className={className} style={{ ["--reveal-delay" as string]: `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

/** Counts up to a number once it is on screen. */
export function CountUp({ to, duration = 900, prefix = "", suffix = "" }: { to: number; duration?: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [value, setValue] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      setValue(0);
      frame = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, duration]);
  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {value}
      {suffix}
    </span>
  );
}

const CONFETTI_COLORS = ["#c8f542", "#3b8dff", "#ffffff", "#0a1022", "#7cc0ff"];

/** A short burst of confetti, shown once when a proof page is first earned. */
export function Confetti({ when }: { when: string }) {
  const [pieces, setPieces] = useState<{ left: number; dx: number; rot: number; delay: number; color: string; w: number }[]>([]);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(when)) return;
    url.searchParams.delete(when);
    window.history.replaceState(null, "", url.pathname + url.search);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Random pieces are made in the browser only, after the page has loaded.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPieces(
      Array.from({ length: 70 }, (_, i) => ({
        left: Math.random() * 100,
        dx: (Math.random() - 0.5) * 260,
        rot: 360 + Math.random() * 720,
        delay: Math.random() * 600,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        w: 6 + Math.random() * 8,
      })),
    );
    const t = setTimeout(() => setPieces([]), 4200);
    return () => clearTimeout(t);
  }, [when]);
  if (!pieces.length) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 block rounded-sm"
          style={{
            left: `${p.left}%`,
            width: p.w,
            height: p.w * 0.45,
            background: p.color,
            animation: `confetti-fall ${2.4 + (i % 5) * 0.3}s cubic-bezier(0.2, 0.6, 0.4, 1) ${p.delay}ms both`,
            ["--dx" as string]: `${p.dx}px`,
            ["--rot" as string]: `${p.rot}deg`,
          }}
        />
      ))}
    </div>
  );
}
