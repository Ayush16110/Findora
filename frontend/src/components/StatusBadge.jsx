const STATUS_LABELS = {
    active: 'Active',
    claimed: 'Claimed',
    recovered: 'Recovered',
    closed: 'Closed',
    pending: 'Pending',
    accepted: 'Accepted',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
    suspended: 'Suspended',
    lost: 'Lost',
    found: 'Found',
};

export default function StatusBadge({ status }) {
    const normalized = typeof status === 'string' ? status.toLowerCase() : 'unknown';
    const label = STATUS_LABELS[normalized] || status || 'Unknown';

    return <span className={`badge badge-${normalized}`}>{label}</span>;
}
