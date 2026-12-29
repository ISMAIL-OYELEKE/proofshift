import { HeaderSkeleton, Line } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <main className="mx-auto w-full max-w-[96rem] flex-1 px-4 pb-16 pt-10 sm:px-6 lg:px-10" aria-busy="true" aria-label="Loading your weeks">
        <Line className="h-3 w-24" />
        <Line className="mt-4 h-12 w-64" />
        <Line className="mt-8 h-14 w-full" />
        <div className="mt-8 space-y-3">
          <Line className="h-32 w-full !rounded-[0.875rem]" />
          <Line className="h-32 w-full !rounded-[0.875rem]" />
        </div>
      </main>
    </>
  );
}
