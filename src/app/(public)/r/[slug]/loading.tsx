import { Skeleton } from "@/components/ui/skeleton";

export default function PublicResumeLoading() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] px-4 pb-16 pt-6 sm:px-6 dark:bg-[#09090B]">
      <div className="mx-auto mb-7 flex max-w-[794px] items-center justify-between rounded-2xl border border-zinc-200/90 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center gap-3">
          <Skeleton className="h-7 w-24 rounded-lg" />
          <Skeleton className="h-5 w-40" />
        </div>
        <Skeleton className="h-9 w-32 rounded-xl" />
      </div>

      <div className="mx-auto max-w-[794px] rounded-2xl border border-zinc-200/90 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
        <Skeleton className="aspect-[794/1123] w-full rounded-lg" />
      </div>
    </div>
  );
}
