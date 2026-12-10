import { Skeleton } from "@/components/ui/skeleton";

export default function TemplatesLoading() {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-canvas">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
        <div className="mb-8 space-y-2 border-b border-hairline pb-6">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-10 w-80" />
          <Skeleton className="h-5 w-full max-w-xl" />
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-lg" />
          ))}
        </div>
      </div>
    </main>
  );
}
