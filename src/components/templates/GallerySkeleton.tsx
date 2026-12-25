import { Skeleton } from "@/components/ui/skeleton";

export function GallerySkeleton() {
  return (
    <div role="status" className="min-h-svh space-y-5">
      <span className="sr-only">Loading templates…</span>
      <Skeleton className="h-11 max-w-28 rounded-xl lg:h-[70px] lg:max-w-none" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
