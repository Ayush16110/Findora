export function LoadingState({ message = 'Loading...' }) {
    return (
        <div className="feedback-box" role="status" aria-live="polite">
            <p>{message}</p>
        </div>
    );
}

export function ErrorBanner({ message, errors = [] }) {
    if (!message) return null;

    return (
        <div className="alert alert-error" role="alert">
            <p className="alert-title">{message}</p>
            {errors.length > 0 && (
                <ul className="alert-list">
                    {errors.map((err, idx) => (
                        <li key={`${err.field || 'error'}-${idx}`}>
                            {err.field ? `${err.field}: ` : ''}
                            {err.message}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export function SuccessBanner({ message }) {
    if (!message) return null;

    return (
        <div className="alert alert-success" role="status" aria-live="polite">
            <p className="alert-title">{message}</p>
        </div>
    );
}

export function EmptyState({ title, description, action = null }) {
    return (
        <div className="feedback-box empty-state">
            <h2>{title}</h2>
            {description && <p>{description}</p>}
            {action}
        </div>
    );
}
