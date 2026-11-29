import { useState } from 'react';
import {
    ArrowLeft,
    Calendar,
    CheckCircle2,
    Edit3,
    ImageOff,
    MapPin,
    RotateCcw,
    ShieldCheck,
    Tag,
    Trash2,
    User,
    XCircle,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ErrorBanner } from '../../../components/ui/FeedbackStates';
import Modal from '../../../components/ui/Modal';
import { CardSkeleton } from '../../../components/ui/Skeleton';
import { resolveAssetUrl } from '../../../lib/api/apiClient';
import { formatDate } from '../../../utils/formatDate';
import { useAuth } from '../../auth/hooks/useAuth';
import ClaimForm from '../../claims/components/ClaimForm';
import ClaimReviewPanel from '../../claims/components/ClaimReviewPanel';
import LostItemMatchesSection from '../../matches/components/LostItemMatchesSection';
import {
    useDeleteItemMutation,
    useItemDetailQuery,
    useUpdateItemStatusMutation,
} from '../hooks/useItemQueries';

function getOwnerId(item) {
    if (!item?.userId) return '';
    return typeof item.userId === 'object' ? item.userId._id : item.userId;
}

function getStatusActions(item) {
    if (!item) return [];
    if (item.type === 'lost') {
        if (item.status === 'active') {
            return [
                {
                    status: 'recovered',
                    label: 'Mark as Recovered',
                    variant: 'primary',
                    Icon: CheckCircle2,
                },
                { status: 'closed', label: 'Close Report', variant: 'outline', Icon: XCircle },
            ];
        }
        if (item.status === 'closed') {
            return [
                { status: 'active', label: 'Reopen Report', variant: 'outline', Icon: RotateCcw },
            ];
        }
    }

    if (item.type === 'found') {
        if (item.status === 'active') {
            return [{ status: 'closed', label: 'Close Report', variant: 'outline', Icon: XCircle }];
        }
        if (item.status === 'claimed') {
            return [
                {
                    status: 'recovered',
                    label: 'Confirm Recovered',
                    variant: 'primary',
                    Icon: CheckCircle2,
                },
            ];
        }
        if (item.status === 'closed') {
            return [
                { status: 'active', label: 'Reopen Report', variant: 'outline', Icon: RotateCcw },
            ];
        }
    }

    return [];
}

export default function ItemDetailsPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { user, isAuthenticated } = useAuth();
    const { data: item, isLoading, isError, error, refetch } = useItemDetailQuery(id);
    const deleteMutation = useDeleteItemMutation();
    const statusMutation = useUpdateItemStatusMutation();

    const [imgError, setImgError] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);

    if (isLoading) {
        return <CardSkeleton lines={6} />;
    }

    if (isError) {
        return (
            <div className="space-y-4">
                <Link
                    to="/browse"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline"
                >
                    <ArrowLeft size={16} aria-hidden="true" />
                    Back to Browse
                </Link>
                <ErrorBanner
                    message={error?.message || 'Unable to load item details'}
                    onRetry={() => refetch()}
                />
            </div>
        );
    }

    if (!item) {
        return null;
    }

    const ownerId = getOwnerId(item);
    const canManage = isAuthenticated && (user?.id === ownerId || user?.role === 'admin');
    const statusActions = canManage ? getStatusActions(item) : [];
    const resolvedImageUrl = resolveAssetUrl(item.imageUrl);
    const showImage = Boolean(resolvedImageUrl) && !imgError;

    async function handleStatusChange(nextStatus) {
        await statusMutation.mutateAsync({ id: item._id, status: nextStatus });
    }

    async function handleDelete() {
        await deleteMutation.mutateAsync(item._id);
        setDeleteModalOpen(false);
        navigate('/dashboard/reports', { replace: true });
    }

    return (
        <section className="space-y-6">
            <div>
                <Link
                    to="/browse"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline"
                >
                    <ArrowLeft size={16} aria-hidden="true" />
                    Back to Browse
                </Link>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-12">
                {/* Item Image */}
                <div className="lg:col-span-5">
                    <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
                        {showImage ? (
                            <img
                                src={resolvedImageUrl}
                                alt={item.title}
                                className="aspect-[4/3] w-full object-cover"
                                onError={() => setImgError(true)}
                            />
                        ) : (
                            <div
                                className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-[#E6F4F1]/60 text-[#0F766E]/75"
                                aria-hidden="true"
                            >
                                <ImageOff size={32} />
                                <span className="text-xs font-medium">No image uploaded</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Item Details */}
                <div className="space-y-5 lg:col-span-7">
                    <Card className="p-6 sm:p-8">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge status={item.type} />
                            <Badge status={item.status} />
                        </div>

                        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                            {item.title}
                        </h1>

                        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#334155] sm:text-base">
                            {item.description}
                        </p>

                        <dl className="mt-6 grid gap-4 border-t border-[#E2E8F0] pt-5 text-sm sm:grid-cols-2">
                            <div className="flex items-start gap-2.5">
                                <Tag
                                    size={17}
                                    className="mt-0.5 shrink-0 text-[#0F766E]"
                                    aria-hidden="true"
                                />
                                <div>
                                    <dt className="text-xs font-semibold text-[#64748B] uppercase">
                                        Category
                                    </dt>
                                    <dd className="mt-0.5 font-medium text-[#0F172A]">
                                        {item.category}
                                    </dd>
                                </div>
                            </div>

                            <div className="flex items-start gap-2.5">
                                <MapPin
                                    size={17}
                                    className="mt-0.5 shrink-0 text-[#0F766E]"
                                    aria-hidden="true"
                                />
                                <div>
                                    <dt className="text-xs font-semibold text-[#64748B] uppercase">
                                        Location
                                    </dt>
                                    <dd className="mt-0.5 font-medium text-[#0F172A]">
                                        {item.location}
                                    </dd>
                                </div>
                            </div>

                            <div className="flex items-start gap-2.5">
                                <Calendar
                                    size={17}
                                    className="mt-0.5 shrink-0 text-[#0F766E]"
                                    aria-hidden="true"
                                />
                                <div>
                                    <dt className="text-xs font-semibold text-[#64748B] uppercase">
                                        {item.type === 'lost' ? 'Date Lost' : 'Date Found'}
                                    </dt>
                                    <dd className="mt-0.5 font-medium text-[#0F172A]">
                                        {formatDate(item.eventDate)}
                                    </dd>
                                </div>
                            </div>

                            <div className="flex items-start gap-2.5">
                                <User
                                    size={17}
                                    className="mt-0.5 shrink-0 text-[#0F766E]"
                                    aria-hidden="true"
                                />
                                <div>
                                    <dt className="text-xs font-semibold text-[#64748B] uppercase">
                                        Reported By
                                    </dt>
                                    <dd className="mt-0.5 font-medium text-[#0F172A]">
                                        {item.userId?.name || 'Campus Member'}
                                    </dd>
                                </div>
                            </div>
                        </dl>

                        {/* Owner / Admin Management Controls */}
                        {canManage && (
                            <div className="mt-6 space-y-3 border-t border-[#E2E8F0] pt-5">
                                <p className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
                                    Manage Report
                                </p>
                                <div className="flex flex-wrap gap-2.5">
                                    {item.status !== 'recovered' && (
                                        <Link
                                            to={`/items/${item._id}/edit`}
                                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                                        >
                                            <Edit3 size={15} aria-hidden="true" />
                                            Edit Report
                                        </Link>
                                    )}

                                    {statusActions.map(({ status, label, variant, Icon }) => (
                                        <Button
                                            key={status}
                                            variant={variant}
                                            size="sm"
                                            loading={statusMutation.isPending}
                                            onClick={() => handleStatusChange(status)}
                                        >
                                            <Icon size={15} aria-hidden="true" />
                                            {label}
                                        </Button>
                                    ))}

                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => setDeleteModalOpen(true)}
                                    >
                                        <Trash2 size={15} aria-hidden="true" />
                                        Delete
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Card>

                    {/* AI-Assisted Matching for Owner's Active Lost Report */}
                    {isAuthenticated &&
                        user?.id === ownerId &&
                        item.type === 'lost' &&
                        item.status === 'active' && <LostItemMatchesSection item={item} />}

                    {/* Claim Submission or Review */}
                    {canManage && item.type === 'found' && <ClaimReviewPanel item={item} />}

                    {!canManage && item.type === 'found' && item.status === 'active' && (
                        <>
                            {isAuthenticated ? (
                                <ClaimForm item={item} />
                            ) : (
                                <div className="flex items-start gap-3 rounded-xl border border-[#99F6E4] bg-[#E6F4F1] p-4">
                                    <ShieldCheck
                                        size={19}
                                        className="mt-0.5 shrink-0 text-[#0F766E]"
                                        aria-hidden="true"
                                    />
                                    <div className="space-y-2 text-sm text-[#134E4A]">
                                        <p className="font-semibold">Is this your item?</p>
                                        <p className="text-xs leading-relaxed">
                                            Log in or create an account to submit an ownership
                                            verification claim to the finder.
                                        </p>
                                        <div className="flex flex-wrap gap-2.5 pt-1">
                                            <Link
                                                to="/login"
                                                state={{ from: location }}
                                                className="inline-flex h-8 items-center justify-center rounded-lg bg-[#0F766E] px-3 text-xs font-semibold text-white hover:bg-[#115E59]"
                                            >
                                                Log in to Claim
                                            </Link>
                                            <Link
                                                to="/register"
                                                className="inline-flex h-8 items-center justify-center rounded-lg border border-[#0F766E]/30 bg-white px-3 text-xs font-semibold text-[#0F766E] hover:bg-[#F8FAFC]"
                                            >
                                                Create Account
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            <Modal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                title="Delete item report?"
                description="This removes the report from public search. Items with pending or accepted claims cannot be deleted."
            >
                <div className="flex flex-wrap justify-end gap-2.5">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteModalOpen(false)}
                        disabled={deleteMutation.isPending}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="destructive"
                        size="sm"
                        loading={deleteMutation.isPending}
                        onClick={handleDelete}
                    >
                        {deleteMutation.isPending ? 'Deleting...' : 'Confirm Delete'}
                    </Button>
                </div>
            </Modal>
        </section>
    );
}
