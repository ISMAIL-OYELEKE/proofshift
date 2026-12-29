import { HeaderSkeleton, Line } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5 sm:px-6 sm:py-6" aria-busy="true" aria-label="Loading">
        <Line className="mx-auto h-3 w-24" />
        <Line className="mx-auto mt-4 h-10 w-2/3" />
        <Line className="mt-8 h-72 w-full !rounded-[0.875rem]" />
      </main>
    </>
  );
}
