"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "./ui";

/** A link in the top bar that is underlined on the page it points to. */
export function NavLink({ href, children, match }: { href: string; children: ReactNode; match?: string }) {
  const path = usePathname();
  const active = path === href || (match ? path.startsWith(match) && !path.endsWith("/new") : false);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cx("border-b-2 px-1 py-1.5 text-sm font-medium transition-colors", active ? "border-ink text-ink" : "border-transparent text-slate-600 hover:text-ink")}
    >
      {children}
    </Link>
  );
}
