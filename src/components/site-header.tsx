import Link from "next/link";
import { getUser } from "@/lib/server/auth";
import { ArrowDot, ButtonLink, Logo, cx } from "./ui";
import { NavLink } from "./nav-link";
import { SignOutButton } from "./sign-out-button";

/**
 * The top bar. "app" is the dark floating bar used on signed-in pages;
 * "sky" sits see-through on top of the landing page's hero.
 */
export async function SiteHeader({ tone = "app" }: { tone?: "app" | "sky" }) {
  const user = await getUser();
  const initial = (user?.name ?? user?.email ?? "?").trim().charAt(0).toUpperCase();
  return (
    <header className={cx("z-30 px-3 pt-3 sm:px-4", tone === "app" ? "sticky top-0" : "absolute inset-x-0 top-0 sm:pt-5")}>
      <div
        className={cx(
          "mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 rounded-full pl-3 pr-2 sm:pl-4",
          tone === "app" ? "bg-ink/95 shadow-[0_10px_30px_-12px_rgb(10_16_34/0.5)] backdrop-blur" : "bg-white/10 ring-1 ring-white/25 backdrop-blur-md",
        )}
      >
        <Link href={user ? "/dashboard" : "/"} className="shrink-0">
          <Logo tone="light" className="text-base sm:text-lg" />
        </Link>
        {user ? (
          <>
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
              <NavLink href="/dashboard" match="/sim">
                My weeks
              </NavLink>
              <NavLink href="/new">Start a week</NavLink>
            </nav>
            <div className="flex items-center gap-1.5">
              <ButtonLink href="/new" className="group whitespace-nowrap !py-2 !pl-4 !pr-2">
                New week <ArrowDot />
              </ButtonLink>
              <details className="group/menu relative">
                <summary className="grid size-10 cursor-pointer list-none place-items-center rounded-full bg-white/12 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20" aria-label="Account menu">
                  {initial}
                </summary>
                <div className="pop absolute right-0 top-12 w-56 rounded-2xl bg-white p-2 text-ink shadow-xl ring-1 ring-slate-200">
                  <p className="truncate px-3 pt-2 text-sm font-semibold">{user.name ?? "Your account"}</p>
                  <p className="truncate px-3 pb-2 text-xs text-slate-500">{user.email}</p>
                  <Link href="/dashboard" className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                    My weeks
                  </Link>
                  <Link href="/new" className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                    Start a week
                  </Link>
                  <SignOutButton className="w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-100" />
                </div>
              </details>
            </div>
          </>
        ) : (
          <>
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
              <Link href="/#how" className="rounded-full px-3.5 py-2 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white">
                How it works
              </Link>
              <Link href="/#proof" className="rounded-full px-3.5 py-2 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white">
                The proof
              </Link>
              <Link href="/#employers" className="rounded-full px-3.5 py-2 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white">
                For employers
              </Link>
            </nav>
            <div className="flex items-center gap-1.5">
              <Link href="/login" className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white">
                Sign in
              </Link>
              <ButtonLink href="/signup" className="group whitespace-nowrap !py-2 !pl-4 !pr-2">
                Start free <ArrowDot />
              </ButtonLink>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
