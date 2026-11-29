import { useState } from 'react';
import { LogOut, Menu, User, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/useAuth';
import BrandLogo from '../common/BrandLogo';
import Button from '../ui/Button';

const linkClasses = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
        isActive
            ? 'bg-[#E6F4F1] font-semibold text-[#0F766E]'
            : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
    }`;

export default function Navbar() {
    const { user, isAuthenticated, loading, logoutMutation } = useAuth();
    const [mobileOpen, setMobileOpen] = useState(false);
    const navigate = useNavigate();

    async function handleLogout() {
        try {
            await logoutMutation.mutateAsync();
        } finally {
            setMobileOpen(false);
            navigate('/login');
        }
    }

    const initial = (user?.name || 'U').charAt(0).toUpperCase();

    return (
        <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
                <Link
                    to="/"
                    className="rounded-lg focus-visible:outline-2 focus-visible:outline-[#0F766E]"
                    onClick={() => setMobileOpen(false)}
                >
                    <BrandLogo />
                </Link>

                {/* Desktop Navigation */}
                <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
                    <NavLink to="/browse" className={linkClasses}>
                        Browse Items
                    </NavLink>
                    <NavLink to="/report/lost" className={linkClasses}>
                        Report Lost
                    </NavLink>
                    <NavLink to="/report/found" className={linkClasses}>
                        Report Found
                    </NavLink>
                    {!isAuthenticated && (
                        <a
                            href="/#how-it-works"
                            className="rounded-lg px-3 py-2 text-sm font-medium text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                        >
                            How It Works
                        </a>
                    )}
                    {!loading && isAuthenticated && (
                        <>
                            <NavLink to="/dashboard" end className={linkClasses}>
                                Dashboard
                            </NavLink>
                            <NavLink to="/dashboard/reports" className={linkClasses}>
                                My Reports
                            </NavLink>
                            <NavLink to="/dashboard/claims" className={linkClasses}>
                                My Claims
                            </NavLink>
                            {user?.role === 'admin' && (
                                <NavLink to="/admin" className={linkClasses}>
                                    Admin
                                </NavLink>
                            )}
                        </>
                    )}
                </nav>

                {/* Desktop Right Actions */}
                <div className="hidden items-center gap-2.5 lg:flex">
                    {!loading && isAuthenticated && (
                        <>
                            <Link
                                to="/dashboard/profile"
                                className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] py-1 pl-1.5 pr-3 text-sm font-medium text-[#0F172A] transition-colors hover:border-[#CBD5E1]"
                                aria-label="View profile"
                            >
                                <span
                                    className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0F766E] text-xs font-bold text-white"
                                    aria-hidden="true"
                                >
                                    {initial}
                                </span>
                                <span className="max-w-[140px] truncate">{user?.name}</span>
                            </Link>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleLogout}
                                loading={logoutMutation.isPending}
                            >
                                <LogOut size={15} aria-hidden="true" />
                                Logout
                            </Button>
                        </>
                    )}
                    {!loading && !isAuthenticated && (
                        <>
                            <Link
                                to="/login"
                                className="rounded-lg px-3 py-2 text-sm font-semibold text-[#334155] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                            >
                                Login
                            </Link>
                            <Link
                                to="/register"
                                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0F766E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#115E59]"
                            >
                                Sign Up
                            </Link>
                        </>
                    )}
                </div>

                {/* Mobile Menu Button */}
                <button
                    type="button"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#334155] hover:bg-[#F1F5F9] lg:hidden"
                    onClick={() => setMobileOpen((prev) => !prev)}
                    aria-expanded={mobileOpen}
                    aria-controls="mobile-nav-menu"
                    aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                >
                    {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </div>

            {/* Mobile Navigation Drawer */}
            {mobileOpen && (
                <div
                    id="mobile-nav-menu"
                    className="border-t border-[#E2E8F0] bg-white px-4 py-4 lg:hidden"
                >
                    <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                        <NavLink
                            to="/browse"
                            className={linkClasses}
                            onClick={() => setMobileOpen(false)}
                        >
                            Browse Items
                        </NavLink>
                        <NavLink
                            to="/report/lost"
                            className={linkClasses}
                            onClick={() => setMobileOpen(false)}
                        >
                            Report Lost
                        </NavLink>
                        <NavLink
                            to="/report/found"
                            className={linkClasses}
                            onClick={() => setMobileOpen(false)}
                        >
                            Report Found
                        </NavLink>
                        {!isAuthenticated && (
                            <a
                                href="/#how-it-works"
                                onClick={() => setMobileOpen(false)}
                                className="rounded-lg px-3 py-2 text-sm font-medium text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                            >
                                How It Works
                            </a>
                        )}
                        {!loading && isAuthenticated && (
                            <>
                                <NavLink
                                    to="/dashboard"
                                    end
                                    className={linkClasses}
                                    onClick={() => setMobileOpen(false)}
                                >
                                    Dashboard
                                </NavLink>
                                <NavLink
                                    to="/dashboard/reports"
                                    className={linkClasses}
                                    onClick={() => setMobileOpen(false)}
                                >
                                    My Reports
                                </NavLink>
                                <NavLink
                                    to="/dashboard/claims"
                                    className={linkClasses}
                                    onClick={() => setMobileOpen(false)}
                                >
                                    My Claims
                                </NavLink>
                                {user?.role === 'admin' && (
                                    <NavLink
                                        to="/admin"
                                        className={linkClasses}
                                        onClick={() => setMobileOpen(false)}
                                    >
                                        Admin
                                    </NavLink>
                                )}
                                <NavLink
                                    to="/dashboard/profile"
                                    className={linkClasses}
                                    onClick={() => setMobileOpen(false)}
                                >
                                    Profile
                                </NavLink>
                                <div className="mt-3 flex items-center justify-between border-t border-[#E2E8F0] pt-3">
                                    <span className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A]">
                                        <User size={16} className="text-[#0F766E]" />
                                        {user?.name}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleLogout}
                                        loading={logoutMutation.isPending}
                                    >
                                        <LogOut size={15} aria-hidden="true" />
                                        Logout
                                    </Button>
                                </div>
                            </>
                        )}
                        {!loading && !isAuthenticated && (
                            <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3">
                                <Link
                                    to="/login"
                                    onClick={() => setMobileOpen(false)}
                                    className="inline-flex h-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A]"
                                >
                                    Login
                                </Link>
                                <Link
                                    to="/register"
                                    onClick={() => setMobileOpen(false)}
                                    className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0F766E] px-4 text-sm font-semibold text-white"
                                >
                                    Sign Up
                                </Link>
                            </div>
                        )}
                    </nav>
                </div>
            )}
        </header>
    );
}
