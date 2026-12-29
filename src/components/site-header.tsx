import Link from "next/link";
import { getUser } from "@/lib/server/auth";
import { ArrowDot, ButtonLink, Logo } from "./ui";
import { NavLink } from "./nav-link";
import { SignOutButton } from "./sign-out-button";
import { ThemeToggle } from "./theme-toggle";

const plainLink = "px-1 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-ink";
const menuLink = "block rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100";

/** The top bar, the same on every page: logo, main links, theme switch and account. */
export async function SiteHeader() {
  const user = await getUser();
  const initial = (user?.name ?? user?.email ?? "?").trim().charAt(0).toUpperCase();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-paper">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href={user ? "/dashboard" : "/"} className="shrink-0">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
            {user ? (
              <>
                <NavLink href="/dashboard" match="/sim">
                  My weeks
                </NavLink>
                <NavLink href="/new">Start a week</NavLink>
              </>
            ) : (
              <>
                <Link href="/#how" className={plainLink}>
                  How it works
                </Link>
                <Link href="/#proof" className={plainLink}>
                  The proof
                </Link>
                <Link href="/#employers" className={plainLink}>
                  For employers
                </Link>
              </>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <ButtonLink href="/new" className="whitespace-nowrap !py-2">
                New week <ArrowDot />
              </ButtonLink>
              <details className="relative">
                <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-full bg-ink text-sm font-bold text-white" aria-label="Account menu">
                  {initial}
                </summary>
                <div className="pop absolute right-0 top-12 w-56 rounded-xl bg-white p-1.5 text-ink ring-1 ring-slate-300">
                  <p className="truncate px-3 pt-2 text-sm font-semibold">{user.name ?? "Your account"}</p>
                  <p className="truncate px-3 pb-2 text-xs text-slate-500">{user.email}</p>
                  <Link href="/dashboard" className={menuLink}>
                    My weeks
                  </Link>
                  <Link href="/new" className={menuLink}>
                    Start a week
                  </Link>
                  <SignOutButton className={`w-full text-left ${menuLink}`} />
                </div>
              </details>
            </>
          ) : (
            <>
              <Link href="/login" className={`whitespace-nowrap ${plainLink}`}>
                Sign in
              </Link>
              <ButtonLink href="/signup" className="whitespace-nowrap !py-2">
                Start free <ArrowDot />
              </ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
