import { Skeleton } from "@/components/ui/skeleton";

export default function ResumeEditorLoading() {
  return (
    <div role="status" className="studio min-h-dvh bg-surface">
      <span className="sr-only">Opening resume…</span>
      <div className="flex h-16 items-center justify-between gap-4 border-b border-hairline px-4 lg:h-[70px]">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-10 w-28" />
      </div>
      <div className="grid lg:grid-cols-[min(15vw,210px)_1fr_1fr]">
        <div className="hidden space-y-3 border-r border-hairline p-4 lg:block">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
        <div className="space-y-5 p-4 sm:p-7">
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-44 rounded-xl" />
        </div>
        <div className="hidden space-y-4 bg-canvas p-6 lg:block">
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="mx-auto aspect-[794/1123] max-w-[560px]" />
        </div>
      </div>
    </div>
  );
}
