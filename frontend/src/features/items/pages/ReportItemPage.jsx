import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import ItemForm from '../components/ItemForm';
import { useCreateItemMutation } from '../hooks/useItemQueries';

export default function ReportItemPage({ itemType = 'lost' }) {
    const navigate = useNavigate();
    const createMutation = useCreateItemMutation();
    const isLost = itemType === 'lost';

    async function handleCreate(formData) {
        const res = await createMutation.mutateAsync(formData);
        const createdId = res.data?.item?._id;
        navigate(createdId ? `/items/${createdId}` : '/dashboard/reports', { replace: true });
    }

    return (
        <section className="mx-auto max-w-3xl space-y-6">
            <div>
                <Link
                    to="/browse"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline"
                >
                    <ArrowLeft size={16} aria-hidden="true" />
                    Back to Browse
                </Link>
                <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                    {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                    {isLost
                        ? 'Provide accurate details so finders and AI matching can help locate your belonging.'
                        : 'Publish what you found so the rightful owner can discover it and verify ownership.'}
                </p>
            </div>

            <ItemForm
                mode="create"
                itemType={itemType}
                submitting={createMutation.isPending}
                onSubmit={handleCreate}
                onCancel={() => navigate(-1)}
            />
        </section>
    );
}
