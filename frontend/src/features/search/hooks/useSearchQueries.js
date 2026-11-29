import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { searchApi } from '../services/searchApi';

export const SEARCH_QUERY_KEYS = {
    all: ['search'],
    results: (filters) => ['search', 'results', filters],
};

export function useSearchItemsQuery(filters = {}, { enabled = true } = {}) {
    return useQuery({
        queryKey: SEARCH_QUERY_KEYS.results(filters),
        queryFn: async () => {
            const res = await searchApi.searchItems(filters);
            return {
                items: res.data?.items || [],
                pagination: res.data?.pagination || null,
            };
        },
        enabled,
        placeholderData: keepPreviousData,
    });
}
