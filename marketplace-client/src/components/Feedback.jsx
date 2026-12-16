export function Spinner({ label = "Loading..." }) {
    return (
        <div className="spinner-wrap" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>{label}</span>
        </div>
    );
}

export function ErrorMessage({ error, onRetry, title = "Something went wrong" }) {
    if (!error) return null;
    return (
        <div className="alert alert-error" role="alert">
            <div>
                <strong>{title}</strong>
                <div>{error.message ?? String(error)}</div>
                {error.traceId && <div className="muted small">Reference: {error.traceId}</div>}
            </div>
            {onRetry && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
                    Try again
                </button>
            )}
        </div>
    );
}

export function EmptyState({ icon = "🔍", title, children }) {
    return (
        <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">
                {icon}
            </div>
            <h3>{title}</h3>
            {children && <div className="empty-body">{children}</div>}
        </div>
    );
}
