import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { getHealth } from '../../lib/api/apiClient';
import BrandLogo from '../common/BrandLogo';

export default function Footer() {
    const { user, isAuthenticated, loading: authLoading } = useAuth();
    const isAdmin = !authLoading && isAuthenticated && user?.role === 'admin';

    const { data, isLoading, isError } = useQuery({
        queryKey: ['system', 'health'],
        queryFn: async () => {
            const res = await getHealth();
            return res.data;
        },
        enabled: isAdmin,
        staleTime: 60 * 1000,
        retry: false,
    });

    const isDbConnected = data?.database === 'connected';

    return (
        <footer className="border-t border-[#E2E8F0] bg-white">
            <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="space-y-1.5">
                    <BrandLogo size="sm" />
                    <p className="text-xs text-[#64748B]">
                        Campus-oriented AI-assisted lost &amp; found recovery portal.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
                    <Link to="/" className="hover:text-[#0F766E]">
                        Home
                    </Link>
                    <Link to="/browse" className="hover:text-[#0F766E]">
                        Browse Items
                    </Link>
                    <Link to="/report/lost" className="hover:text-[#0F766E]">
                        Report Lost
                    </Link>
                    <Link to="/dashboard" className="hover:text-[#0F766E]">
                        Dashboard
                    </Link>
                    {isAdmin && (
                        <div
                            className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1"
                            aria-live="polite"
                        >
                            <span
                                className={`h-2 w-2 rounded-full ${
                                    isLoading
                                        ? 'bg-[#94A3B8]'
                                        : isError
                                          ? 'bg-[#DC2626]'
                                          : isDbConnected
                                            ? 'bg-[#16A34A]'
                                            : 'bg-[#F59E0B]'
                                }`}
                                aria-hidden="true"
                            />
                            <span>
                                {isLoading && 'Checking API...'}
                                {isError && 'API Offline'}
                                {!isLoading &&
                                    !isError &&
                                    `API Online • DB ${data?.database || 'unknown'}`}
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </footer>
    );
}
