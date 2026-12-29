import { HeaderSkeleton, Line } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <main className="mx-auto w-full max-w-[96rem] flex-1 px-3 pb-16 pt-4 sm:px-4 lg:px-10" aria-busy="true" aria-label="Loading your week">
        <Line className="h-52 w-full !rounded-[1.125rem]" />
        <div className="mt-4 grid gap-4 lg:grid-cols-[320px_1fr] lg:gap-6">
          <div className="space-y-3">
            <Line className="h-40 w-full !rounded-[0.875rem]" />
            <Line className="h-16 w-full" />
            <Line className="h-16 w-full" />
          </div>
          <Line className="h-[28rem] w-full !rounded-[0.875rem]" />
        </div>
      </main>
    </>
  );
}
