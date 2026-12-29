import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./ui";

/** The frame shared by the account pages: top bar, one centred card, a line about the product. */
export function AuthShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex h-16 max-w-[96rem] items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link href="/">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <div className="flex flex-1 items-center justify-center px-4 py-8 sm:py-10">
        <div className={`rise w-full ${wide ? "max-w-xl" : "max-w-md"}`}>
          <div className="rounded-3xl bg-white p-6 ring-1 ring-slate-200 sm:p-8">{children}</div>
          <p className="mt-5 text-center text-sm leading-6 text-slate-500">
            <span className="font-semibold text-ink">Practise a real job, or hire on real work.</span>
            <br />
            Real tasks from a real job ad, honest reviews, a proof page employers can check and a CV entry to go with it.
          </p>
        </div>
      </div>
    </main>
  );
}
