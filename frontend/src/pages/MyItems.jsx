import { useEffect, useState } from 'react';
import { EmptyState, ErrorBanner, LoadingState } from '../components/FeedbackStates';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import { userApi } from '../services/api';

const LIMIT = 10;

export default function MyItems() {
    const [filters, setFilters] = useState({ type: '', status: '', page: 1 });
    const [items, setItems] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');

        userApi
            .getMyItems({ ...filters, limit: LIMIT })
            .then((res) => {
                if (!active) return;
                setItems(res.data?.items || []);
                setPagination(res.data?.pagination || null);
            })
            .catch((err) => {
                if (active) {
                    setError(err.message || 'Failed to load your items');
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

    const hasActiveFilters = Boolean(filters.type || filters.status);

    function resetFilters() {
        setFilters({ type: '', status: '', page: 1 });
    }

    return (
        <section>
            <div className="page-header page-header-row">
                <div>
                    <h1>My Items</h1>
                    <p className="subtitle">Lost and found reports you have published.</p>
                </div>
                {pagination && (
                    <span className="badge badge-neutral">
                        {pagination.total} {pagination.total === 1 ? 'report' : 'reports'}
                    </span>
                )}
            </div>

            <div className="filter-bar" role="region" aria-label="Filter my items">
                <div className="filter-field">
                    <label htmlFor="items-type-filter">Type</label>
                    <select
                        id="items-type-filter"
                        name="type"
                        value={filters.type}
                        onChange={handleFilterChange}
                    >
                        <option value="">All types</option>
                        <option value="lost">Lost</option>
                        <option value="found">Found</option>
                    </select>
                </div>

                <div className="filter-field">
                    <label htmlFor="items-status-filter">Status</label>
                    <select
                        id="items-status-filter"
                        name="status"
                        value={filters.status}
                        onChange={handleFilterChange}
                    >
                        <option value="">All statuses</option>
                        <option value="active">Active</option>
                        <option value="claimed">Claimed</option>
                        <option value="recovered">Recovered</option>
                        <option value="closed">Closed</option>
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

            {loading && <LoadingState message="Loading your items..." />}

            {!loading && !error && items.length === 0 && (
                <EmptyState
                    title="No item reports found"
                    description={
                        hasActiveFilters
                            ? 'No reports match your selected filters.'
                            : 'Your lost and found reports will appear here once created.'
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

            {!loading && items.length > 0 && (
                <>
                    <div className="list-grid">
                        {items.map((item) => (
                            <article key={item._id} className="card list-card">
                                <div className="list-card-header">
                                    <h2>{item.title}</h2>
                                    <div className="badge-row">
                                        <StatusBadge status={item.type} />
                                        <StatusBadge status={item.status} />
                                    </div>
                                </div>
                                <p className="card-body-text">{item.description}</p>
                                <dl className="meta-list">
                                    <div>
                                        <dt>Category</dt>
                                        <dd>{item.category}</dd>
                                    </div>
                                    <div>
                                        <dt>Location</dt>
                                        <dd>{item.location}</dd>
                                    </div>
                                    <div>
                                        <dt>Event Date</dt>
                                        <dd>
                                            {item.eventDate
                                                ? new Date(item.eventDate).toLocaleDateString()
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
