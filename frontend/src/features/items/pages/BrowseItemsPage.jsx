import { useEffect, useState } from 'react';
import { RotateCcw, Search, SearchX } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import Pagination from '../../../components/ui/Pagination';
import Select from '../../../components/ui/Select';
import { CardSkeleton } from '../../../components/ui/Skeleton';
import {
    ITEM_CATEGORIES,
    ITEM_SORT_OPTIONS,
    ITEM_STATUSES,
    ITEM_TYPES,
} from '../../../constants/itemConstants';
import ItemCard from '../components/ItemCard';
import { useSearchItemsQuery } from '../../search/hooks/useSearchQueries';

const LIMIT = 9;

export default function BrowseItemsPage() {
    const [searchParams, setSearchParams] = useSearchParams();

    const qParam = searchParams.get('q') || '';
    const typeParam = searchParams.get('type') || '';
    const categoryParam = searchParams.get('category') || '';
    const locationParam = searchParams.get('location') || '';
    const statusParam = searchParams.get('status') || 'active';
    const dateFromParam = searchParams.get('dateFrom') || '';
    const dateToParam = searchParams.get('dateTo') || '';
    const sortParam = searchParams.get('sort') || 'newest';
    const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

    const [searchInput, setSearchInput] = useState(qParam);
    const [locationInput, setLocationInput] = useState(locationParam);

    useEffect(() => {
        setSearchInput(qParam);
        setLocationInput(locationParam);
    }, [qParam, locationParam]);

    const hasInvalidDateRange = Boolean(
        dateFromParam && dateToParam && dateFromParam > dateToParam
    );

    const { data, isLoading, isError, error, refetch } = useSearchItemsQuery(
        {
            q: qParam,
            type: typeParam,
            category: categoryParam,
            location: locationParam,
            status: statusParam,
            dateFrom: dateFromParam,
            dateTo: dateToParam,
            sort: sortParam,
            page: pageParam,
            limit: LIMIT,
        },
        { enabled: !hasInvalidDateRange }
    );

    const items = data?.items || [];
    const pagination = data?.pagination || null;

    const hasActiveFilters = Boolean(
        qParam ||
        typeParam ||
        categoryParam ||
        locationParam ||
        statusParam !== 'active' ||
        dateFromParam ||
        dateToParam ||
        sortParam !== 'newest'
    );

    function updateParams(patch) {
        const next = new URLSearchParams(searchParams);
        Object.entries(patch).forEach(([key, value]) => {
            if (value === undefined || value === null || value === '') {
                next.delete(key);
            } else {
                next.set(key, String(value));
            }
        });
        setSearchParams(next);
    }

    function handleSearchSubmit(e) {
        e.preventDefault();
        updateParams({
            q: searchInput.trim(),
            location: locationInput.trim(),
            page: 1,
        });
    }

    function resetFilters() {
        setSearchInput('');
        setLocationInput('');
        setSearchParams({});
    }

    return (
        <section className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                        Browse Items
                    </h1>
                    <p className="mt-1 text-sm text-[#475569]">
                        Search and filter reported lost and found items across campus.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    {pagination && (
                        <Badge
                            label={`${pagination.total} ${pagination.total === 1 ? 'listing' : 'listings'}`}
                        />
                    )}
                    <Link
                        to="/report/lost"
                        className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0F766E] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#115E59]"
                    >
                        Report Lost
                    </Link>
                    <Link
                        to="/report/found"
                        className="inline-flex h-9 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                    >
                        Report Found
                    </Link>
                </div>
            </div>

            {/* Search & Filter Panel */}
            <form
                onSubmit={handleSearchSubmit}
                className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs sm:p-5"
                role="search"
                aria-label="Search and filter items"
            >
                <div className="grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-6">
                        <label
                            htmlFor="browse-search-q"
                            className="mb-1.5 block text-sm font-semibold text-[#1E293B]"
                        >
                            Keyword
                        </label>
                        <div className="relative flex items-center">
                            <Search
                                size={16}
                                className="pointer-events-none absolute left-3 text-[#64748B]"
                                aria-hidden="true"
                            />
                            <input
                                id="browse-search-q"
                                type="search"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Search title, description, or location..."
                                className="block w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] hover:border-[#94A3B8] focus:border-[#0F766E]"
                            />
                        </div>
                    </div>

                    <div className="sm:col-span-4">
                        <label
                            htmlFor="browse-location"
                            className="mb-1.5 block text-sm font-semibold text-[#1E293B]"
                        >
                            Location
                        </label>
                        <input
                            id="browse-location"
                            type="text"
                            value={locationInput}
                            onChange={(e) => setLocationInput(e.target.value)}
                            placeholder="e.g. Library, Cafeteria"
                            className="block w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] hover:border-[#94A3B8] focus:border-[#0F766E]"
                        />
                    </div>

                    <div className="flex items-end sm:col-span-2">
                        <Button type="submit" fullWidth>
                            Search
                        </Button>
                    </div>
                </div>

                <div className="grid gap-3 border-t border-[#F1F5F9] pt-4 sm:grid-cols-2 lg:grid-cols-6">
                    <Select
                        id="browse-type"
                        label="Type"
                        value={typeParam}
                        onChange={(e) => updateParams({ type: e.target.value, page: 1 })}
                    >
                        <option value="">All types</option>
                        {ITEM_TYPES.map((t) => (
                            <option key={t.value} value={t.value}>
                                {t.label}
                            </option>
                        ))}
                    </Select>

                    <Select
                        id="browse-category"
                        label="Category"
                        value={categoryParam}
                        onChange={(e) => updateParams({ category: e.target.value, page: 1 })}
                    >
                        <option value="">All categories</option>
                        {ITEM_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                                {category}
                            </option>
                        ))}
                    </Select>

                    <Select
                        id="browse-status"
                        label="Status"
                        value={statusParam}
                        onChange={(e) => updateParams({ status: e.target.value, page: 1 })}
                    >
                        {ITEM_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </Select>

                    <Select
                        id="browse-sort"
                        label="Sort by"
                        value={sortParam}
                        onChange={(e) => updateParams({ sort: e.target.value, page: 1 })}
                    >
                        {ITEM_SORT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </Select>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="browse-date-from"
                            className="block text-sm font-semibold text-[#1E293B]"
                        >
                            From Date
                        </label>
                        <input
                            id="browse-date-from"
                            type="date"
                            value={dateFromParam}
                            max={dateToParam || undefined}
                            onChange={(e) => updateParams({ dateFrom: e.target.value, page: 1 })}
                            className="block w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] hover:border-[#94A3B8] focus:border-[#0F766E]"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="browse-date-to"
                            className="block text-sm font-semibold text-[#1E293B]"
                        >
                            To Date
                        </label>
                        <input
                            id="browse-date-to"
                            type="date"
                            value={dateToParam}
                            min={dateFromParam || undefined}
                            onChange={(e) => updateParams({ dateTo: e.target.value, page: 1 })}
                            className="block w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] hover:border-[#94A3B8] focus:border-[#0F766E]"
                        />
                    </div>
                </div>

                {hasActiveFilters && (
                    <div className="flex justify-end">
                        <Button variant="ghost" size="sm" onClick={resetFilters}>
                            <RotateCcw size={14} aria-hidden="true" />
                            Reset Filters
                        </Button>
                    </div>
                )}
            </form>

            {hasInvalidDateRange && (
                <ErrorBanner message="Start date cannot be later than end date. Clear or adjust the date range to search." />
            )}

            {isError && !hasInvalidDateRange && (
                <ErrorBanner
                    message={error?.message || 'Failed to load items'}
                    onRetry={() => refetch()}
                />
            )}

            {isLoading && !hasInvalidDateRange && (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <CardSkeleton key={idx} lines={3} />
                    ))}
                </div>
            )}

            {!hasInvalidDateRange && !isLoading && !isError && items.length === 0 && (
                <EmptyState
                    icon={SearchX}
                    title="No matching items found"
                    description={
                        hasActiveFilters
                            ? 'Try broadening your keywords or clearing one of the filters.'
                            : 'There are no active item reports yet. Be the first to publish a report.'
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

            {!hasInvalidDateRange && !isLoading && !isError && items.length > 0 && (
                <>
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((item) => (
                            <ItemCard key={item._id} item={item} />
                        ))}
                    </div>

                    <Pagination
                        pagination={pagination}
                        onPageChange={(nextPage) => updateParams({ page: nextPage })}
                    />
                </>
            )}
        </section>
    );
}
