import { useState } from 'react';
import { Calendar, FileSearch, MapPin, RotateCcw, Tag } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import Pagination from '../../../components/ui/Pagination';
import Select from '../../../components/ui/Select';
import { ListSkeleton } from '../../../components/ui/Skeleton';
import { formatDate } from '../../../utils/formatDate';
import { useMyItemsQuery } from '../../users/hooks/useUserQueries';

const LIMIT = 10;

export default function MyReportsPage() {
    const [filters, setFilters] = useState({ type: '', status: '', page: 1 });
    const { data, isLoading, isError, error, refetch } = useMyItemsQuery({
        ...filters,
        limit: LIMIT,
    });

    const items = data?.items || [];
    const pagination = data?.pagination || null;
    const hasActiveFilters = Boolean(filters.type || filters.status);

    function handleFilterChange(e) {
        const { name, value } = e.target;
        setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
    }

    function resetFilters() {
        setFilters({ type: '', status: '', page: 1 });
    }

    return (
        <section className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                        My Reports
                    </h1>
                    <p className="mt-1 text-sm text-[#475569]">
                        Manage the lost and found item reports you have published.
                    </p>
                </div>
                {pagination && (
                    <Badge
                        label={`${pagination.total} ${pagination.total === 1 ? 'report' : 'reports'}`}
                    />
                )}
            </div>

            <div
                className="flex flex-wrap items-end gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs"
                role="region"
                aria-label="Filter my reports"
            >
                <div className="min-w-[180px] flex-1 sm:max-w-[220px]">
                    <Select
                        id="items-type-filter"
                        name="type"
                        label="Report Type"
                        value={filters.type}
                        onChange={handleFilterChange}
                    >
                        <option value="">All types</option>
                        <option value="lost">Lost</option>
                        <option value="found">Found</option>
                    </Select>
                </div>

                <div className="min-w-[180px] flex-1 sm:max-w-[220px]">
                    <Select
                        id="items-status-filter"
                        name="status"
                        label="Status"
                        value={filters.status}
                        onChange={handleFilterChange}
                    >
                        <option value="">All statuses</option>
                        <option value="active">Active</option>
                        <option value="claimed">Claimed</option>
                        <option value="recovered">Recovered</option>
                        <option value="closed">Closed</option>
                    </Select>
                </div>

                {hasActiveFilters && (
                    <Button variant="outline" size="sm" onClick={resetFilters}>
                        <RotateCcw size={14} aria-hidden="true" />
                        Reset Filters
                    </Button>
                )}
            </div>

            {isError && (
                <ErrorBanner
                    message={error?.message || 'Failed to load your reports'}
                    onRetry={() => refetch()}
                />
            )}

            {isLoading && <ListSkeleton count={3} />}

            {!isLoading && !isError && items.length === 0 && (
                <EmptyState
                    icon={FileSearch}
                    title="No item reports found"
                    description={
                        hasActiveFilters
                            ? 'No reports match your selected filters.'
                            : 'Your lost and found reports will appear here once created.'
                    }
                    action={
                        hasActiveFilters ? (
                            <Button variant="outline" size="sm" onClick={resetFilters}>
                                Clear Filters
                            </Button>
                        ) : null
                    }
                />
            )}

            {!isLoading && items.length > 0 && (
                <>
                    <div className="grid gap-4">
                        {items.map((item) => (
                            <Card
                                key={item._id}
                                className="transition-colors hover:border-[#CBD5E1]"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <h2 className="text-lg font-semibold text-[#0F172A]">
                                        {item.title}
                                    </h2>
                                    <div className="flex flex-wrap gap-1.5">
                                        <Badge status={item.type} />
                                        <Badge status={item.status} />
                                    </div>
                                </div>

                                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                                    {item.description}
                                </p>

                                <dl className="mt-4 grid gap-3 border-t border-[#F1F5F9] pt-3 text-xs sm:grid-cols-3">
                                    <div className="flex items-center gap-2 text-[#475569]">
                                        <Tag
                                            size={14}
                                            className="text-[#0F766E]"
                                            aria-hidden="true"
                                        />
                                        <div>
                                            <dt className="sr-only">Category</dt>
                                            <dd className="font-medium text-[#0F172A]">
                                                {item.category}
                                            </dd>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 text-[#475569]">
                                        <MapPin
                                            size={14}
                                            className="text-[#0F766E]"
                                            aria-hidden="true"
                                        />
                                        <div>
                                            <dt className="sr-only">Location</dt>
                                            <dd className="font-medium text-[#0F172A]">
                                                {item.location}
                                            </dd>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 text-[#475569]">
                                        <Calendar
                                            size={14}
                                            className="text-[#0F766E]"
                                            aria-hidden="true"
                                        />
                                        <div>
                                            <dt className="sr-only">Event Date</dt>
                                            <dd className="font-medium text-[#0F172A]">
                                                {formatDate(item.eventDate)}
                                            </dd>
                                        </div>
                                    </div>
                                </dl>
                            </Card>
                        ))}
                    </div>

                    <Pagination
                        pagination={pagination}
                        onPageChange={(nextPage) =>
                            setFilters((prev) => ({ ...prev, page: nextPage }))
                        }
                    />
                </>
            )}
        </section>
    );
}
