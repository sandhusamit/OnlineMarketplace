import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { productsApi } from "../api/services.js";
import { useAuth, useShop, useToast } from "../context/contexts.js";
import { useAsync } from "../hooks/useAsync.js";
import { categoryLabel, conditionLabel } from "../utils/constants.js";
import { formatDate, formatPrice } from "../utils/format.js";
import ProductImage from "../components/ProductImage.jsx";
import ProductCard, { WatchButton } from "../components/ProductCard.jsx";
import QuantityStepper from "../components/QuantityStepper.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { EmptyState, ErrorMessage, Spinner } from "../components/Feedback.jsx";

function availabilityMessage(product) {
    if (product.status === "DISCONTINUED") return "This item has been discontinued and is no longer for sale.";
    if (product.status === "INACTIVE") return "This listing is currently hidden by the seller.";
    if (product.sellerStatus !== "ACTIVE") return "This seller is not currently accepting orders.";
    if (product.quantity === 0) return "Out of stock. Add it to your watchlist to find it again later.";
    return null;
}

function MoreFromSeller({ product }) {
    const { data } = useAsync(() => productsApi.search({ sellerId: product.sellerId, size: 5 }), [product.sellerId]);
    const others = data?.content.filter((p) => p.id !== product.id).slice(0, 4) ?? [];
    if (!others.length) return null;
    return (
        <section className="section">
            <div className="section-header">
                <h2>More from {product.sellerName}</h2>
                <Link to={`/sellers/${product.sellerId}`}>Visit store →</Link>
            </div>
            <div className="product-grid">
                {others.map((p) => (
                    <ProductCard key={p.id} product={p} />
                ))}
            </div>
        </section>
    );
}

function PurchasePanel({ product }) {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { cart, addToCart } = useShop();
    const toast = useToast();
    const [quantity, setQuantity] = useState(1);

    const inCart = cart.find((i) => i.product.id === product.id)?.quantity ?? 0;
    const remaining = Math.max(0, product.quantity - inCart);
    const blocked = availabilityMessage(product);
    const isOwner = user?.role === "SELLER" && user.sellerId === product.sellerId;
    const canBuy = !blocked && remaining > 0 && !isOwner && user?.role !== "ADMIN" && user?.role !== "SELLER";

    const add = () => {
        addToCart(product, quantity);
        toast.success(`Added ${quantity} × ${product.name} to your cart`);
        setQuantity(1);
    };

    const buyNow = () => {
        addToCart(product, quantity);
        navigate("/checkout");
    };

    return (
        <div className="purchase-panel">
            <div className="price-big">{formatPrice(product.price)}</div>
            <div className="muted small">{product.price >= 100 ? "Free standard shipping" : "Shipping: $9.99 (free on orders over $100)"}</div>

            {blocked ? (
                <div className="alert alert-warning">{blocked}</div>
            ) : isOwner ? (
                <div className="alert alert-info">
                    This is your listing. <Link to={`/seller/products/${product.id}/edit`}>Edit listing</Link>
                </div>
            ) : user && user.role !== "CUSTOMER" ? (
                <div className="alert alert-info">Sign in with a customer account to buy this item.</div>
            ) : (
                <>
                    <div className="qty-row">
                        <span>Quantity:</span>
                        <QuantityStepper value={quantity} max={Math.max(1, remaining)} onChange={setQuantity} />
                        <span className={`small ${product.quantity <= 3 ? "text-danger" : "muted"}`}>
                            {product.quantity <= 3 ? `Only ${product.quantity} left!` : `${product.quantity} available`}
                            {inCart > 0 && ` · ${inCart} in your cart`}
                        </span>
                    </div>
                    <div className="purchase-actions">
                        <button type="button" className="btn btn-primary btn-lg btn-block" disabled={!canBuy} onClick={buyNow}>
                            Buy It Now
                        </button>
                        <button type="button" className="btn btn-outline btn-lg btn-block" disabled={!canBuy} onClick={add}>
                            Add to cart
                        </button>
                    </div>
                    {remaining === 0 && <div className="small muted">You already have all available stock in your cart.</div>}
                </>
            )}
            <WatchButton product={product} label />

            <ul className="trust-list">
                <li>🛡️ Money-back guarantee if the item isn't as described</li>
                <li>↩️ 30-day returns</li>
                <li>🚚 Ships from {product.sellerName}</li>
            </ul>
        </div>
    );
}

export default function ProductDetail() {
    const { id } = useParams();
    const { data: product, error, loading, reload } = useAsync(() => productsApi.get(id), [id]);

    if (loading && product?.id !== id) return <Spinner />;
    if (error?.status === 404) {
        return (
            <main className="container page">
                <EmptyState icon="📦" title="We looked everywhere.">
                    This listing doesn't exist or has been removed. <Link to="/search">Browse other listings</Link>
                </EmptyState>
            </main>
        );
    }
    if (error) {
        return (
            <main className="container page">
                <ErrorMessage error={error} onRetry={reload} />
            </main>
        );
    }

    return (
        <main className="container page">
            <nav className="breadcrumbs" aria-label="Breadcrumb">
                <Link to="/">Home</Link> › <Link to={`/search?category=${product.category}`}>{categoryLabel(product.category)}</Link> ›{" "}
                <span>{product.name}</span>
            </nav>

            <div className="product-detail">
                <div className="product-gallery">
                    <ProductImage product={product} size="lg" />
                </div>
                <div className="product-info">
                    <h1 className="product-title">{product.name}</h1>
                    <div className="seller-line">
                        <Link to={`/sellers/${product.sellerId}`}>
                            <strong>{product.sellerName}</strong>
                        </Link>
                        <span className="muted"> · Listed {formatDate(product.createdAt)}</span>
                    </div>
                    <dl className="spec-list">
                        <dt>Condition</dt>
                        <dd>{conditionLabel(product.condition)}</dd>
                        <dt>Category</dt>
                        <dd>{categoryLabel(product.category)}</dd>
                        {product.status !== "ACTIVE" && (
                            <>
                                <dt>Status</dt>
                                <dd>
                                    <StatusBadge status={product.status} />
                                </dd>
                            </>
                        )}
                        <dt>Item number</dt>
                        <dd className="mono">{product.id}</dd>
                    </dl>
                    <PurchasePanel product={product} />
                </div>
            </div>

            <section className="section card">
                <h2>About this item</h2>
                <p className="description">{product.description || "The seller has not provided a description."}</p>
            </section>

            <MoreFromSeller product={product} />
        </main>
    );
}
