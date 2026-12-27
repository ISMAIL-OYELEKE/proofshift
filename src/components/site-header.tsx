import Link from "next/link";
import { getUser } from "@/lib/server/auth";
import { ButtonLink, Logo } from "./ui";
import { SignOutButton } from "./sign-out-button";

export async function SiteHeader() {
  const user = await getUser();
  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href={user ? "/dashboard" : "/"}>
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <>
              <ButtonLink href="/dashboard" variant="ghost" className="hidden sm:inline-flex">
                My weeks
              </ButtonLink>
              <ButtonLink href="/new" variant="primary" className="px-3 sm:px-4">
                <span className="sm:hidden">New week</span>
                <span className="hidden sm:inline">New simulation</span>
              </ButtonLink>
              <SignOutButton />
            </>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost">
                Sign in
              </ButtonLink>
              <ButtonLink href="/signup">Start free</ButtonLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
