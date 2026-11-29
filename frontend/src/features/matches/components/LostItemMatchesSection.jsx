import { useEffect, useRef } from 'react';
import { Info, RefreshCw, SearchX, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import { ListSkeleton } from '../../../components/ui/Skeleton';
import { useFindMatchesMutation } from '../hooks/useMatchQueries';
import MatchResultCard from './MatchResultCard';

export default function LostItemMatchesSection({ item }) {
    const sectionRef = useRef(null);
    const { hash } = useLocation();
    const { mutate, isPending, isError, error, matchResult } = useFindMatchesMutation(item?._id);

    useEffect(() => {
        if (hash === '#matches' && sectionRef.current) {
            sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, [hash]);

    function handleTriggerMatching() {
        if (isPending) return;
        mutate();
    }

    const matches = matchResult?.matches || [];
    const candidateCount = matchResult?.candidateCount ?? 0;

    return (
        <div ref={sectionRef} id="matches">
            <Card className="space-y-4 p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F4F1] text-[#0F766E]">
                                <Sparkles size={16} aria-hidden="true" />
                            </span>
                            <h2 className="text-lg font-bold text-[#0F172A]">
                                AI-Assisted Potential Matches
                            </h2>
                        </div>
                        <p className="text-sm text-[#475569]">
                            Compare your active lost report against recent active found listings.
                        </p>
                    </div>

                    <Button
                        type="button"
                        size="sm"
                        loading={isPending}
                        disabled={isPending}
                        onClick={handleTriggerMatching}
                        className="shrink-0"
                    >
                        {matchResult ? (
                            <>
                                <RefreshCw size={14} aria-hidden="true" />
                                {isPending ? 'Searching...' : 'Refresh Matches'}
                            </>
                        ) : (
                            <>
                                <Sparkles size={14} aria-hidden="true" />
                                {isPending ? 'Searching...' : 'Find Potential Matches'}
                            </>
                        )}
                    </Button>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#475569]">
                    <Info size={14} className="mt-0.5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                    <span>
                        Similarity scores are advisory only and do not confirm ownership. Inspect
                        any suggested listing and submit a claim to verify ownership with the
                        finder.
                    </span>
                </div>

                <div aria-live="polite" className="space-y-4">
                    {isPending && <ListSkeleton count={2} />}

                    {!isPending && isError && (
                        <ErrorBanner
                            message={
                                error?.message ||
                                'Unable to compute AI match suggestions right now.'
                            }
                            onRetry={handleTriggerMatching}
                        />
                    )}

                    {!isPending && !isError && !matchResult && (
                        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/70 p-5 text-center">
                            <p className="text-sm font-medium text-[#334155]">
                                Ready to search for potential matches
                            </p>
                            <p className="mt-1 text-xs text-[#64748B]">
                                Click &ldquo;Find Potential Matches&rdquo; to compare this report
                                against eligible found items.
                            </p>
                        </div>
                    )}

                    {!isPending && !isError && matchResult && matches.length === 0 && (
                        <EmptyState
                            icon={SearchX}
                            title="No matching found items yet"
                            description={
                                candidateCount === 0
                                    ? 'There are currently no active found-item candidates submitted by other users.'
                                    : `Compared against ${candidateCount} active found ${candidateCount === 1 ? 'listing' : 'listings'}, but none strongly matched your report.`
                            }
                            action={
                                <Link
                                    to="/browse?type=found"
                                    className="inline-flex h-9 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                                >
                                    Browse Found Items
                                </Link>
                            }
                        />
                    )}

                    {!isPending && !isError && matches.length > 0 && (
                        <div className="space-y-3">
                            <p className="text-xs font-medium text-[#64748B]">
                                Showing {matches.length}{' '}
                                {matches.length === 1 ? 'suggestion' : 'suggestions'} evaluated from{' '}
                                {candidateCount} active found{' '}
                                {candidateCount === 1 ? 'candidate' : 'candidates'}.
                            </p>
                            {matches.map((match) => (
                                <MatchResultCard key={match.itemId} match={match} />
                            ))}
                        </div>
                    )}
                </div>
            </Card>
        </div>
    );
}
