import { Skeleton } from "@/components/ui/skeleton";

/** Landing page route loading state — mirrors the hero layout so the
 * transition feels immediate and layout shift is minimized. */
export default function MarketingLoading() {
  return (
    <div className="container relative flex min-h-[calc(100vh-4rem)] items-center py-space-12 lg:py-space-16">
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-space-12 lg:gap-space-16 items-center">
        {/* Left column skeleton */}
        <div className="lg:col-span-5 space-y-space-5">
          <Skeleton className="h-7 w-52 rounded-full" />
          <Skeleton variant="text" lines={3} className="w-full" />
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-10 w-44 rounded-lg" />
        </div>
        {/* Right column (dashboard preview) skeleton */}
        <div className="lg:col-span-7">
          <Skeleton className="h-[510px] w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
