import {
    AlertCircle,
    CheckCircle2,
    Clock,
    PackageCheck,
    Search,
    ShieldCheck,
    Sparkles,
    Trash2,
    User,
    XCircle,
} from 'lucide-react';

const BADGE_STYLES = {
    active: {
        label: 'Active',
        classes: 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]',
        Icon: CheckCircle2,
    },
    accepted: {
        label: 'Accepted',
        classes: 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]',
        Icon: CheckCircle2,
    },
    recovered: {
        label: 'Recovered',
        classes: 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]',
        Icon: PackageCheck,
    },
    found: {
        label: 'Found',
        classes: 'border-[#99F6E4] bg-[#E6F4F1] text-[#0F766E]',
        Icon: PackageCheck,
    },
    'potential-match': {
        label: 'Potential Match',
        classes: 'border-[#99F6E4] bg-[#E6F4F1] text-[#0F766E]',
        Icon: Sparkles,
    },
    pending: {
        label: 'Pending',
        classes: 'border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]',
        Icon: Clock,
    },
    claimed: {
        label: 'Claimed',
        classes: 'border-[#BFDBFE] bg-[#DBEAFE] text-[#1E40AF]',
        Icon: Clock,
    },
    lost: {
        label: 'Lost',
        classes: 'border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]',
        Icon: Search,
    },
    rejected: {
        label: 'Rejected',
        classes: 'border-[#FECACA] bg-[#FEE2E2] text-[#991B1B]',
        Icon: XCircle,
    },
    suspended: {
        label: 'Suspended',
        classes: 'border-[#FECACA] bg-[#FEE2E2] text-[#991B1B]',
        Icon: AlertCircle,
    },
    closed: {
        label: 'Closed',
        classes: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]',
        Icon: XCircle,
    },
    cancelled: {
        label: 'Cancelled',
        classes: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]',
        Icon: XCircle,
    },
    admin: {
        label: 'Admin',
        classes: 'border-[#99F6E4] bg-[#E6F4F1] text-[#0F766E]',
        Icon: ShieldCheck,
    },
    user: {
        label: 'User',
        classes: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]',
        Icon: User,
    },
    removed: {
        label: 'Removed',
        classes: 'border-[#FECACA] bg-[#FEE2E2] text-[#991B1B]',
        Icon: Trash2,
    },
    high: {
        label: 'High Similarity',
        classes: 'border-[#99F6E4] bg-[#E6F4F1] text-[#0F766E]',
        Icon: Sparkles,
    },
    moderate: {
        label: 'Moderate Similarity',
        classes: 'border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]',
        Icon: Sparkles,
    },
    low: {
        label: 'Low Similarity',
        classes: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]',
        Icon: AlertCircle,
    },
};

export default function Badge({ status, label: customLabel, className = '' }) {
    const key = typeof status === 'string' ? status.toLowerCase() : 'default';
    const config = BADGE_STYLES[key] || {
        label: customLabel || status || 'Status',
        classes: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]',
        Icon: null,
    };
    const Icon = config.Icon;

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.classes} ${className}`}
        >
            {Icon && <Icon size={12} aria-hidden="true" />}
            <span>{customLabel || config.label}</span>
        </span>
    );
}
