import { Skeleton } from "@/components/ui/skeleton";

export default function ResumeEditorLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] lg:flex-row dark:bg-[#09090B]">
      {/* Left Studio Rail Skeleton */}
      <aside className="hidden w-[220px] shrink-0 flex-col justify-between border-r border-zinc-200/80 bg-[#FAF9F6] p-4 lg:flex dark:border-zinc-800 dark:bg-[#09090B]">
        <div className="space-y-4">
          <div className="flex h-10 items-center gap-2.5 px-1">
            <Skeleton className="h-7 w-7 rounded-lg" />
            <Skeleton className="h-5 w-24" />
          </div>
          <div className="space-y-2 pt-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-xl" />
            ))}
          </div>
        </div>
        <Skeleton className="h-10 w-full rounded-xl" />
      </aside>

      {/* Main Split Panels */}
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-zinc-200/80 px-4 sm:px-6 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-20 rounded-lg" />
            <Skeleton className="h-6 w-44" />
          </div>
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </header>

        <div className="grid flex-1 lg:grid-cols-2">
          {/* Center Form Cards */}
          <div className="space-y-5 p-5 sm:p-6">
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
              <Skeleton className="h-5 w-44" />
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            </div>
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="mt-3 h-28 w-full rounded-xl" />
            </div>
          </div>

          {/* Right Live A4 Canvas */}
          <div className="border-t border-zinc-200/80 bg-[#EDE8DF]/75 p-5 sm:p-6 lg:border-l lg:border-t-0 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="mb-4 flex items-center justify-between rounded-xl border border-zinc-200/80 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
              <Skeleton className="h-7 w-32 rounded-lg" />
              <div className="flex gap-2">
                <Skeleton className="h-9 w-28 rounded-lg" />
                <Skeleton className="h-9 w-32 rounded-lg" />
              </div>
            </div>
            <div className="mx-auto max-w-[560px] rounded-xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
              <Skeleton className="aspect-[794/1123] w-full rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
