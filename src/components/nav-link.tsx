"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "./ui";

/** A link in the top bar that lights up on the page it points to. */
export function NavLink({ href, children, match }: { href: string; children: ReactNode; match?: string }) {
  const path = usePathname();
  const active = path === href || (match ? path.startsWith(match) : false);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cx("rounded-full px-3.5 py-2 text-sm font-medium transition", active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/10 hover:text-white")}
    >
      {children}
    </Link>
  );
}
