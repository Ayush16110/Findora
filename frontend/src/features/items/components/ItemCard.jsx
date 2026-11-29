import { useState } from 'react';
import { ArrowRight, Calendar, ImageOff, MapPin, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import { resolveAssetUrl } from '../../../lib/api/apiClient';
import { formatDate } from '../../../utils/formatDate';

export default function ItemCard({ item }) {
    const [imgError, setImgError] = useState(false);
    const resolvedImageUrl = resolveAssetUrl(item?.imageUrl);
    const showImage = Boolean(resolvedImageUrl) && !imgError;

    return (
        <article className="flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xs transition-colors hover:border-[#CBD5E1]">
            <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#E2E8F0] bg-[#E6F4F1]/60">
                {showImage ? (
                    <img
                        src={resolvedImageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                        onError={() => setImgError(true)}
                    />
                ) : (
                    <div
                        className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#0F766E]/70"
                        aria-hidden="true"
                    >
                        <ImageOff size={24} />
                        <span className="text-xs font-medium">No image provided</span>
                    </div>
                )}

                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <Badge status={item.type} />
                </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                    <div className="mb-2 flex items-start justify-between gap-2">
                        <h2 className="line-clamp-2 text-base font-semibold text-[#0F172A]">
                            {item.title}
                        </h2>
                        <Badge status={item.status} className="shrink-0" />
                    </div>

                    <dl className="mt-3 space-y-1.5 text-xs text-[#475569]">
                        <div className="flex items-center gap-2">
                            <Tag size={13} className="shrink-0 text-[#0F766E]" aria-hidden="true" />
                            <dt className="sr-only">Category</dt>
                            <dd className="truncate font-medium text-[#334155]">{item.category}</dd>
                        </div>
                        <div className="flex items-center gap-2">
                            <MapPin
                                size={13}
                                className="shrink-0 text-[#0F766E]"
                                aria-hidden="true"
                            />
                            <dt className="sr-only">Location</dt>
                            <dd className="truncate">{item.location}</dd>
                        </div>
                        <div className="flex items-center gap-2">
                            <Calendar
                                size={13}
                                className="shrink-0 text-[#0F766E]"
                                aria-hidden="true"
                            />
                            <dt className="sr-only">Date</dt>
                            <dd>{formatDate(item.eventDate)}</dd>
                        </div>
                    </dl>
                </div>

                <div className="mt-5 border-t border-[#F1F5F9] pt-3.5">
                    <Link
                        to={`/items/${item._id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:text-[#115E59]"
                    >
                        View details
                        <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </article>
    );
}
