export function Skeleton({ className = '' }) {
    return (
        <div className={`animate-pulse rounded-md bg-[#E2E8F0] ${className}`} aria-hidden="true" />
    );
}

export function CardSkeleton({ lines = 3 }) {
    return (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6" aria-hidden="true">
            <div className="mb-4 flex items-center justify-between gap-4">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <div className="space-y-2.5">
                {Array.from({ length: lines }).map((_, idx) => (
                    <Skeleton
                        key={idx}
                        className={`h-4 ${idx === lines - 1 ? 'w-2/3' : 'w-full'}`}
                    />
                ))}
            </div>
        </div>
    );
}

export function ListSkeleton({ count = 3 }) {
    return (
        <div className="space-y-4" role="status" aria-label="Loading content">
            {Array.from({ length: count }).map((_, idx) => (
                <CardSkeleton key={idx} lines={3} />
            ))}
            <span className="sr-only">Loading...</span>
        </div>
    );
}
