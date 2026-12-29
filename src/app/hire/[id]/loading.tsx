import { HeaderSkeleton, Line } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <main className="mx-auto w-full max-w-[96rem] flex-1 px-3 pb-16 pt-4 sm:px-4 lg:px-10" aria-busy="true" aria-label="Loading the job">
        <Line className="h-40 w-full !rounded-[0.875rem]" />
        <Line className="mt-6 h-6 w-56" />
        <Line className="mt-4 h-64 w-full !rounded-[0.875rem]" />
        <Line className="mt-6 h-40 w-full !rounded-[0.875rem]" />
      </main>
    </>
  );
}
