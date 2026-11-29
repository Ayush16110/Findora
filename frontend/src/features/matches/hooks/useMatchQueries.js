import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { addToast } from '../../../redux/slices/uiSlice';
import { matchApi } from '../services/matchApi';

export const MATCH_QUERY_KEYS = {
    all: ['matches'],
    byLostItem: (lostItemId) => ['matches', 'lost-item', lostItemId],
};

export function useFindMatchesMutation(lostItemId) {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    // Never auto-fetches on mount; reads session results populated by explicit trigger
    const cachedQuery = useQuery({
        queryKey: MATCH_QUERY_KEYS.byLostItem(lostItemId),
        queryFn: () => null,
        enabled: false,
    });

    const mutation = useMutation({
        mutationKey: MATCH_QUERY_KEYS.byLostItem(lostItemId),
        mutationFn: async () => {
            const res = await matchApi.findMatchesForLostItem(lostItemId);
            return {
                sourceItemId: res.data?.sourceItemId || lostItemId,
                candidateCount: res.data?.candidateCount ?? 0,
                matches: res.data?.matches || [],
            };
        },
        onSuccess: (data) => {
            queryClient.setQueryData(MATCH_QUERY_KEYS.byLostItem(lostItemId), data);
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Unable to compute potential matches right now.',
                })
            );
        },
    });

    return {
        ...mutation,
        matchResult: mutation.data ?? cachedQuery.data ?? null,
    };
}
