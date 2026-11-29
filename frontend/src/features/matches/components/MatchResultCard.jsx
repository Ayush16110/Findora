import { AlertTriangle, ArrowRight, Calendar, MapPin, Tag, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { resolveAssetUrl } from '../../../lib/api/apiClient';
import { formatDate } from '../../../utils/formatDate';

const ATTRIBUTE_LABELS = {
    category: 'Category',
    title: 'Title',
    description: 'Description',
    location: 'Location',
    date: 'Date Timeline',
};

export default function MatchResultCard({ match }) {
    const foundItem = match.item || {};
    const foundItemId = match.itemId || foundItem._id;
    const thumbUrl = resolveAssetUrl(foundItem.imageUrl);
    const barColorClass =
        match.score >= 75 ? 'bg-[#0F766E]' : match.score >= 45 ? 'bg-[#D97706]' : 'bg-[#64748B]';

    return (
        <Card className="p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row">
                {thumbUrl && (
                    <img
                        src={thumbUrl}
                        alt={foundItem.title || 'Suggested found item'}
                        className="h-24 w-full shrink-0 rounded-lg border border-[#E2E8F0] object-cover sm:w-32"
                    />
                )}

                <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                            <Link
                                to={`/items/${foundItemId}`}
                                className="text-base font-semibold text-[#0F172A] hover:text-[#0F766E]"
                            >
                                {foundItem.title || 'Found Item Listing'}
                            </Link>
                            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                                {foundItem.category && (
                                    <span className="inline-flex items-center gap-1">
                                        <Tag
                                            size={12}
                                            className="text-[#0F766E]"
                                            aria-hidden="true"
                                        />
                                        {foundItem.category}
                                    </span>
                                )}
                                {foundItem.location && (
                                    <span className="inline-flex items-center gap-1">
                                        <MapPin
                                            size={12}
                                            className="text-[#0F766E]"
                                            aria-hidden="true"
                                        />
                                        {foundItem.location}
                                    </span>
                                )}
                                {foundItem.eventDate && (
                                    <span className="inline-flex items-center gap-1">
                                        <Calendar
                                            size={12}
                                            className="text-[#0F766E]"
                                            aria-hidden="true"
                                        />
                                        Found {formatDate(foundItem.eventDate)}
                                    </span>
                                )}
                                {foundItem.userId?.name && (
                                    <span className="inline-flex items-center gap-1">
                                        <User size={12} aria-hidden="true" />
                                        Reported by {foundItem.userId.name}
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            <Badge status={match.confidence} />
                            <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-bold text-[#0F172A]">
                                {match.score}% similarity
                            </span>
                        </div>
                    </div>

                    {/* Similarity Progress Bar */}
                    <div className="space-y-1">
                        <div
                            className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
                            role="progressbar"
                            aria-valuenow={match.score}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`Text similarity score ${match.score} out of 100`}
                        >
                            <div
                                className={`h-full rounded-full transition-all ${barColorClass}`}
                                style={{ width: `${match.score}%` }}
                            />
                        </div>
                    </div>

                    <p className="text-sm leading-relaxed text-[#334155]">{match.reason}</p>

                    {Array.isArray(match.matchingAttributes) &&
                        match.matchingAttributes.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-medium text-[#64748B]">
                                    Matched on:
                                </span>
                                {match.matchingAttributes.map((attr) => (
                                    <span
                                        key={attr}
                                        className="rounded-md border border-[#99F6E4] bg-[#E6F4F1] px-2 py-0.5 text-xs font-medium text-[#0F766E]"
                                    >
                                        {ATTRIBUTE_LABELS[attr] || attr}
                                    </span>
                                ))}
                            </div>
                        )}

                    {Array.isArray(match.contradictions) && match.contradictions.length > 0 && (
                        <div className="rounded-lg border border-[#FDE68A] bg-[#FEF3C7]/60 px-3 py-2 text-xs text-[#92400E]">
                            <p className="inline-flex items-center gap-1.5 font-semibold">
                                <AlertTriangle size={13} aria-hidden="true" />
                                Possible differences noted
                            </p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4">
                                {match.contradictions.map((diff, idx) => (
                                    <li key={idx}>{diff}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-3">
                        <span className="text-xs text-[#64748B]">
                            Inspect details and submit a verification claim if this looks like
                            yours.
                        </span>
                        <Link
                            to={`/items/${foundItemId}`}
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#115E59]"
                        >
                            View &amp; Claim
                            <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </div>
        </Card>
    );
}
