import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import { CardSkeleton } from '../../../components/ui/Skeleton';
import { useAuth } from '../../auth/hooks/useAuth';
import ItemForm from '../components/ItemForm';
import { useItemDetailQuery, useUpdateItemMutation } from '../hooks/useItemQueries';

export default function EditItemPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { data: item, isLoading, isError, error, refetch } = useItemDetailQuery(id);
    const updateMutation = useUpdateItemMutation();

    if (isLoading) {
        return <CardSkeleton lines={5} />;
    }

    if (isError) {
        return (
            <ErrorBanner
                message={error?.message || 'Unable to load item for editing'}
                onRetry={() => refetch()}
            />
        );
    }

    if (!item) {
        return null;
    }

    const ownerId = typeof item.userId === 'object' ? item.userId?._id : item.userId;
    const canManage = user?.id === ownerId || user?.role === 'admin';

    if (!canManage) {
        return (
            <EmptyState
                title="Permission denied"
                description="Only the report owner or an administrator can edit this listing."
                action={
                    <Link
                        to={`/items/${id}`}
                        className="text-sm font-semibold text-[#0F766E] hover:underline"
                    >
                        Back to Item Details
                    </Link>
                }
            />
        );
    }

    if (item.status === 'recovered') {
        return (
            <EmptyState
                title="Report is recovered"
                description="Recovered item reports are closed to edits."
                action={
                    <Link
                        to={`/items/${id}`}
                        className="text-sm font-semibold text-[#0F766E] hover:underline"
                    >
                        Back to Item Details
                    </Link>
                }
            />
        );
    }

    async function handleUpdate(formData) {
        await updateMutation.mutateAsync({ id: item._id, data: formData });
        navigate(`/items/${item._id}`, { replace: true });
    }

    return (
        <section className="mx-auto max-w-3xl space-y-6">
            <div>
                <Link
                    to={`/items/${item._id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline"
                >
                    <ArrowLeft size={16} aria-hidden="true" />
                    Back to Item Details
                </Link>
                <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                    Edit Item Report
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                    Update the description, location, date, or photo for this report.
                </p>
            </div>

            <ItemForm
                mode="edit"
                itemType={item.type}
                initialItem={item}
                submitting={updateMutation.isPending}
                onSubmit={handleUpdate}
                onCancel={() => navigate(`/items/${item._id}`)}
            />
        </section>
    );
}
