import { Skeleton } from "@/components/ui/skeleton";

export default function ResumeEditorLoading() {
  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="hidden w-56 shrink-0 border-r border-hairline bg-sidebar p-4 lg:block">
        <Skeleton className="h-8 w-28" />
        <div className="mt-6 space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <div className="flex h-16 items-center justify-between border-b border-hairline px-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-8 w-28" />
        </div>
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-12">
          <div className="space-y-4 border-r border-hairline p-6 lg:col-span-6">
            <Skeleton className="h-56 w-full rounded-lg" />
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
          <div className="bg-surface-subtle/50 p-6 lg:col-span-6">
            <Skeleton className="mx-auto mb-5 h-12 max-w-[560px] rounded-lg" />
            <Skeleton className="mx-auto aspect-[794/1123] max-w-[560px] rounded-sm" />
          </div>
        </div>
      </div>
    </div>
  );
}
