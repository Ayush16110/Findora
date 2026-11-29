import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Provider, useDispatch } from 'react-redux';
import { authApi } from '../features/auth/services/authApi';
import { clearAuth, setAuthUser } from '../redux/slices/authSlice';
import { queryClient } from '../lib/queryClient';
import { store } from '../redux/store';

function AuthInitializer({ children }) {
    const dispatch = useDispatch();

    useEffect(() => {
        let active = true;

        authApi
            .getMe()
            .then((res) => {
                if (active) {
                    dispatch(setAuthUser(res.data?.user || null));
                }
            })
            .catch(() => {
                if (active) {
                    dispatch(clearAuth());
                }
            });

        return () => {
            active = false;
        };
    }, [dispatch]);

    return children;
}

export function AppProviders({ children }) {
    return (
        <Provider store={store}>
            <QueryClientProvider client={queryClient}>
                <AuthInitializer>{children}</AuthInitializer>
            </QueryClientProvider>
        </Provider>
    );
}
