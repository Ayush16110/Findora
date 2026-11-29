import { useState } from 'react';
import { Ban, Calendar, Mail, RotateCcw, Search, UserCheck, Users } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState, ErrorBanner } from '../../../components/ui/FeedbackStates';
import Input from '../../../components/ui/Input';
import Modal from '../../../components/ui/Modal';
import Pagination from '../../../components/ui/Pagination';
import Select from '../../../components/ui/Select';
import { ListSkeleton } from '../../../components/ui/Skeleton';
import { formatDate } from '../../../utils/formatDate';
import { useAdminUsersQuery, useUpdateUserStatusMutation } from '../hooks/useAdminQueries';

const LIMIT = 10;

export default function AdminUsersSection({ currentUser }) {
    const [filters, setFilters] = useState({
        q: '',
        role: '',
        accountStatus: '',
        page: 1,
    });
    const [searchInput, setSearchInput] = useState('');
    const [pendingAction, setPendingAction] = useState(null);

    const { data, isLoading, isError, error, refetch } = useAdminUsersQuery({
        ...filters,
        limit: LIMIT,
    });
    const updateStatusMutation = useUpdateUserStatusMutation();

    const users = data?.users || [];
    const pagination = data?.pagination || null;
    const hasActiveFilters = Boolean(filters.q || filters.role || filters.accountStatus);

    function handleSearchSubmit(e) {
        e.preventDefault();
        setFilters((prev) => ({ ...prev, q: searchInput.trim(), page: 1 }));
    }

    function handleFilterChange(e) {
        const { name, value } = e.target;
        setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
    }

    function resetFilters() {
        setSearchInput('');
        setFilters({ q: '', role: '', accountStatus: '', page: 1 });
    }

    async function handleConfirmStatusChange() {
        if (!pendingAction) return;
        const { user, nextStatus } = pendingAction;
        try {
            await updateStatusMutation.mutateAsync({
                id: user._id || user.id,
                accountStatus: nextStatus,
            });
            setPendingAction(null);
        } catch {
            // Error toast is dispatched by mutation hook
        }
    }

    return (
        <div className="space-y-5">
            <form
                onSubmit={handleSearchSubmit}
                className="flex flex-wrap items-end gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs"
                role="search"
                aria-label="Filter users"
            >
                <div className="min-w-[220px] flex-1">
                    <Input
                        id="admin-users-search"
                        label="Search Users"
                        type="search"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Search by name or email..."
                    />
                </div>

                <div className="min-w-[150px] sm:w-44">
                    <Select
                        id="admin-users-role"
                        name="role"
                        label="Role"
                        value={filters.role}
                        onChange={handleFilterChange}
                    >
                        <option value="">All roles</option>
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                    </Select>
                </div>

                <div className="min-w-[160px] sm:w-44">
                    <Select
                        id="admin-users-status"
                        name="accountStatus"
                        label="Account Status"
                        value={filters.accountStatus}
                        onChange={handleFilterChange}
                    >
                        <option value="">All statuses</option>
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                    </Select>
                </div>

                <div className="flex items-center gap-2">
                    <Button type="submit" size="sm">
                        <Search size={14} aria-hidden="true" />
                        Apply
                    </Button>
                    {hasActiveFilters && (
                        <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                            <RotateCcw size={14} aria-hidden="true" />
                            Reset
                        </Button>
                    )}
                </div>
            </form>

            {isError && (
                <ErrorBanner
                    message={error?.message || 'Failed to load user accounts.'}
                    onRetry={() => refetch()}
                />
            )}

            {isLoading && <ListSkeleton count={3} />}

            {!isLoading && !isError && users.length === 0 && (
                <EmptyState
                    icon={Users}
                    title="No matching users"
                    description={
                        hasActiveFilters
                            ? 'No accounts match your search or filter criteria.'
                            : 'Registered accounts will appear here.'
                    }
                    action={
                        hasActiveFilters ? (
                            <Button variant="outline" size="sm" onClick={resetFilters}>
                                Clear Filters
                            </Button>
                        ) : null
                    }
                />
            )}

            {!isLoading && users.length > 0 && (
                <>
                    <div className="grid gap-3.5">
                        {users.map((account) => {
                            const accountId = account._id || account.id;
                            const isSelf = accountId === currentUser?.id;
                            const isSuspended = account.accountStatus === 'suspended';

                            return (
                                <Card key={accountId} className="p-4 sm:p-5">
                                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                        <div className="min-w-0 space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="truncate text-base font-semibold text-[#0F172A]">
                                                    {account.name}
                                                </h3>
                                                <Badge status={account.role} />
                                                <Badge status={account.accountStatus} />
                                                {isSelf && (
                                                    <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold text-[#475569]">
                                                        You
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569]">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Mail size={13} aria-hidden="true" />
                                                    <span>{account.email}</span>
                                                </span>
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Calendar size={13} aria-hidden="true" />
                                                    <span>
                                                        Joined {formatDate(account.createdAt)}
                                                    </span>
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            {isSelf ? (
                                                <span className="text-xs font-medium text-[#64748B]">
                                                    Current session protected
                                                </span>
                                            ) : isSuspended ? (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        setPendingAction({
                                                            user: account,
                                                            nextStatus: 'active',
                                                        })
                                                    }
                                                >
                                                    <UserCheck size={14} aria-hidden="true" />
                                                    Restore Account
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant="destructive"
                                                    size="sm"
                                                    onClick={() =>
                                                        setPendingAction({
                                                            user: account,
                                                            nextStatus: 'suspended',
                                                        })
                                                    }
                                                >
                                                    <Ban size={14} aria-hidden="true" />
                                                    Suspend Account
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>

                    <Pagination
                        pagination={pagination}
                        onPageChange={(nextPage) =>
                            setFilters((prev) => ({ ...prev, page: nextPage }))
                        }
                    />
                </>
            )}

            <Modal
                isOpen={Boolean(pendingAction)}
                onClose={() => !updateStatusMutation.isPending && setPendingAction(null)}
                title={
                    pendingAction?.nextStatus === 'suspended'
                        ? 'Suspend User Account'
                        : 'Restore User Account'
                }
                description={
                    pendingAction?.nextStatus === 'suspended'
                        ? `Suspending ${pendingAction?.user?.name || 'this user'} immediately prevents them from logging in or using authenticated endpoints.`
                        : `Restoring ${pendingAction?.user?.name || 'this user'} allows them to sign in and submit reports or claims again.`
                }
            >
                <div className="flex justify-end gap-2.5">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={updateStatusMutation.isPending}
                        onClick={() => setPendingAction(null)}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant={
                            pendingAction?.nextStatus === 'suspended' ? 'destructive' : 'primary'
                        }
                        size="sm"
                        loading={updateStatusMutation.isPending}
                        onClick={handleConfirmStatusChange}
                    >
                        {pendingAction?.nextStatus === 'suspended'
                            ? 'Confirm Suspend'
                            : 'Confirm Restore'}
                    </Button>
                </div>
            </Modal>
        </div>
    );
}
