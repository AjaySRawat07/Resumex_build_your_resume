import { GallerySkeleton } from "@/components/templates/GallerySkeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function TemplatesLoading() {
  return (
    <div className="mx-auto w-[92%] max-w-[1216px] py-10 sm:py-14">
      <Skeleton className="h-9 max-w-xs sm:h-12" />
      <Skeleton className="mt-2 mb-7 h-6 max-w-sm" />
      <GallerySkeleton />
    </div>
  );
}
