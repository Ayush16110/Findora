import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { ListSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../features/auth/hooks/useAuth';

export default function AdminRoute({ children }) {
    const { user, isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <ListSkeleton count={2} />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    if (user?.role !== 'admin') {
        return (
            <section className="mx-auto max-w-xl py-8">
                <Card className="border-[#FECACA] bg-white text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FEE2E2] text-[#DC2626]">
                        <ShieldAlert size={22} aria-hidden="true" />
                    </div>
                    <h1 className="mt-4 text-xl font-bold text-[#0F172A]">
                        Administrator Access Required
                    </h1>
                    <p className="mt-2 text-sm text-[#475569]">
                        This moderation console is restricted to verified Findora administrators.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                        <Link
                            to="/dashboard"
                            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#115E59]"
                        >
                            Go to Dashboard
                        </Link>
                        <Link
                            to="/browse"
                            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                            Browse Items
                        </Link>
                    </div>
                </Card>
            </section>
        );
    }

    return children;
}
