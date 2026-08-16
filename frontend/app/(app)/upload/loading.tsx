import { Skeleton } from "@/components/ui/skeleton";

/** Upload page route loading state — mirrors the upload layout (title, drop
 * zone, feature cards) so navigation feedback is immediate. */
export default function UploadLoading() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 text-center space-y-space-3">
        <Skeleton className="mx-auto h-9 w-64 rounded-lg" />
        <Skeleton className="mx-auto h-4 w-96 max-w-full rounded-md" />
      </div>

      {/* Drop zone skeleton */}
      <Skeleton className="h-52 w-full rounded-xl" />

      {/* Feature cards skeleton */}
      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-xl border bg-card overflow-hidden">
            <div className="p-4 space-y-3">
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="h-4 w-3/4 rounded-md" />
              <Skeleton className="h-3 w-1/2 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
