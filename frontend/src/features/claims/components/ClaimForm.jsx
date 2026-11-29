import { useState } from 'react';
import { ShieldCheck, XCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { Card, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { ErrorBanner } from '../../../components/ui/FeedbackStates';
import Modal from '../../../components/ui/Modal';
import Textarea from '../../../components/ui/Textarea';
import { formatDate } from '../../../utils/formatDate';
import { applyServerFieldErrors } from '../../../validation/authValidation';
import { claimMessageRules } from '../../../validation/claimValidation';
import { useMyClaimsQuery } from '../../users/hooks/useUserQueries';
import { useCancelClaimMutation, useCreateClaimMutation } from '../hooks/useClaimQueries';

export default function ClaimForm({ item }) {
    const createMutation = useCreateClaimMutation();
    const cancelMutation = useCancelClaimMutation();
    const myPendingQuery = useMyClaimsQuery({ role: 'claimant', status: 'pending', limit: 50 });

    const [serverError, setServerError] = useState('');
    const [cancelModalOpen, setCancelModalOpen] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors },
    } = useForm({
        defaultValues: { message: '' },
    });

    const existingPendingClaim = (myPendingQuery.data?.claims || []).find((claim) => {
        const claimItemId = typeof claim.itemId === 'object' ? claim.itemId?._id : claim.itemId;
        return claimItemId === item._id;
    });

    async function onSubmit(values) {
        setServerError('');
        try {
            await createMutation.mutateAsync({
                itemId: item._id,
                message: values.message.trim(),
            });
            reset();
        } catch (err) {
            applyServerFieldErrors(err, setError);
            setServerError(err.message || 'Unable to submit claim');
        }
    }

    async function handleCancelPending() {
        if (!existingPendingClaim) return;
        await cancelMutation.mutateAsync(existingPendingClaim._id);
        setCancelModalOpen(false);
    }

    if (existingPendingClaim) {
        return (
            <Card className="border-[#99F6E4] bg-[#E6F4F1]/50 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <ShieldCheck size={18} className="text-[#0F766E]" aria-hidden="true" />
                        <h2 className="text-base font-semibold text-[#0F172A]">
                            Your claim is pending review
                        </h2>
                    </div>
                    <Badge status={existingPendingClaim.status} />
                </div>

                <p className="mt-3 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#334155]">
                    {existingPendingClaim.message}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#475569]">
                        Submitted on {formatDate(existingPendingClaim.createdAt)}
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                            to="/dashboard/claims"
                            className="text-xs font-semibold text-[#0F766E] hover:underline"
                        >
                            View in My Claims
                        </Link>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCancelModalOpen(true)}
                            className="text-[#DC2626] hover:bg-[#FEE2E2]/40"
                        >
                            <XCircle size={14} aria-hidden="true" />
                            Cancel Claim
                        </Button>
                    </div>
                </div>

                <Modal
                    isOpen={cancelModalOpen}
                    onClose={() => setCancelModalOpen(false)}
                    title="Cancel pending claim?"
                    description="You can submit a new claim later if the item is still active."
                >
                    <div className="flex justify-end gap-2.5">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCancelModalOpen(false)}
                            disabled={cancelMutation.isPending}
                        >
                            Keep Claim
                        </Button>
                        <Button
                            variant="destructive"
                            size="sm"
                            loading={cancelMutation.isPending}
                            onClick={handleCancelPending}
                        >
                            {cancelMutation.isPending ? 'Cancelling...' : 'Confirm Cancel'}
                        </Button>
                    </div>
                </Modal>
            </Card>
        );
    }

    return (
        <Card className="p-6">
            <CardHeader>
                <div className="flex items-center gap-2">
                    <ShieldCheck size={18} className="text-[#0F766E]" aria-hidden="true" />
                    <CardTitle>Claim this found item</CardTitle>
                </div>
                <CardDescription>
                    Describe specific identifying details (such as scratches, stickers, lock-screen
                    wallpaper, or contents) so the finder can verify ownership.
                </CardDescription>
            </CardHeader>

            <ErrorBanner message={serverError} />

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <Textarea
                    id="claim-verification-message"
                    label="Ownership Verification Message"
                    rows={4}
                    required
                    placeholder="Explain how you can verify this belongs to you. Avoid sharing full ID or card numbers."
                    hint="10-1000 characters. Only visible to you, the finder, and administrators."
                    error={errors.message?.message}
                    {...register('message', claimMessageRules)}
                />

                <Button type="submit" loading={createMutation.isPending}>
                    {createMutation.isPending ? 'Submitting Claim...' : 'Submit Claim'}
                </Button>
            </form>
        </Card>
    );
}
