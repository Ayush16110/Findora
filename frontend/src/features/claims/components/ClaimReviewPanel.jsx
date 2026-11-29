import { useState } from 'react';
import { Calendar, CheckCircle2, ClipboardCheck, User, XCircle } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { Card, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import Modal from '../../../components/ui/Modal';
import Pagination from '../../../components/ui/Pagination';
import Select from '../../../components/ui/Select';
import { ListSkeleton } from '../../../components/ui/Skeleton';
import { formatDate } from '../../../utils/formatDate';
import { useDecideClaimStatusMutation, useItemClaimsQuery } from '../hooks/useClaimQueries';

const LIMIT = 5;

export default function ClaimReviewPanel({ item }) {
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(1);
    const [pendingDecision, setPendingDecision] = useState(null);

    const { data, isLoading, isError, error, refetch } = useItemClaimsQuery(item._id, {
        status: statusFilter,
        page,
        limit: LIMIT,
    });
    const decideMutation = useDecideClaimStatusMutation();

    const claims = data?.claims || [];
    const pagination = data?.pagination || null;

    async function confirmDecision() {
        if (!pendingDecision) return;
        await decideMutation.mutateAsync(pendingDecision);
        setPendingDecision(null);
    }

    return (
        <Card className="p-6">
            <CardHeader className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <ClipboardCheck size={18} className="text-[#0F766E]" aria-hidden="true" />
                        <CardTitle>Incoming Claims</CardTitle>
                    </div>
                    <CardDescription>
                        Review ownership verification messages submitted for this found listing.
                    </CardDescription>
                </div>

                <div className="w-44">
                    <Select
                        id="item-claims-status"
                        label="Filter Status"
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All statuses</option>
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted</option>
                        <option value="rejected">Rejected</option>
                        <option value="cancelled">Cancelled</option>
                    </Select>
                </div>
            </CardHeader>

            {isError && (
                <ErrorBanner
                    message={error?.message || 'Unable to load claims for this item'}
                    onRetry={() => refetch()}
                />
            )}

            {isLoading && <ListSkeleton count={2} />}

            {!isLoading && !isError && claims.length === 0 && (
                <EmptyState
                    icon={ClipboardCheck}
                    title="No claims yet"
                    description={
                        statusFilter
                            ? 'No claims match the selected status filter.'
                            : 'Verification claims submitted by potential owners will appear here.'
                    }
                />
            )}

            {!isLoading && claims.length > 0 && (
                <>
                    <div className="space-y-3">
                        {claims.map((claim) => {
                            const canDecide =
                                claim.status === 'pending' && item.status === 'active';

                            return (
                                <div
                                    key={claim._id}
                                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                                                <User
                                                    size={13}
                                                    className="text-[#0F766E]"
                                                    aria-hidden="true"
                                                />
                                                {claim.claimantId?.name || 'Campus Member'}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar size={13} aria-hidden="true" />
                                                {formatDate(claim.createdAt)}
                                            </span>
                                        </div>
                                        <Badge status={claim.status} />
                                    </div>

                                    <p className="mt-2.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#334155]">
                                        {claim.message}
                                    </p>

                                    {canDecide && (
                                        <div className="mt-3 flex flex-wrap justify-end gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setPendingDecision({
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
                                                    setPendingDecision({
                                                        id: claim._id,
                                                        status: 'accepted',
                                                    })
                                                }
                                            >
                                                <CheckCircle2 size={14} aria-hidden="true" />
                                                Accept Claim
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <Pagination pagination={pagination} onPageChange={setPage} />
                </>
            )}

            <Modal
                isOpen={Boolean(pendingDecision)}
                onClose={() => setPendingDecision(null)}
                title={
                    pendingDecision?.status === 'accepted'
                        ? 'Accept this claim?'
                        : 'Reject this claim?'
                }
                description={
                    pendingDecision?.status === 'accepted'
                        ? 'Accepting this claim will mark the item as Claimed and automatically reject any other pending claims.'
                        : 'The claimant will see this claim marked as Rejected.'
                }
            >
                <div className="flex justify-end gap-2.5">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPendingDecision(null)}
                        disabled={decideMutation.isPending}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant={pendingDecision?.status === 'accepted' ? 'primary' : 'destructive'}
                        size="sm"
                        loading={decideMutation.isPending}
                        onClick={confirmDecision}
                    >
                        {pendingDecision?.status === 'accepted'
                            ? 'Confirm Accept'
                            : 'Confirm Reject'}
                    </Button>
                </div>
            </Modal>
        </Card>
    );
}
