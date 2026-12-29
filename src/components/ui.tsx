import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100";

const buttonStyles = {
  primary: "bg-lime text-ink shadow-[inset_0_-2px_0_rgb(10_16_34/0.12)] hover:bg-lime-deep disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none",
  dark: "bg-ink text-white hover:bg-night-2 disabled:bg-slate-300",
  secondary: "bg-white text-ink ring-1 ring-slate-300 hover:ring-slate-400 hover:bg-slate-50 disabled:text-slate-400",
  ghost: "text-slate-600 hover:text-ink hover:bg-slate-900/5",
  glass: "bg-white/15 text-white ring-1 ring-white/30 backdrop-blur hover:bg-white/25",
};
export type ButtonVariant = keyof typeof buttonStyles;

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button className={cx(buttonBase, buttonStyles[variant], className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return <Link className={cx(buttonBase, buttonStyles[variant], className)} {...props} />;
}

/** The small circled arrow that sits at the end of a main call to action. */
export function ArrowDot({ className }: { className?: string }) {
  return (
    <span className={cx("grid size-6 place-items-center rounded-full bg-ink text-lime transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5", className)} aria-hidden>
      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.5 11.5l7-7M6 4.5h5.5V10" />
      </svg>
    </span>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("rounded-3xl bg-white p-5 shadow-[0_1px_0_rgb(10_16_34/0.04),0_12px_32px_-20px_rgb(10_16_34/0.18)] ring-1 ring-slate-200/80 sm:p-6", className)}>{children}</div>;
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
  return <span className={cx("inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function ScoreBadge({ score }: { score: number | null | undefined }) {
  if (score == null) return <Badge>Not reviewed</Badge>;
  const tone = score >= 90 ? "lime" : score >= 70 ? "green" : score >= 50 ? "amber" : "red";
  return <Badge tone={tone}>{score}/100</Badge>;
}

export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cx("inline-flex items-center gap-2 font-display text-lg font-bold", tone === "light" ? "text-white" : "text-ink", className)}>
      <span className={cx("grid size-8 place-items-center rounded-xl", tone === "light" ? "bg-white text-ink" : "bg-ink text-lime")}>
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
  const color = score >= 70 ? "var(--color-lime)" : score >= 50 ? "#fbbf24" : "#fb7185";
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} stroke={tone === "dark" ? "rgb(255 255 255 / 0.12)" : "#e5eaf3"} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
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
