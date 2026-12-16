import { Link } from "react-router-dom";
import { productsApi, sellersApi } from "../api/services.js";
import { useAsync } from "../hooks/useAsync.js";
import { CATEGORIES } from "../utils/constants.js";
import ProductCard from "../components/ProductCard.jsx";
import { ErrorMessage, Spinner } from "../components/Feedback.jsx";

function SectionHeader({ eyebrow, title, link, linkLabel }) {
    return (
        <div className="section-header">
            <div>
                {eyebrow && <span className="eyebrow">{eyebrow}</span>}
                <h2>{title}</h2>
            </div>
            {link && (
                <Link to={link} className="section-link">
                    {linkLabel} →
                </Link>
            )}
        </div>
    );
}

function ProductRow({ eyebrow, title, link, params }) {
    const { data, error, loading, reload } = useAsync(() => productsApi.search(params), [params]);
    return (
        <section className="section">
            <SectionHeader eyebrow={eyebrow} title={title} link={link} linkLabel="See everything" />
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
            <SectionHeader eyebrow="The people behind the stalls" title="Meet the sellers" link="/sellers" linkLabel="All stalls" />
            <div className="store-strip">
                {data.slice(0, 4).map((s) => (
                    <Link key={s.id} to={`/sellers/${s.id}`} className="store-tile">
                        <span className="store-avatar">{s.storeName.charAt(0)}</span>
                        <span>
                            <strong>{s.storeName}</strong>
                            <span className="muted small">
                                {s.activeListings != null && `${s.activeListings} listings · `}
                                {s.location || "Canada"}
                            </span>
                        </span>
                    </Link>
                ))}
            </div>
        </section>
    );
}

const STEPS = [
    ["Wander", "Browse aisles of new, open-box, refurbished and pre-loved finds."],
    ["Set aside", "Heart anything that catches your eye and come back when you're ready."],
    ["Take it home", "Check out once, even across several stalls, and track every order."],
];

export default function Home() {
    return (
        <main className="container page">
            <section className="hero">
                <div className="hero-copy">
                    <span className="eyebrow">Canada's independent market</span>
                    <h1>
                        Good things, <em>passed along.</em>
                    </h1>
                    <p>
                        Agora is a market of small stalls run by real sellers. Pick up something brand new, give a
                        pre-loved find a second life, or open your own stall in an afternoon.
                    </p>
                    <div className="hero-actions">
                        <Link to="/search" className="btn btn-primary btn-lg">
                            Browse the market
                        </Link>
                        <Link to="/register?role=SELLER" className="btn btn-secondary btn-lg">
                            Open a stall
                        </Link>
                    </div>
                </div>
                <div className="hero-art" aria-hidden="true">
                    <div className="hero-tag t1">
                        <span>🎧</span>
                        <em>Brand new</em>
                    </div>
                    <div className="hero-tag t2">
                        <span>📷</span>
                        <em>Refurbished</em>
                    </div>
                    <div className="hero-tag t3">
                        <span>🪴</span>
                        <em>Pre-loved</em>
                    </div>
                </div>
            </section>

            <section className="section">
                <SectionHeader eyebrow="Find your way around" title="Browse the aisles" />
                <div className="category-grid">
                    {CATEGORIES.map((c, i) => (
                        <Link key={c.id} to={`/search?category=${c.id}`} className="category-tile">
                            <span className="aisle-number">Aisle {String(i + 1).padStart(2, "0")}</span>
                            <span className="category-icon" aria-hidden="true">
                                {c.icon}
                            </span>
                            <span className="category-name">{c.label}</span>
                        </Link>
                    ))}
                </div>
            </section>

            <ProductRow
                eyebrow="Just put out"
                title="Fresh on the shelves"
                link="/search?sort=newest"
                params={{ sort: "newest", size: 8 }}
            />

            <section className="section steps">
                {STEPS.map(([title, body], i) => (
                    <div key={title} className="step">
                        <span className="step-number">{i + 1}</span>
                        <h3>{title}</h3>
                        <p>{body}</p>
                    </div>
                ))}
            </section>

            <ProductRow
                eyebrow="Pocket-friendly"
                title="Finds under $100"
                link="/search?maxPrice=100&inStock=true&sort=price_desc"
                params={{ maxPrice: 100, inStock: true, sort: "price_desc", size: 4 }}
            />
            <TopStores />
        </main>
    );
}
