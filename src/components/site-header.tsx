import Link from "next/link";
import { getUser } from "@/lib/server/auth";
import { getAccountKind } from "@/lib/server/data";
import { ArrowDot, ButtonLink, Logo } from "./ui";
import { NavLink } from "./nav-link";
import { SignOutButton } from "./sign-out-button";
import { ThemeToggle } from "./theme-toggle";

const plainLink = "px-1 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-ink";
const menuLink = "block rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100";

/** The top bar, the same on every page: logo, main links, theme switch and account. */
export async function SiteHeader() {
  const user = await getUser();
  // An employer's bar leads with their jobs; everyone else's with their own weeks. Both can reach both.
  const hiring = user ? (await getAccountKind(user.id).catch(() => null)) === "employer" : false;
  const initial = (user?.name ?? user?.email ?? "?").trim().charAt(0).toUpperCase();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-paper">
      <div className="mx-auto flex h-16 max-w-[96rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        <div className="flex items-center gap-8">
          <Link href={user ? (hiring ? "/hire" : "/dashboard") : "/"} className="shrink-0">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
            {user && hiring ? (
              <>
                <NavLink href="/hire" match="/hire/">
                  Jobs
                </NavLink>
                <NavLink href="/hire/new">Set up a job</NavLink>
              </>
            ) : user ? (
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
              <ButtonLink href={hiring ? "/hire/new" : "/new"} className="whitespace-nowrap !py-2">
                {hiring ? "New job" : "New week"} <ArrowDot />
              </ButtonLink>
              <details className="relative">
                <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-full bg-ink text-sm font-bold text-white" aria-label="Account menu">
                  {initial}
                </summary>
                <div className="pop absolute right-0 top-12 w-56 rounded-xl bg-white p-1.5 text-ink ring-1 ring-slate-300">
                  <p className="truncate px-3 pt-2 text-sm font-semibold">{user.name ?? "Your account"}</p>
                  <p className="truncate px-3 pb-2 text-xs text-slate-500">{user.email}</p>
                  {hiring && (
                    <Link href="/hire" className={menuLink}>
                      Jobs
                    </Link>
                  )}
                  <Link href="/dashboard?stay=1" className={menuLink}>
                    My weeks
                  </Link>
                  <Link href="/new" className={menuLink}>
                    {hiring ? "Practise a job myself" : "Start a week"}
                  </Link>
                  {!hiring && (
                    <Link href="/hire" className={menuLink}>
                      Hiring? Set up a job
                    </Link>
                  )}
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
