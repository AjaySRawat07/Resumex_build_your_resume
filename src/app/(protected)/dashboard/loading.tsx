import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="studio min-h-dvh bg-canvas" role="status">
      <span className="sr-only">Loading resumes…</span>
      <div className="h-16 border-b border-hairline bg-surface sm:h-[76px]" />
      <div className="mx-auto w-[91%] max-w-[1110px] py-6 sm:py-11">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Skeleton className="h-10 w-52" />
          <Skeleton className="h-11 w-32" />
        </div>
        <Skeleton className="h-[392px] rounded-2xl sm:h-[250px]" />
        <Skeleton className="mt-9 mb-4 h-7 w-48" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
