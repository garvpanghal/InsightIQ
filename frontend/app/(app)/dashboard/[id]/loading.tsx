import { Skeleton } from "@/components/ui/skeleton";

/** Dataset dashboard route loading state — mirrors the dashboard layout
 * (header grid + AI workspace + visual analytics) so navigation feedback is
 * immediate and the incoming page replaces it without a jarring jump. */
export default function DashboardDetailLoading() {
  return (
    <div className="space-y-8">
      {/* Unified Header Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-space-4">
        <div className="lg:col-span-3">
          <Skeleton className="h-44 rounded-2xl" />
        </div>
        <div className="lg:col-span-7">
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
      {/* AI Workspace skeleton */}
      <Skeleton className="h-96 rounded-2xl" />
      {/* Visualizations skeleton */}
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
