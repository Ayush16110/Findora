import { Navigate, useLocation } from 'react-router-dom';
import { ListSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../features/auth/hooks/useAuth';

export default function ProtectedRoute({ children }) {
    const { isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <ListSkeleton count={2} />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    return children;
}
