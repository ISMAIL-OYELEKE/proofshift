import { HeaderSkeleton, Line } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <main className="mx-auto grid w-full max-w-[96rem] flex-1 gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-2 lg:px-10" aria-busy="true" aria-label="Loading the job">
        <div>
          <Line className="h-3 w-48" />
          <Line className="mt-5 h-24 w-5/6" />
          <Line className="mt-6 h-20 w-full" />
          <Line className="mt-8 h-12 w-44" />
        </div>
        <div className="space-y-4">
          <Line className="h-20 w-full" />
          <Line className="h-20 w-full" />
          <Line className="h-20 w-full" />
          <Line className="h-20 w-full" />
        </div>
      </main>
    </>
  );
}
