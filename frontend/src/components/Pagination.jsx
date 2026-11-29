export default function Pagination({ pagination, onPageChange }) {
    if (!pagination || pagination.pages <= 1) {
        return null;
    }

    const { page, pages, total } = pagination;

    return (
        <div className="pagination" role="navigation" aria-label="Pagination">
            <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
            >
                Previous
            </button>
            <span className="pagination-info">
                Page {page} of {pages} ({total} total)
            </span>
            <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= pages}
            >
                Next
            </button>
        </div>
    );
}
