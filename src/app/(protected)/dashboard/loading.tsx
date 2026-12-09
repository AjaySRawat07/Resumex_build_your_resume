import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="flex min-h-screen bg-[#FAF9F6] dark:bg-[#09090B]">
      {/* Left Navigation Rail Skeleton */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200/80 bg-[#FAF9F6] p-4 md:flex dark:border-zinc-800 dark:bg-[#09090B]">
        <div className="flex h-12 items-center gap-2.5 px-2">
          <Skeleton className="h-7 w-7 rounded-lg" />
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="mt-6 space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-xl" />
          ))}
        </div>
        <div className="mt-auto space-y-2 border-t border-zinc-200/80 pt-3 dark:border-zinc-800">
          <Skeleton className="h-9 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <div className="flex flex-1 flex-col">
        <div className="flex h-14 items-center justify-between border-b border-zinc-200/80 px-4 md:hidden dark:border-zinc-800">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-8 w-8 rounded-lg" />
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <Skeleton className="h-8 w-52" />
              <Skeleton className="h-4 w-80 max-w-full" />
            </div>
            <div className="flex gap-2.5">
              <Skeleton className="h-10 w-44 rounded-xl" />
              <Skeleton className="h-10 w-28 rounded-xl" />
            </div>
          </div>

          {/* Master Card Skeleton */}
          <div className="mt-7 rounded-2xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-5">
                <Skeleton className="h-32 w-24 shrink-0 rounded-xl" />
                <div className="space-y-3">
                  <Skeleton className="h-6 w-72 max-w-full" />
                  <Skeleton className="h-4 w-32" />
                  <div className="flex gap-3 pt-1">
                    <Skeleton className="h-6 w-36 rounded-full" />
                    <Skeleton className="h-6 w-24 rounded-full" />
                  </div>
                </div>
              </div>
              <Skeleton className="h-10 w-44 rounded-xl" />
            </div>
          </div>

          {/* Variants Grid Skeleton */}
          <div className="mt-9 space-y-4">
            <Skeleton className="h-6 w-52" />
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <Skeleton className="h-5 w-44" />
                  <div className="mt-3 flex gap-3.5">
                    <Skeleton className="h-24 w-[74px] shrink-0 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-6 w-28 rounded-full" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                    <Skeleton className="h-9 rounded-lg" />
                    <Skeleton className="h-9 rounded-lg" />
                    <Skeleton className="h-9 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
