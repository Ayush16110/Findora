import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
    const { user, isAuthenticated, loading, logout } = useAuth();
    const [loggingOut, setLoggingOut] = useState(false);
    const navigate = useNavigate();

    async function handleLogout() {
        setLoggingOut(true);
        try {
            await logout();
            navigate('/login');
        } finally {
            setLoggingOut(false);
        }
    }

    const initial = (user?.name || 'U').charAt(0).toUpperCase();

    return (
        <header className="navbar">
            <div className="container navbar-inner">
                <Link to="/" className="brand">
                    <span className="brand-mark" aria-hidden="true">
                        F
                    </span>
                    <span>Findora</span>
                </Link>

                <nav aria-label="Main navigation" className="nav-links">
                    <NavLink to="/" end>
                        Home
                    </NavLink>
                    {!loading && isAuthenticated && (
                        <>
                            <NavLink to="/dashboard">Dashboard</NavLink>
                            <NavLink to="/my-items">My Items</NavLink>
                            <NavLink to="/my-claims">My Claims</NavLink>
                            <div className="nav-user-chip" aria-label="Signed in user">
                                <span className="nav-avatar" aria-hidden="true">
                                    {initial}
                                </span>
                                <span>{user?.name}</span>
                            </div>
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={handleLogout}
                                disabled={loggingOut}
                            >
                                {loggingOut ? 'Logging out...' : 'Logout'}
                            </button>
                        </>
                    )}
                    {!loading && !isAuthenticated && (
                        <>
                            <NavLink to="/login">Login</NavLink>
                            <NavLink to="/register" className="btn btn-primary btn-sm nav-cta">
                                Register
                            </NavLink>
                        </>
                    )}
                </nav>
            </div>
        </header>
    );
}
