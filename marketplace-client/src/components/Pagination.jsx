export default function Pagination({ page, totalPages, onChange }) {
    if (totalPages <= 1) return null;
    const pages = [];
    for (let i = Math.max(0, page - 2); i <= Math.min(totalPages - 1, page + 2); i++) pages.push(i);
    return (
        <nav className="pagination" aria-label="Pagination">
            <button type="button" disabled={page === 0} onClick={() => onChange(page - 1)}>
                ‹ Prev
            </button>
            {pages.map((p) => (
                <button
                    type="button"
                    key={p}
                    className={p === page ? "active" : ""}
                    aria-current={p === page ? "page" : undefined}
                    onClick={() => onChange(p)}
                >
                    {p + 1}
                </button>
            ))}
            <button type="button" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>
                Next ›
            </button>
        </nav>
    );
}
