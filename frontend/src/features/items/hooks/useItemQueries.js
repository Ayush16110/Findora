import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { addToast } from '../../../redux/slices/uiSlice';
import { itemApi } from '../services/itemApi';

export const ITEM_QUERY_KEYS = {
    all: ['items'],
    list: (filters) => ['items', 'list', filters],
    detail: (id) => ['items', 'detail', id],
};

export function useItemsQuery(filters = {}) {
    return useQuery({
        queryKey: ITEM_QUERY_KEYS.list(filters),
        queryFn: async () => {
            const res = await itemApi.getItems(filters);
            return {
                items: res.data?.items || [],
                pagination: res.data?.pagination || null,
            };
        },
        placeholderData: keepPreviousData,
    });
}

export function useItemDetailQuery(id) {
    return useQuery({
        queryKey: ITEM_QUERY_KEYS.detail(id),
        queryFn: async () => {
            const res = await itemApi.getItemById(id);
            return res.data?.item || null;
        },
        enabled: Boolean(id),
    });
}

export function useCreateItemMutation() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: itemApi.createItem,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ITEM_QUERY_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ['search'] });
            queryClient.invalidateQueries({ queryKey: ['users', 'my-items'] });
            dispatch(
                addToast({
                    type: 'success',
                    message: 'Item report published successfully.',
                })
            );
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Failed to publish item report.',
                })
            );
        },
    });
}

export function useUpdateItemMutation() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: itemApi.updateItem,
        onSuccess: (res, variables) => {
            const updatedItem = res.data?.item || null;
            if (updatedItem) {
                queryClient.setQueryData(ITEM_QUERY_KEYS.detail(variables.id), updatedItem);
            }
            queryClient.invalidateQueries({ queryKey: ITEM_QUERY_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ['search'] });
            queryClient.invalidateQueries({ queryKey: ['users', 'my-items'] });
            dispatch(
                addToast({
                    type: 'success',
                    message: 'Item report updated successfully.',
                })
            );
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Failed to update item report.',
                })
            );
        },
    });
}

export function useDeleteItemMutation() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: itemApi.deleteItem,
        onSuccess: (_, deletedId) => {
            queryClient.removeQueries({ queryKey: ITEM_QUERY_KEYS.detail(deletedId) });
            queryClient.invalidateQueries({ queryKey: ITEM_QUERY_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ['search'] });
            queryClient.invalidateQueries({ queryKey: ['users', 'my-items'] });
            dispatch(
                addToast({
                    type: 'success',
                    message: 'Item report deleted.',
                })
            );
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Failed to delete item report.',
                })
            );
        },
    });
}

export function useUpdateItemStatusMutation() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: itemApi.updateItemStatus,
        onSuccess: (res, variables) => {
            const updatedItem = res.data?.item || null;
            if (updatedItem) {
                queryClient.setQueryData(ITEM_QUERY_KEYS.detail(variables.id), updatedItem);
            }
            queryClient.invalidateQueries({ queryKey: ITEM_QUERY_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ['search'] });
            queryClient.invalidateQueries({ queryKey: ['users', 'my-items'] });
            dispatch(
                addToast({
                    type: 'success',
                    message: `Item marked as ${updatedItem?.status || variables.status}.`,
                })
            );
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Failed to update item status.',
                })
            );
        },
    });
}
