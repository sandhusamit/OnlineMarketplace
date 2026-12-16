import { Link, useParams, useSearchParams } from "react-router-dom";
import { productsApi, sellersApi } from "../api/services.js";
import { useAsync } from "../hooks/useAsync.js";
import { formatDate } from "../utils/format.js";
import ProductCard from "../components/ProductCard.jsx";
import Pagination from "../components/Pagination.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { EmptyState, ErrorMessage, Spinner } from "../components/Feedback.jsx";

export default function SellerStore() {
    const { id } = useParams();
    const [params, setParams] = useSearchParams();
    const page = Number(params.get("page") ?? 0);
    const seller = useAsync(() => sellersApi.get(id), [id]);
    const products = useAsync(() => productsApi.search({ sellerId: id, page, size: 12 }), [id, page]);

    if (seller.loading && seller.data?.id !== id) return <Spinner />;
    if (seller.error) {
        return (
            <main className="container page">
                {seller.error.status === 404 ? (
                    <EmptyState icon="🏪" title="Store not found">
                        This store doesn't exist or isn't open right now. <Link to="/sellers">See all stores</Link>
                    </EmptyState>
                ) : (
                    <ErrorMessage error={seller.error} onRetry={seller.reload} />
                )}
            </main>
        );
    }
    const s = seller.data;

    return (
        <main className="container page">
            <section className="store-header card">
                <span className="store-avatar xl">{s.storeName.charAt(0)}</span>
                <div>
                    <h1>
                        {s.storeName} {s.status !== "ACTIVE" && <StatusBadge status={s.status} />}
                    </h1>
                    <p className="muted">
                        {s.location || "Canada"} · Member since {formatDate(s.createdAt)}
                        {s.itemsSold !== undefined && ` · ${s.itemsSold} items sold`}
                    </p>
                    {s.description && <p>{s.description}</p>}
                </div>
            </section>

            <section className="section">
                <div className="section-header">
                    <h2>Listings ({products.data?.totalElements ?? "…"})</h2>
                </div>
                {products.error ? (
                    <ErrorMessage error={products.error} onRetry={products.reload} />
                ) : products.loading && !products.data ? (
                    <Spinner />
                ) : products.data.content.length === 0 ? (
                    <EmptyState icon="🏷️" title="No active listings right now" />
                ) : (
                    <>
                        <div className="product-grid">
                            {products.data.content.map((p) => (
                                <ProductCard key={p.id} product={p} />
                            ))}
                        </div>
                        <Pagination page={products.data.page} totalPages={products.data.totalPages} onChange={(p) => setParams({ page: p })} />
                    </>
                )}
            </section>
        </main>
    );
}
