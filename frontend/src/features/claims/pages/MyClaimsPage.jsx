import { useState } from 'react';
import { Calendar, ClipboardCheck, MapPin, RotateCcw, User } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import Pagination from '../../../components/ui/Pagination';
import Select from '../../../components/ui/Select';
import { ListSkeleton } from '../../../components/ui/Skeleton';
import { formatDate } from '../../../utils/formatDate';
import { useMyClaimsQuery } from '../../users/hooks/useUserQueries';

const LIMIT = 10;

export default function MyClaimsPage() {
    const [filters, setFilters] = useState({ role: 'all', status: '', page: 1 });
    const { data, isLoading, isError, error, refetch } = useMyClaimsQuery({
        ...filters,
        limit: LIMIT,
    });

    const claims = data?.claims || [];
    const pagination = data?.pagination || null;
    const hasActiveFilters = filters.role !== 'all' || Boolean(filters.status);

    function handleFilterChange(e) {
        const { name, value } = e.target;
        setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
    }

    function resetFilters() {
        setFilters({ role: 'all', status: '', page: 1 });
    }

    return (
        <section className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                        My Claims
                    </h1>
                    <p className="mt-1 text-sm text-[#475569]">
                        Claims you submitted as a claimant or received as a listing owner.
                    </p>
                </div>
                {pagination && (
                    <Badge
                        label={`${pagination.total} ${pagination.total === 1 ? 'claim' : 'claims'}`}
                    />
                )}
            </div>

            <div
                className="flex flex-wrap items-end gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs"
                role="region"
                aria-label="Filter my claims"
            >
                <div className="min-w-[200px] flex-1 sm:max-w-[260px]">
                    <Select
                        id="claims-role-filter"
                        name="role"
                        label="Role"
                        value={filters.role}
                        onChange={handleFilterChange}
                    >
                        <option value="all">All (Claimant &amp; Owner)</option>
                        <option value="claimant">Submitted by me (Claimant)</option>
                        <option value="owner">Received on my listings (Owner)</option>
                    </Select>
                </div>

                <div className="min-w-[180px] flex-1 sm:max-w-[220px]">
                    <Select
                        id="claims-status-filter"
                        name="status"
                        label="Status"
                        value={filters.status}
                        onChange={handleFilterChange}
                    >
                        <option value="">All statuses</option>
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted</option>
                        <option value="rejected">Rejected</option>
                        <option value="cancelled">Cancelled</option>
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
                    message={error?.message || 'Failed to load your claims'}
                    onRetry={() => refetch()}
                />
            )}

            {isLoading && <ListSkeleton count={3} />}

            {!isLoading && !isError && claims.length === 0 && (
                <EmptyState
                    icon={ClipboardCheck}
                    title="No claims found"
                    description={
                        hasActiveFilters
                            ? 'No claims match your selected filters.'
                            : 'Claims submitted for found items or received on your found listings will appear here.'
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

            {!isLoading && claims.length > 0 && (
                <>
                    <div className="grid gap-4">
                        {claims.map((claim) => (
                            <Card
                                key={claim._id}
                                className="transition-colors hover:border-[#CBD5E1]"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <h2 className="text-lg font-semibold text-[#0F172A]">
                                        {claim.itemId?.title || 'Found Item'}
                                    </h2>
                                    <Badge status={claim.status} />
                                </div>

                                <p className="mt-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#334155]">
                                    {claim.message}
                                </p>

                                <dl className="mt-4 grid gap-3 border-t border-[#F1F5F9] pt-3 text-xs sm:grid-cols-4">
                                    <div className="flex items-center gap-2 text-[#475569]">
                                        <User
                                            size={14}
                                            className="text-[#0F766E]"
                                            aria-hidden="true"
                                        />
                                        <div>
                                            <dt className="text-[#64748B]">Claimant</dt>
                                            <dd className="font-medium text-[#0F172A]">
                                                {claim.claimantId?.name || '—'}
                                            </dd>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 text-[#475569]">
                                        <User
                                            size={14}
                                            className="text-[#0F766E]"
                                            aria-hidden="true"
                                        />
                                        <div>
                                            <dt className="text-[#64748B]">Listing Owner</dt>
                                            <dd className="font-medium text-[#0F172A]">
                                                {claim.ownerId?.name || '—'}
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
                                            <dt className="text-[#64748B]">Location</dt>
                                            <dd className="font-medium text-[#0F172A]">
                                                {claim.itemId?.location || '—'}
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
                                            <dt className="text-[#64748B]">Submitted</dt>
                                            <dd className="font-medium text-[#0F172A]">
                                                {formatDate(claim.createdAt)}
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
