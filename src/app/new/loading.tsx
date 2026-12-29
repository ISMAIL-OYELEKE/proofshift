import { HeaderSkeleton, Line } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:py-14" aria-busy="true" aria-label="Loading">
        <Line className="h-3 w-24" />
        <Line className="mt-4 h-12 w-3/4" />
        <Line className="mt-8 h-72 w-full !rounded-[0.875rem]" />
      </main>
    </>
  );
}
