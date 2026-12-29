import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed";

const buttonStyles = {
  primary: "bg-lime text-ink hover:bg-lime-deep disabled:bg-slate-200 disabled:text-slate-400",
  dark: "bg-ink text-white hover:bg-night-2 disabled:bg-slate-300",
  secondary: "bg-white text-ink ring-1 ring-slate-300 hover:ring-slate-400 hover:bg-slate-50 disabled:text-slate-400",
  ghost: "text-slate-600 hover:text-ink hover:bg-slate-900/5",
  glass: "text-white ring-1 ring-white/40 hover:bg-white/10",
};
export type ButtonVariant = keyof typeof buttonStyles;

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button className={cx(buttonBase, buttonStyles[variant], className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return <Link className={cx(buttonBase, buttonStyles[variant], className)} {...props} />;
}

/** The plain arrow at the end of a main call to action. */
export function ArrowDot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={cx("!size-4 shrink-0", className)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" aria-hidden>
      <path d="M3 8h9.5M8.5 4l4 4-4 4" />
    </svg>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("rounded-3xl bg-white p-5 ring-1 ring-slate-200 sm:p-6", className)}>{children}</div>;
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "red" | "lime" | "dark" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-brand-100 text-brand-700",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-rose-100 text-rose-700",
    lime: "bg-lime text-ink",
    dark: "bg-ink text-white",
  };
  return <span className={cx("inline-flex shrink-0 items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function ScoreBadge({ score }: { score: number | null | undefined }) {
  if (score == null) return <Badge>Not reviewed</Badge>;
  const tone = score >= 90 ? "lime" : score >= 70 ? "green" : score >= 50 ? "amber" : "red";
  return <Badge tone={tone}>{score}/100</Badge>;
}

export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cx("inline-flex items-center gap-2 font-display text-lg font-bold", tone === "light" ? "text-white" : "text-ink", className)}>
      <span className={cx("grid size-8 place-items-center rounded-lg", tone === "light" ? "bg-white text-ink" : "bg-ink text-lime")}>
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 10.5l4 4 8-9" />
        </svg>
      </span>
      ProofShift
    </span>
  );
}

export function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />;
}

/** A score drawn as a ring that fills in when it appears. */
export function ScoreRing({ score, size = 96, stroke = 9, tone = "light", label }: { score: number; size?: number; stroke?: number; tone?: "light" | "dark"; label?: string }) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const offset = length * (1 - Math.max(0, Math.min(100, score)) / 100);
  const color = score >= 70 ? "var(--color-lime)" : score >= 50 ? "#e0a93a" : "#e0687a";
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} stroke={tone === "dark" ? "rgb(255 255 255 / 0.12)" : "var(--ring-track)"} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="butt"
          stroke={tone === "dark" ? color : score >= 70 ? "var(--color-brand-600)" : color}
          strokeDasharray={length}
          strokeDashoffset={offset}
          className="ring-draw"
          style={{ ["--ring-length" as string]: length }}
        />
      </svg>
      <span className="absolute text-center leading-none">
        <span className={cx("block font-display font-bold", tone === "dark" ? "text-white" : "text-ink")} style={{ fontSize: size * 0.3 }}>
          {score}
        </span>
        {label && <span className={cx("mt-0.5 block text-[10px] font-medium uppercase tracking-wider", tone === "dark" ? "text-white/60" : "text-slate-500")}>{label}</span>}
      </span>
    </span>
  );
}
