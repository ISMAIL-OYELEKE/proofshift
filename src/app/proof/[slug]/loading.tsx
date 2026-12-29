import { Line } from "@/components/skeletons";
import { Logo } from "@/components/ui";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-[96rem] flex-1 px-3 pb-16 pt-4 sm:px-4 lg:px-10" aria-busy="true" aria-label="Loading proof page">
      <div className="px-2 py-1">
        <Logo className="text-base sm:text-lg" />
      </div>
      <Line className="mt-4 h-96 w-full !rounded-[1.125rem]" />
      <Line className="mt-6 h-8 w-56" />
      <Line className="mt-4 h-40 w-full !rounded-[0.875rem]" />
      <Line className="mt-4 h-40 w-full !rounded-[0.875rem]" />
    </main>
  );
}
