import { Link } from "react-router-dom";
import { sellersApi } from "../api/services.js";
import { useAsync } from "../hooks/useAsync.js";
import { formatDate } from "../utils/format.js";
import { EmptyState, ErrorMessage, Spinner } from "../components/Feedback.jsx";

export default function Stores() {
    const { data, error, loading, reload } = useAsync(() => sellersApi.list(), []);
    return (
        <main className="container page">
            <h1 className="page-title">The stalls</h1>
            {error ? (
                <ErrorMessage error={error} onRetry={reload} />
            ) : loading && !data ? (
                <Spinner />
            ) : data.length === 0 ? (
                <EmptyState title="No stores yet" />
            ) : (
                <div className="store-grid">
                    {data.map((s) => (
                        <Link key={s.id} to={`/sellers/${s.id}`} className="card store-card">
                            <span className="store-avatar lg">{s.storeName.charAt(0)}</span>
                            <h2>{s.storeName}</h2>
                            <p className="muted small">{s.location || "Canada"} · Since {formatDate(s.createdAt)}</p>
                            <p className="store-card-desc">{s.description}</p>
                            {s.activeListings != null && (
                                <p className="small">
                                    <strong>{s.activeListings}</strong> listings
                                    {s.itemsSold != null && (
                                        <>
                                            {" "}· <strong>{s.itemsSold}</strong> sold
                                        </>
                                    )}
                                </p>
                            )}
                        </Link>
                    ))}
                </div>
            )}
        </main>
    );
}
