import { createContext, useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const refreshUser = useCallback(async () => {
        try {
            const res = await authApi.getMe();
            setUser(res.data?.user || null);
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshUser();
    }, [refreshUser]);

    const login = useCallback(async (credentials) => {
        const res = await authApi.login(credentials);
        const loggedInUser = res.data?.user || null;
        setUser(loggedInUser);
        return loggedInUser;
    }, []);

    const register = useCallback(async (payload) => {
        const res = await authApi.register(payload);
        const createdUser = res.data?.user || null;
        setUser(createdUser);
        return createdUser;
    }, []);

    const logout = useCallback(async () => {
        try {
            await authApi.logout();
        } finally {
            setUser(null);
        }
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                isAuthenticated: Boolean(user),
                setUser,
                login,
                register,
                logout,
                refreshUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
