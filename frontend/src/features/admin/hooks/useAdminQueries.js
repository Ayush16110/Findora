import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { addToast } from '../../../redux/slices/uiSlice';
import { adminApi } from '../services/adminApi';

export const ADMIN_QUERY_KEYS = {
    all: ['admin'],
    overview: ['admin', 'overview'],
    users: (filters) => ['admin', 'users', filters],
    items: (filters) => ['admin', 'items', filters],
};

export function useAdminOverviewQuery() {
    return useQuery({
        queryKey: ADMIN_QUERY_KEYS.overview,
        queryFn: async () => {
            const res = await adminApi.getOverview();
            return res.data?.stats || null;
        },
    });
}

export function useAdminUsersQuery(filters = {}) {
    return useQuery({
        queryKey: ADMIN_QUERY_KEYS.users(filters),
        queryFn: async () => {
            const res = await adminApi.getUsers(filters);
            return {
                users: res.data?.users || [],
                pagination: res.data?.pagination || null,
            };
        },
        placeholderData: keepPreviousData,
    });
}

export function useAdminItemsQuery(filters = {}) {
    return useQuery({
        queryKey: ADMIN_QUERY_KEYS.items(filters),
        queryFn: async () => {
            const res = await adminApi.getItems(filters);
            return {
                items: res.data?.items || [],
                pagination: res.data?.pagination || null,
            };
        },
        placeholderData: keepPreviousData,
    });
}

export function useUpdateUserStatusMutation() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: adminApi.updateUserStatus,
        onSuccess: (res, variables) => {
            const nextStatus = res.data?.user?.accountStatus || variables.accountStatus;
            queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
            queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.overview });
            dispatch(
                addToast({
                    type: 'success',
                    message:
                        nextStatus === 'suspended'
                            ? 'User account suspended.'
                            : 'User account restored.',
                })
            );
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Failed to update user account status.',
                })
            );
        },
    });
}

export function useRemoveAdminItemMutation() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: adminApi.removeItem,
        onSuccess: (_, removedItemId) => {
            queryClient.removeQueries({ queryKey: ['items', 'detail', removedItemId] });
            queryClient.invalidateQueries({ queryKey: ['admin', 'items'] });
            queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.overview });
            queryClient.invalidateQueries({ queryKey: ['items'] });
            queryClient.invalidateQueries({ queryKey: ['search'] });
            queryClient.invalidateQueries({ queryKey: ['users', 'my-items'] });
            queryClient.invalidateQueries({ queryKey: ['claims'] });
            queryClient.invalidateQueries({ queryKey: ['users', 'my-claims'] });
            dispatch(
                addToast({
                    type: 'success',
                    message: 'Listing removed and pending claims closed.',
                })
            );
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Failed to remove item listing.',
                })
            );
        },
    });
}
