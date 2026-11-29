import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import {
    clearAuth,
    selectAuthChecked,
    selectCurrentUser,
    selectIsAuthenticated,
    setAuthUser,
} from '../../../redux/slices/authSlice';
import { addToast } from '../../../redux/slices/uiSlice';
import { authApi } from '../services/authApi';

export function useAuth() {
    const dispatch = useDispatch();
    const queryClient = useQueryClient();
    const user = useSelector(selectCurrentUser);
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const authChecked = useSelector(selectAuthChecked);

    const loginMutation = useMutation({
        mutationFn: authApi.login,
        onSuccess: (res) => {
            const loggedInUser = res.data?.user || null;
            dispatch(setAuthUser(loggedInUser));
            queryClient.invalidateQueries({ queryKey: ['users'] });
            dispatch(
                addToast({
                    type: 'success',
                    message: `Welcome back${loggedInUser?.name ? `, ${loggedInUser.name}` : ''}.`,
                })
            );
        },
    });

    const registerMutation = useMutation({
        mutationFn: authApi.register,
        onSuccess: (res) => {
            const createdUser = res.data?.user || null;
            dispatch(setAuthUser(createdUser));
            queryClient.invalidateQueries({ queryKey: ['users'] });
            dispatch(
                addToast({
                    type: 'success',
                    message: 'Account created! Welcome to Findora.',
                })
            );
        },
    });

    const logoutMutation = useMutation({
        mutationFn: authApi.logout,
        onSettled: () => {
            dispatch(clearAuth());
            queryClient.removeQueries({ queryKey: ['users'] });
            queryClient.removeQueries({ queryKey: ['matches'] });
            queryClient.removeQueries({ queryKey: ['claims'] });
            queryClient.removeQueries({ queryKey: ['admin'] });
        },
        onSuccess: () => {
            dispatch(addToast({ type: 'info', message: 'You have been logged out.' }));
        },
    });

    return {
        user,
        isAuthenticated,
        loading: !authChecked,
        loginMutation,
        registerMutation,
        logoutMutation,
    };
}
