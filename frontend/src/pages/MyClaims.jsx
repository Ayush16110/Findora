import { useEffect, useState } from 'react';
import { EmptyState, ErrorBanner, LoadingState } from '../components/FeedbackStates';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import { userApi } from '../services/api';

const LIMIT = 10;

export default function MyClaims() {
    const [filters, setFilters] = useState({ role: 'all', status: '', page: 1 });
    const [claims, setClaims] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');

        userApi
            .getMyClaims({ ...filters, limit: LIMIT })
            .then((res) => {
                if (!active) return;
                setClaims(res.data?.claims || []);
                setPagination(res.data?.pagination || null);
            })
            .catch((err) => {
                if (active) {
                    setError(err.message || 'Failed to load your claims');
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [filters]);

    function handleFilterChange(e) {
        const { name, value } = e.target;
        setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
    }

    const hasActiveFilters = filters.role !== 'all' || Boolean(filters.status);

    function resetFilters() {
        setFilters({ role: 'all', status: '', page: 1 });
    }

    return (
        <section>
            <div className="page-header page-header-row">
                <div>
                    <h1>My Claims</h1>
                    <p className="subtitle">
                        Claims you submitted as a claimant or received as a listing owner.
                    </p>
                </div>
                {pagination && (
                    <span className="badge badge-neutral">
                        {pagination.total} {pagination.total === 1 ? 'claim' : 'claims'}
                    </span>
                )}
            </div>

            <div className="filter-bar" role="region" aria-label="Filter my claims">
                <div className="filter-field">
                    <label htmlFor="claims-role-filter">Role</label>
                    <select
                        id="claims-role-filter"
                        name="role"
                        value={filters.role}
                        onChange={handleFilterChange}
                    >
                        <option value="all">All (Claimant &amp; Owner)</option>
                        <option value="claimant">Submitted by me (Claimant)</option>
                        <option value="owner">Received on my listings (Owner)</option>
                    </select>
                </div>

                <div className="filter-field">
                    <label htmlFor="claims-status-filter">Status</label>
                    <select
                        id="claims-status-filter"
                        name="status"
                        value={filters.status}
                        onChange={handleFilterChange}
                    >
                        <option value="">All statuses</option>
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted</option>
                        <option value="rejected">Rejected</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>

                {hasActiveFilters && (
                    <div className="filter-actions">
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={resetFilters}
                        >
                            Reset Filters
                        </button>
                    </div>
                )}
            </div>

            <ErrorBanner message={error} />

            {loading && <LoadingState message="Loading your claims..." />}

            {!loading && !error && claims.length === 0 && (
                <EmptyState
                    title="No claims found"
                    description={
                        hasActiveFilters
                            ? 'No claims match your selected filters.'
                            : 'Claims submitted for found items or received on your found listings will appear here.'
                    }
                    action={
                        hasActiveFilters ? (
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={resetFilters}
                            >
                                Clear Filters
                            </button>
                        ) : null
                    }
                />
            )}

            {!loading && claims.length > 0 && (
                <>
                    <div className="list-grid">
                        {claims.map((claim) => (
                            <article key={claim._id} className="card list-card">
                                <div className="list-card-header">
                                    <h2>{claim.itemId?.title || 'Found Item'}</h2>
                                    <StatusBadge status={claim.status} />
                                </div>
                                <p className="card-body-text">{claim.message}</p>
                                <dl className="meta-list">
                                    <div>
                                        <dt>Claimant</dt>
                                        <dd>{claim.claimantId?.name || '—'}</dd>
                                    </div>
                                    <div>
                                        <dt>Listing Owner</dt>
                                        <dd>{claim.ownerId?.name || '—'}</dd>
                                    </div>
                                    <div>
                                        <dt>Item Location</dt>
                                        <dd>{claim.itemId?.location || '—'}</dd>
                                    </div>
                                    <div>
                                        <dt>Created</dt>
                                        <dd>
                                            {claim.createdAt
                                                ? new Date(claim.createdAt).toLocaleDateString()
                                                : '—'}
                                        </dd>
                                    </div>
                                </dl>
                            </article>
                        ))}
                    </div>

                    <Pagination
                        pagination={pagination}
                        onPageChange={(nextPage) =>
                            setFilters((prev) => ({ ...prev, page: nextPage }))
                        }
                    />
                </>
            )}
        </section>
    );
}
