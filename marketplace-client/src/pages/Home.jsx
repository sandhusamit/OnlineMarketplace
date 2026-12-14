import { Link } from "react-router-dom";
import { productsApi, sellersApi } from "../api/services.js";
import { useAsync } from "../hooks/useAsync.js";
import { CATEGORIES } from "../utils/constants.js";
import ProductCard from "../components/ProductCard.jsx";
import { ErrorMessage, Spinner } from "../components/Feedback.jsx";

function ProductRow({ title, link, params }) {
    const { data, error, loading, reload } = useAsync(() => productsApi.search(params), [params]);
    return (
        <section className="section">
            <div className="section-header">
                <h2>{title}</h2>
                <Link to={link}>See all →</Link>
            </div>
            {loading && !data ? (
                <Spinner />
            ) : error ? (
                <ErrorMessage error={error} onRetry={reload} />
            ) : (
                <div className="product-grid">
                    {data.content.map((p) => (
                        <ProductCard key={p.id} product={p} />
                    ))}
                </div>
            )}
        </section>
    );
}

function TopStores() {
    const { data } = useAsync(() => sellersApi.list(), []);
    if (!data?.length) return null;
    return (
        <section className="section">
            <div className="section-header">
                <h2>Shop trusted stores</h2>
                <Link to="/sellers">All stores →</Link>
            </div>
            <div className="store-strip">
                {data.slice(0, 4).map((s) => (
                    <Link key={s.id} to={`/sellers/${s.id}`} className="store-tile">
                        <span className="store-avatar">{s.storeName.charAt(0)}</span>
                        <span>
                            <strong>{s.storeName}</strong>
                            <span className="muted small">
                                {s.activeListings} listings · {s.location || "Canada"}
                            </span>
                        </span>
                    </Link>
                ))}
            </div>
        </section>
    );
}

export default function Home() {
    return (
        <main className="container page">
            <section className="hero">
                <div className="hero-copy">
                    <h1>Buy it. Sell it. Love it.</h1>
                    <p>
                        Find new, refurbished and one-of-a-kind items from independent sellers across Canada — or
                        turn the things you don't need into cash.
                    </p>
                    <div className="hero-actions">
                        <Link to="/search" className="btn btn-primary btn-lg">
                            Start shopping
                        </Link>
                        <Link to="/register?role=SELLER" className="btn btn-outline-light btn-lg">
                            Start selling
                        </Link>
                    </div>
                </div>
                <div className="hero-art" aria-hidden="true">
                    <span>🎧</span>
                    <span>👟</span>
                    <span>📷</span>
                    <span>🧸</span>
                </div>
            </section>

            <section className="section">
                <div className="section-header">
                    <h2>Shop by category</h2>
                </div>
                <div className="category-grid">
                    {CATEGORIES.map((c) => (
                        <Link key={c.id} to={`/search?category=${c.id}`} className="category-tile">
                            <span className="category-icon" aria-hidden="true">
                                {c.icon}
                            </span>
                            <span>{c.label}</span>
                        </Link>
                    ))}
                </div>
            </section>

            <ProductRow title="Newly listed" link="/search?sort=newest" params={{ sort: "newest", size: 8 }} />
            <ProductRow
                title="Deals under $100"
                link="/search?maxPrice=100&inStock=true&sort=price_desc"
                params={{ maxPrice: 100, inStock: true, sort: "price_desc", size: 4 }}
            />
            <TopStores />
        </main>
    );
}
