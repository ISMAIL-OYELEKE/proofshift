import { Logo } from "./ui";

/** The top bar's outline while a page loads. */
export function HeaderSkeleton() {
  return (
    <div className="border-b border-slate-200 bg-paper">
      <div className="mx-auto flex h-16 max-w-[96rem] items-center justify-between px-4 sm:px-6 lg:px-10">
        <Logo />
        <div className="skeleton h-9 w-28" />
      </div>
    </div>
  );
}

export function Line({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}
