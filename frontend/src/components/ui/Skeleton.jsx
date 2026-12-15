export function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse rounded-lg bg-[#E6D6FF]/50 ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-[#E6D6FF]/70 bg-white p-6 shadow-card">
      <Skeleton className="mb-3 h-5 w-1/3" />
      <Skeleton className="mb-2 h-4 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}
