import { useState } from 'react';
import {
    Calendar,
    Eye,
    FileSearch,
    MapPin,
    RotateCcw,
    Search,
    Tag,
    Trash2,
    User,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import Input from '../../../components/ui/Input';
import Modal from '../../../components/ui/Modal';
import Pagination from '../../../components/ui/Pagination';
import Select from '../../../components/ui/Select';
import { ListSkeleton } from '../../../components/ui/Skeleton';
import { ITEM_SORT_OPTIONS, ITEM_STATUSES, ITEM_TYPES } from '../../../constants/itemConstants';
import { resolveAssetUrl } from '../../../lib/api/apiClient';
import { formatDate } from '../../../utils/formatDate';
import { useAdminItemsQuery, useRemoveAdminItemMutation } from '../hooks/useAdminQueries';

const LIMIT = 10;

export default function AdminItemsSection() {
    const [filters, setFilters] = useState({
        q: '',
        type: '',
        status: '',
        moderation: 'all',
        sort: 'newest',
        page: 1,
    });
    const [searchInput, setSearchInput] = useState('');
    const [itemToRemove, setItemToRemove] = useState(null);

    const { data, isLoading, isError, error, refetch } = useAdminItemsQuery({
        ...filters,
        limit: LIMIT,
    });
    const removeMutation = useRemoveAdminItemMutation();

    const items = data?.items || [];
    const pagination = data?.pagination || null;
    const hasActiveFilters = Boolean(
        filters.q ||
        filters.type ||
        filters.status ||
        filters.moderation !== 'all' ||
        filters.sort !== 'newest'
    );

    function handleSearchSubmit(e) {
        e.preventDefault();
        setFilters((prev) => ({ ...prev, q: searchInput.trim(), page: 1 }));
    }

    function handleFilterChange(e) {
        const { name, value } = e.target;
        setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
    }

    function resetFilters() {
        setSearchInput('');
        setFilters({
            q: '',
            type: '',
            status: '',
            moderation: 'all',
            sort: 'newest',
            page: 1,
        });
    }

    async function handleConfirmRemove() {
        if (!itemToRemove) return;
        try {
            await removeMutation.mutateAsync(itemToRemove._id);
            setItemToRemove(null);
        } catch {
            // Error toast handled by mutation hook
        }
    }

    return (
        <div className="space-y-5">
            <form
                onSubmit={handleSearchSubmit}
                className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6"
                role="search"
                aria-label="Filter items for moderation"
            >
                <div className="sm:col-span-2">
                    <Input
                        id="admin-items-search"
                        label="Search Listings"
                        type="search"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Title, description, or location..."
                    />
                </div>

                <Select
                    id="admin-items-type"
                    name="type"
                    label="Type"
                    value={filters.type}
                    onChange={handleFilterChange}
                >
                    <option value="">All types</option>
                    {ITEM_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                            {t.label}
                        </option>
                    ))}
                </Select>

                <Select
                    id="admin-items-status"
                    name="status"
                    label="Status"
                    value={filters.status}
                    onChange={handleFilterChange}
                >
                    <option value="">All statuses</option>
                    {ITEM_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                            {s.label}
                        </option>
                    ))}
                </Select>

                <Select
                    id="admin-items-moderation"
                    name="moderation"
                    label="Moderation State"
                    value={filters.moderation}
                    onChange={handleFilterChange}
                >
                    <option value="all">All listings</option>
                    <option value="live">Live only</option>
                    <option value="removed">Removed only</option>
                </Select>

                <Select
                    id="admin-items-sort"
                    name="sort"
                    label="Sort"
                    value={filters.sort}
                    onChange={handleFilterChange}
                >
                    {ITEM_SORT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </Select>

                <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-6">
                    <Button type="submit" size="sm">
                        <Search size={14} aria-hidden="true" />
                        Search Listings
                    </Button>
                    {hasActiveFilters && (
                        <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                            <RotateCcw size={14} aria-hidden="true" />
                            Reset Filters
                        </Button>
                    )}
                </div>
            </form>

            {isError && (
                <ErrorBanner
                    message={error?.message || 'Failed to load listings for moderation.'}
                    onRetry={() => refetch()}
                />
            )}

            {isLoading && <ListSkeleton count={3} />}

            {!isLoading && !isError && items.length === 0 && (
                <EmptyState
                    icon={FileSearch}
                    title="No listings found"
                    description={
                        hasActiveFilters
                            ? 'No item reports match the selected moderation filters.'
                            : 'Submitted lost and found listings will appear here.'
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
                        {items.map((item) => {
                            const thumbUrl = resolveAssetUrl(item.imageUrl);
                            const isRemoved = Boolean(item.deletedAt);
                            const owner =
                                typeof item.userId === 'object' && item.userId !== null
                                    ? item.userId
                                    : null;

                            return (
                                <Card
                                    key={item._id}
                                    className={isRemoved ? 'bg-[#F8FAFC]/80 opacity-90' : ''}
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
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    {isRemoved ? (
                                                        <h3 className="text-base font-semibold text-[#0F172A]">
                                                            {item.title}
                                                        </h3>
                                                    ) : (
                                                        <Link
                                                            to={`/items/${item._id}`}
                                                            className="text-base font-semibold text-[#0F172A] hover:text-[#0F766E]"
                                                        >
                                                            {item.title}
                                                        </Link>
                                                    )}
                                                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                                                        <span className="inline-flex items-center gap-1">
                                                            <User size={12} aria-hidden="true" />
                                                            <span>
                                                                {owner?.name || 'Unknown user'}
                                                                {owner?.email
                                                                    ? ` (${owner.email})`
                                                                    : ''}
                                                            </span>
                                                        </span>
                                                        {owner?.accountStatus === 'suspended' && (
                                                            <Badge status="suspended" />
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <Badge status={item.type} />
                                                    <Badge status={item.status} />
                                                    {isRemoved && <Badge status="removed" />}
                                                </div>
                                            </div>

                                            <p className="mt-2 line-clamp-2 text-sm text-[#475569]">
                                                {item.description}
                                            </p>

                                            <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-[#F1F5F9] pt-2.5 text-xs text-[#475569]">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <Tag
                                                        size={13}
                                                        className="text-[#0F766E]"
                                                        aria-hidden="true"
                                                    />
                                                    <span>{item.category}</span>
                                                </div>
                                                <div className="inline-flex items-center gap-1.5">
                                                    <MapPin
                                                        size={13}
                                                        className="text-[#0F766E]"
                                                        aria-hidden="true"
                                                    />
                                                    <span>{item.location}</span>
                                                </div>
                                                <div className="inline-flex items-center gap-1.5">
                                                    <Calendar
                                                        size={13}
                                                        className="text-[#0F766E]"
                                                        aria-hidden="true"
                                                    />
                                                    <span>{formatDate(item.eventDate)}</span>
                                                </div>
                                            </dl>

                                            <div className="mt-4 flex flex-wrap items-center gap-2.5">
                                                {!isRemoved ? (
                                                    <>
                                                        <Link
                                                            to={`/items/${item._id}`}
                                                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                                                        >
                                                            <Eye size={14} aria-hidden="true" />
                                                            View Listing
                                                        </Link>
                                                        <Button
                                                            variant="destructive"
                                                            size="sm"
                                                            onClick={() => setItemToRemove(item)}
                                                        >
                                                            <Trash2 size={14} aria-hidden="true" />
                                                            Remove Listing
                                                        </Button>
                                                    </>
                                                ) : (
                                                    <span className="text-xs font-medium text-[#64748B]">
                                                        Removed on {formatDate(item.deletedAt)}
                                                    </span>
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

            <Modal
                isOpen={Boolean(itemToRemove)}
                onClose={() => !removeMutation.isPending && setItemToRemove(null)}
                title="Remove Listing"
                description={`Removing "${itemToRemove?.title || 'this listing'}" hides it from public search and automatically rejects any open pending claims.`}
            >
                <div className="flex justify-end gap-2.5">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={removeMutation.isPending}
                        onClick={() => setItemToRemove(null)}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="destructive"
                        size="sm"
                        loading={removeMutation.isPending}
                        onClick={handleConfirmRemove}
                    >
                        Confirm Remove
                    </Button>
                </div>
            </Modal>
        </div>
    );
}
