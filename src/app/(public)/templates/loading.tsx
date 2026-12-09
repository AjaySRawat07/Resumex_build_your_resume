import { Skeleton } from "@/components/ui/skeleton";

export default function TemplatesLoading() {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#FAF9F6] dark:bg-[#09090B]">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="space-y-2">
          <Skeleton className="h-10 w-80 max-w-full" />
          <Skeleton className="h-5 w-96 max-w-full" />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-28 rounded-full" />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-6 rounded-full" />
            ))}
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <Skeleton className="aspect-[794/1123] w-full rounded-xl" />
              <div className="mt-4 space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
