import { HeaderSkeleton } from "@/components/skeletons";
import { Spinner } from "@/components/ui";

/** Shown for any page that has no loading screen of its own. */
export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <main className="flex flex-1 items-center justify-center px-4 py-16" aria-busy="true">
        <p className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <Spinner /> Loading…
        </p>
      </main>
    </>
  );
}
