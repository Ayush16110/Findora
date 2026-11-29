import { useState } from 'react';
import {
    Calendar,
    Edit3,
    Eye,
    FileSearch,
    MapPin,
    Plus,
    RotateCcw,
    Sparkles,
    Tag,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import Pagination from '../../../components/ui/Pagination';
import Select from '../../../components/ui/Select';
import { ListSkeleton } from '../../../components/ui/Skeleton';
import { resolveAssetUrl } from '../../../lib/api/apiClient';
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
                <div className="flex flex-wrap items-center gap-2.5">
                    {pagination && (
                        <Badge
                            label={`${pagination.total} ${pagination.total === 1 ? 'report' : 'reports'}`}
                        />
                    )}
                    <Link
                        to="/report/lost"
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#115E59]"
                    >
                        <Plus size={15} aria-hidden="true" />
                        Report Lost
                    </Link>
                    <Link
                        to="/report/found"
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                    >
                        <Plus size={15} aria-hidden="true" />
                        Report Found
                    </Link>
                </div>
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
                            : 'Publish a lost or found item report to start tracking recovery.'
                    }
                    action={
                        hasActiveFilters ? (
                            <Button variant="outline" size="sm" onClick={resetFilters}>
                                Clear Filters
                            </Button>
                        ) : (
                            <Link
                                to="/report/lost"
                                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#115E59]"
                            >
                                Report Lost Item
                            </Link>
                        )
                    }
                />
            )}

            {!isLoading && items.length > 0 && (
                <>
                    <div className="grid gap-4">
                        {items.map((item) => {
                            const thumbUrl = resolveAssetUrl(item.imageUrl);
                            return (
                                <Card
                                    key={item._id}
                                    className="transition-colors hover:border-[#CBD5E1]"
                                >
                                    <div className="flex flex-col gap-4 sm:flex-row">
                                        {thumbUrl && (
                                            <img
                                                src={thumbUrl}
                                                alt={item.title}
                                                className="h-24 w-full shrink-0 rounded-lg border border-[#E2E8F0] object-cover sm:w-32"
                                            />
                                        )}

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <h2 className="text-lg font-semibold text-[#0F172A]">
                                                    {item.title}
                                                </h2>
                                                <div className="flex flex-wrap gap-1.5">
                                                    <Badge status={item.type} />
                                                    <Badge status={item.status} />
                                                </div>
                                            </div>

                                            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#475569]">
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

                                            <div className="mt-4 flex flex-wrap gap-2.5">
                                                <Link
                                                    to={`/items/${item._id}`}
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                                                >
                                                    <Eye size={14} aria-hidden="true" />
                                                    View Details
                                                </Link>
                                                {item.type === 'lost' &&
                                                    item.status === 'active' && (
                                                        <Link
                                                            to={`/items/${item._id}#matches`}
                                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#99F6E4] bg-[#E6F4F1] px-3 text-xs font-semibold text-[#0F766E] hover:bg-[#CCFBF1]"
                                                        >
                                                            <Sparkles
                                                                size={14}
                                                                aria-hidden="true"
                                                            />
                                                            Find Matches
                                                        </Link>
                                                    )}
                                                {item.status !== 'recovered' && (
                                                    <Link
                                                        to={`/items/${item._id}/edit`}
                                                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F766E] hover:bg-[#E6F4F1]/60"
                                                    >
                                                        <Edit3 size={14} aria-hidden="true" />
                                                        Edit
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </Card>
                            );
                        })}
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
