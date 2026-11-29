import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { addToast } from '../../../redux/slices/uiSlice';
import { claimApi } from '../services/claimApi';

export const CLAIM_QUERY_KEYS = {
    all: ['claims'],
    detail: (id) => ['claims', 'detail', id],
    byItem: (itemId, filters) => ['claims', 'item', itemId, filters],
};

export function useClaimDetailQuery(id) {
    return useQuery({
        queryKey: CLAIM_QUERY_KEYS.detail(id),
        queryFn: async () => {
            const res = await claimApi.getClaimById(id);
            return res.data?.claim || null;
        },
        enabled: Boolean(id),
    });
}

export function useItemClaimsQuery(itemId, filters = {}, { enabled = true } = {}) {
    return useQuery({
        queryKey: CLAIM_QUERY_KEYS.byItem(itemId, filters),
        queryFn: async () => {
            const res = await claimApi.getClaimsByItem({ itemId, ...filters });
            return {
                claims: res.data?.claims || [],
                pagination: res.data?.pagination || null,
            };
        },
        enabled: Boolean(itemId) && enabled,
        placeholderData: keepPreviousData,
    });
}

export function useCreateClaimMutation() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: claimApi.createClaim,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: CLAIM_QUERY_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ['users', 'my-claims'] });
            dispatch(
                addToast({
                    type: 'success',
                    message: 'Claim submitted! The listing owner will review your verification.',
                })
            );
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Unable to submit claim.',
                })
            );
        },
    });
}

export function useDecideClaimStatusMutation() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: claimApi.decideClaimStatus,
        onSuccess: (res, variables) => {
            queryClient.invalidateQueries({ queryKey: CLAIM_QUERY_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ['users', 'my-claims'] });
            queryClient.invalidateQueries({ queryKey: ['items'] });
            queryClient.invalidateQueries({ queryKey: ['search'] });
            queryClient.invalidateQueries({ queryKey: ['users', 'my-items'] });

            const decidedStatus = res.data?.claim?.status || variables.status;
            dispatch(
                addToast({
                    type: 'success',
                    message:
                        decidedStatus === 'accepted'
                            ? 'Claim accepted. Item is now marked as claimed.'
                            : 'Claim rejected.',
                })
            );
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Unable to update claim decision.',
                })
            );
        },
    });
}

export function useCancelClaimMutation() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: claimApi.cancelClaim,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: CLAIM_QUERY_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ['users', 'my-claims'] });
            dispatch(
                addToast({
                    type: 'info',
                    message: 'Your pending claim has been cancelled.',
                })
            );
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Unable to cancel claim.',
                })
            );
        },
    });
}
