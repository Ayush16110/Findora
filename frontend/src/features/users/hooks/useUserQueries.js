import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { setAuthUser } from '../../../redux/slices/authSlice';
import { addToast } from '../../../redux/slices/uiSlice';
import { userApi } from '../services/userApi';

export const USER_QUERY_KEYS = {
    profile: ['users', 'profile'],
    myItems: (filters) => ['users', 'my-items', filters],
    myClaims: (filters) => ['users', 'my-claims', filters],
};

export function useProfileQuery() {
    return useQuery({
        queryKey: USER_QUERY_KEYS.profile,
        queryFn: async () => {
            const res = await userApi.getProfile();
            return res.data?.user || null;
        },
    });
}

export function useUpdateProfileMutation() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: userApi.updateProfile,
        onSuccess: (res) => {
            const updatedUser = res.data?.user || null;
            if (updatedUser) {
                dispatch(setAuthUser(updatedUser));
                queryClient.setQueryData(USER_QUERY_KEYS.profile, updatedUser);
            }
            dispatch(
                addToast({
                    type: 'success',
                    message: 'Profile updated successfully.',
                })
            );
        },
        onError: (err) => {
            dispatch(
                addToast({
                    type: 'error',
                    message: err.message || 'Failed to update profile.',
                })
            );
        },
    });
}

export function useMyItemsQuery(filters = {}) {
    return useQuery({
        queryKey: USER_QUERY_KEYS.myItems(filters),
        queryFn: async () => {
            const res = await userApi.getMyItems(filters);
            return {
                items: res.data?.items || [],
                pagination: res.data?.pagination || null,
            };
        },
        placeholderData: keepPreviousData,
    });
}

export function useMyClaimsQuery(filters = {}) {
    return useQuery({
        queryKey: USER_QUERY_KEYS.myClaims(filters),
        queryFn: async () => {
            const res = await userApi.getMyClaims(filters);
            return {
                claims: res.data?.claims || [],
                pagination: res.data?.pagination || null,
            };
        },
        placeholderData: keepPreviousData,
    });
}
