import { ClipboardCheck, PackageSearch, Users } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { ErrorBanner } from '../../../components/ui/FeedbackStates';
import { useAdminOverviewQuery } from '../hooks/useAdminQueries';

export default function AdminOverviewCards() {
    const { data: stats, isLoading, isError, error, refetch } = useAdminOverviewQuery();

    if (isError) {
        return (
            <ErrorBanner
                message={error?.message || 'Unable to load platform overview metrics.'}
                onRetry={() => refetch()}
            />
        );
    }

    const cards = [
        {
            key: 'users',
            label: 'Total Users',
            value: isLoading ? '—' : (stats?.users?.total ?? 0),
            detail: isLoading
                ? 'Loading account counts…'
                : `${stats?.users?.active ?? 0} active • ${stats?.users?.suspended ?? 0} suspended`,
            icon: Users,
            iconClass: 'bg-[#E6F4F1] text-[#0F766E]',
        },
        {
            key: 'items',
            label: 'Total Listings',
            value: isLoading ? '—' : (stats?.items?.total ?? 0),
            detail: isLoading
                ? 'Loading listing counts…'
                : `${stats?.items?.active ?? 0} active • ${stats?.items?.recovered ?? 0} recovered • ${stats?.items?.removed ?? 0} removed`,
            icon: PackageSearch,
            iconClass: 'bg-[#F1F5F9] text-[#334155]',
        },
        {
            key: 'claims',
            label: 'Claims Queue',
            value: isLoading ? '—' : (stats?.claims?.pending ?? 0),
            detail: isLoading
                ? 'Loading claim counts…'
                : `${stats?.claims?.pending ?? 0} pending • ${stats?.claims?.total ?? 0} total`,
            icon: ClipboardCheck,
            iconClass: 'bg-[#FEF3C7] text-[#D97706]',
        },
    ];

    return (
        <div className="grid gap-4 sm:grid-cols-3">
            {cards.map(({ key, label, value, detail, icon: Icon, iconClass }) => (
                <Card key={key} className="p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
                            {label}
                        </span>
                        <span
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${iconClass}`}
                        >
                            <Icon size={16} aria-hidden="true" />
                        </span>
                    </div>
                    <p className="mt-3 text-3xl font-bold text-[#0F172A]">{value}</p>
                    <p className="mt-1 text-xs text-[#475569]">{detail}</p>
                </Card>
            ))}
        </div>
    );
}
