import {
    ArrowRight,
    ClipboardCheck,
    FileText,
    Plus,
    Search,
    ShieldCheck,
    UserCog,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import { ListSkeleton } from '../../../components/ui/Skeleton';
import { useAuth } from '../../auth/hooks/useAuth';
import {
    useMyClaimsQuery,
    useMyItemsQuery,
    useProfileQuery,
} from '../../users/hooks/useUserQueries';
import { formatDate } from '../../../utils/formatDate';

export default function DashboardPage() {
    const { user } = useAuth();
    const profileQuery = useProfileQuery();
    const itemsQuery = useMyItemsQuery({ limit: 3, page: 1 });
    const claimsQuery = useMyClaimsQuery({ limit: 3, page: 1, role: 'all' });

    const profile = profileQuery.data || user;
    const recentItems = itemsQuery.data?.items || [];
    const totalItems = itemsQuery.data?.pagination?.total ?? 0;
    const recentClaims = claimsQuery.data?.claims || [];
    const totalClaims = claimsQuery.data?.pagination?.total ?? 0;

    return (
        <section className="space-y-8">
            {/* Welcome & Quick Actions */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:flex-row sm:items-center">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                            Welcome, {profile?.name || 'Member'}
                        </h1>
                        {profile?.accountStatus && <Badge status={profile.accountStatus} />}
                    </div>
                    <p className="text-sm text-[#475569]">
                        Track your lost &amp; found reports, review claim activity, and keep your
                        profile updated.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                    <Link
                        to="/report/lost"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#115E59]"
                    >
                        <Plus size={16} aria-hidden="true" />
                        Report Lost
                    </Link>
                    <Link
                        to="/report/found"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                    >
                        <Plus size={16} aria-hidden="true" />
                        Report Found
                    </Link>
                    <Link
                        to="/browse"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                    >
                        <Search size={16} aria-hidden="true" />
                        Browse Items
                    </Link>
                    {profile?.role === 'admin' && (
                        <Link
                            to="/admin"
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#99F6E4] bg-[#E6F4F1] px-4 text-sm font-semibold text-[#0F766E] transition-colors hover:bg-[#CCFBF1]"
                        >
                            <ShieldCheck size={16} aria-hidden="true" />
                            Admin Console
                        </Link>
                    )}
                </div>
            </div>

            {/* Activity Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
                <Link
                    to="/dashboard/reports"
                    className="group rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-colors hover:border-[#0F766E]"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
                            My Reports
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F4F1] text-[#0F766E]">
                            <FileText size={16} aria-hidden="true" />
                        </span>
                    </div>
                    <p className="mt-3 text-3xl font-bold text-[#0F172A]">
                        {itemsQuery.isLoading ? '—' : totalItems}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                        Manage reports
                        <ArrowRight size={13} aria-hidden="true" />
                    </p>
                </Link>

                <Link
                    to="/dashboard/claims"
                    className="group rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-colors hover:border-[#0F766E]"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
                            Claims Activity
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
                            <ClipboardCheck size={16} aria-hidden="true" />
                        </span>
                    </div>
                    <p className="mt-3 text-3xl font-bold text-[#0F172A]">
                        {claimsQuery.isLoading ? '—' : totalClaims}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                        Review claims
                        <ArrowRight size={13} aria-hidden="true" />
                    </p>
                </Link>

                <Link
                    to="/dashboard/profile"
                    className="group rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-colors hover:border-[#0F766E]"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
                            Account Role
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#334155]">
                            <UserCog size={16} aria-hidden="true" />
                        </span>
                    </div>
                    <p className="mt-3 text-xl font-bold capitalize text-[#0F172A]">
                        {profile?.role || 'user'}
                    </p>
                    <p className="mt-1 text-xs text-[#475569]">{profile?.email}</p>
                </Link>
            </div>

            {/* Recent Reports & Claims */}
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-semibold text-[#0F172A]">Recent Reports</h2>
                            <p className="text-xs text-[#64748B]">
                                Latest lost and found items you posted
                            </p>
                        </div>
                        <Link
                            to="/dashboard/reports"
                            className="text-xs font-semibold text-[#0F766E] hover:underline"
                        >
                            View all
                        </Link>
                    </div>

                    {itemsQuery.isError && (
                        <ErrorBanner
                            message={itemsQuery.error?.message || 'Unable to load reports'}
                            onRetry={() => itemsQuery.refetch()}
                        />
                    )}

                    {itemsQuery.isLoading && <ListSkeleton count={2} />}

                    {!itemsQuery.isLoading && !itemsQuery.isError && recentItems.length === 0 && (
                        <EmptyState
                            icon={FileText}
                            title="No reports yet"
                            description="Lost and found reports you submit will appear here."
                        />
                    )}

                    {!itemsQuery.isLoading && recentItems.length > 0 && (
                        <ul className="divide-y divide-[#E2E8F0]">
                            {recentItems.map((item) => (
                                <li
                                    key={item._id}
                                    className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="min-w-0">
                                        <Link
                                            to={`/items/${item._id}`}
                                            className="block truncate text-sm font-semibold text-[#0F172A] hover:text-[#0F766E]"
                                        >
                                            {item.title}
                                        </Link>
                                        <p className="text-xs text-[#64748B]">
                                            {item.category} • {item.location} •{' '}
                                            {formatDate(item.eventDate)}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                        <Badge status={item.type} />
                                        <Badge status={item.status} />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                <Card>
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-semibold text-[#0F172A]">Recent Claims</h2>
                            <p className="text-xs text-[#64748B]">
                                Claims submitted or received for review
                            </p>
                        </div>
                        <Link
                            to="/dashboard/claims"
                            className="text-xs font-semibold text-[#0F766E] hover:underline"
                        >
                            View all
                        </Link>
                    </div>

                    {claimsQuery.isError && (
                        <ErrorBanner
                            message={claimsQuery.error?.message || 'Unable to load claims'}
                            onRetry={() => claimsQuery.refetch()}
                        />
                    )}

                    {claimsQuery.isLoading && <ListSkeleton count={2} />}

                    {!claimsQuery.isLoading &&
                        !claimsQuery.isError &&
                        recentClaims.length === 0 && (
                            <EmptyState
                                icon={ClipboardCheck}
                                title="No claims activity"
                                description="Claims submitted on found items or received on your listings appear here."
                            />
                        )}

                    {!claimsQuery.isLoading && recentClaims.length > 0 && (
                        <ul className="divide-y divide-[#E2E8F0]">
                            {recentClaims.map((claim) => {
                                const claimItemId =
                                    typeof claim.itemId === 'object'
                                        ? claim.itemId?._id
                                        : claim.itemId;
                                return (
                                    <li
                                        key={claim._id}
                                        className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                    >
                                        <div className="min-w-0">
                                            {claimItemId ? (
                                                <Link
                                                    to={`/items/${claimItemId}`}
                                                    className="block truncate text-sm font-semibold text-[#0F172A] hover:text-[#0F766E]"
                                                >
                                                    {claim.itemId?.title || 'Found Item'}
                                                </Link>
                                            ) : (
                                                <p className="truncate text-sm font-semibold text-[#0F172A]">
                                                    {claim.itemId?.title || 'Found Item'}
                                                </p>
                                            )}
                                            <p className="truncate text-xs text-[#64748B]">
                                                {claim.message}
                                            </p>
                                        </div>
                                        <Badge status={claim.status} className="shrink-0" />
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Card>
            </div>
        </section>
    );
}
