import { useState } from 'react';
import {
    Calendar,
    CheckCircle2,
    ClipboardCheck,
    Eye,
    MapPin,
    RotateCcw,
    User,
    XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import Modal from '../../../components/ui/Modal';
import Pagination from '../../../components/ui/Pagination';
import Select from '../../../components/ui/Select';
import { ListSkeleton } from '../../../components/ui/Skeleton';
import { formatDate } from '../../../utils/formatDate';
import { useAuth } from '../../auth/hooks/useAuth';
import { useMyClaimsQuery } from '../../users/hooks/useUserQueries';
import { useCancelClaimMutation, useDecideClaimStatusMutation } from '../hooks/useClaimQueries';

const LIMIT = 10;

function getRefId(ref) {
    if (!ref) return '';
    return typeof ref === 'object' ? ref._id : ref;
}

export default function MyClaimsPage() {
    const { user } = useAuth();
    const [filters, setFilters] = useState({ role: 'all', status: '', page: 1 });
    const [confirmAction, setConfirmAction] = useState(null);

    const { data, isLoading, isError, error, refetch } = useMyClaimsQuery({
        ...filters,
        limit: LIMIT,
    });
    const decideMutation = useDecideClaimStatusMutation();
    const cancelMutation = useCancelClaimMutation();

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

    async function handleConfirmAction() {
        if (!confirmAction) return;
        if (confirmAction.type === 'cancel') {
            await cancelMutation.mutateAsync(confirmAction.id);
        } else {
            await decideMutation.mutateAsync({
                id: confirmAction.id,
                status: confirmAction.status,
            });
        }
        setConfirmAction(null);
    }

    const actionBusy = decideMutation.isPending || cancelMutation.isPending;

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
                        ) : (
                            <Link
                                to="/browse?type=found"
                                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#115E59]"
                            >
                                Browse Found Items
                            </Link>
                        )
                    }
                />
            )}

            {!isLoading && claims.length > 0 && (
                <>
                    <div className="grid gap-4">
                        {claims.map((claim) => {
                            const itemId = getRefId(claim.itemId);
                            const claimantId = getRefId(claim.claimantId);
                            const ownerId = getRefId(claim.ownerId);
                            const itemStatus =
                                typeof claim.itemId === 'object' ? claim.itemId?.status : null;

                            const isClaimant = claimantId === user?.id;
                            const isOwnerOrAdmin = ownerId === user?.id || user?.role === 'admin';
                            const canCancel = claim.status === 'pending' && isClaimant;
                            const canDecide =
                                claim.status === 'pending' &&
                                isOwnerOrAdmin &&
                                (!itemStatus || itemStatus === 'active');

                            return (
                                <Card
                                    key={claim._id}
                                    className="transition-colors hover:border-[#CBD5E1]"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        {itemId ? (
                                            <Link
                                                to={`/items/${itemId}`}
                                                className="text-lg font-semibold text-[#0F172A] hover:text-[#0F766E]"
                                            >
                                                {claim.itemId?.title || 'Found Item'}
                                            </Link>
                                        ) : (
                                            <h2 className="text-lg font-semibold text-[#0F172A]">
                                                {claim.itemId?.title || 'Found Item'}
                                            </h2>
                                        )}
                                        <div className="flex flex-wrap gap-1.5">
                                            <Badge
                                                label={isClaimant ? 'Your Claim' : 'Incoming Claim'}
                                            />
                                            <Badge status={claim.status} />
                                        </div>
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

                                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#F1F5F9] pt-3">
                                        {itemId ? (
                                            <Link
                                                to={`/items/${itemId}`}
                                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                                            >
                                                <Eye size={14} aria-hidden="true" />
                                                View Item
                                            </Link>
                                        ) : (
                                            <span />
                                        )}

                                        <div className="flex flex-wrap gap-2">
                                            {canCancel && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        setConfirmAction({
                                                            type: 'cancel',
                                                            id: claim._id,
                                                        })
                                                    }
                                                    className="text-[#DC2626] hover:bg-[#FEE2E2]/40"
                                                >
                                                    <XCircle size={14} aria-hidden="true" />
                                                    Cancel Claim
                                                </Button>
                                            )}

                                            {canDecide && (
                                                <>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            setConfirmAction({
                                                                type: 'decide',
                                                                id: claim._id,
                                                                status: 'rejected',
                                                            })
                                                        }
                                                        className="text-[#DC2626] hover:bg-[#FEE2E2]/40"
                                                    >
                                                        <XCircle size={14} aria-hidden="true" />
                                                        Reject
                                                    </Button>
                                                    <Button
                                                        variant="primary"
                                                        size="sm"
                                                        onClick={() =>
                                                            setConfirmAction({
                                                                type: 'decide',
                                                                id: claim._id,
                                                                status: 'accepted',
                                                            })
                                                        }
                                                    >
                                                        <CheckCircle2
                                                            size={14}
                                                            aria-hidden="true"
                                                        />
                                                        Accept Claim
                                                    </Button>
                                                </>
                                            )}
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
                isOpen={Boolean(confirmAction)}
                onClose={() => setConfirmAction(null)}
                title={
                    confirmAction?.type === 'cancel'
                        ? 'Cancel pending claim?'
                        : confirmAction?.status === 'accepted'
                          ? 'Accept this claim?'
                          : 'Reject this claim?'
                }
                description={
                    confirmAction?.type === 'cancel'
                        ? 'This cancels your claim request. You can submit a new claim while the item remains active.'
                        : confirmAction?.status === 'accepted'
                          ? 'Accepting this claim marks the item as Claimed and rejects other pending claims for the item.'
                          : 'The claimant will see this claim marked as Rejected.'
                }
            >
                <div className="flex justify-end gap-2.5">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmAction(null)}
                        disabled={actionBusy}
                    >
                        Back
                    </Button>
                    <Button
                        variant={confirmAction?.status === 'accepted' ? 'primary' : 'destructive'}
                        size="sm"
                        loading={actionBusy}
                        onClick={handleConfirmAction}
                    >
                        {confirmAction?.type === 'cancel'
                            ? 'Confirm Cancel'
                            : confirmAction?.status === 'accepted'
                              ? 'Confirm Accept'
                              : 'Confirm Reject'}
                    </Button>
                </div>
            </Modal>
        </section>
    );
}
