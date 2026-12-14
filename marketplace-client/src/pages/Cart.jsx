import { Link, useNavigate } from "react-router-dom";
import { useAuth, useShop } from "../context/contexts.js";
import { useLiveCart } from "../hooks/useLiveCart.js";
import { conditionLabel } from "../utils/constants.js";
import { formatPrice } from "../utils/format.js";
import ProductImage from "../components/ProductImage.jsx";
import QuantityStepper from "../components/QuantityStepper.jsx";
import OrderSummary from "../components/OrderSummary.jsx";
import { EmptyState, ErrorMessage } from "../components/Feedback.jsx";

export default function Cart() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { setQuantity, removeFromCart, toggleWatch, isWatching } = useShop();
    const { lines, estimate, hasProblems, loading, error, reload } = useLiveCart();

    if (lines.length === 0) {
        return (
            <main className="container page">
                <EmptyState icon="🛒" title="You don't have any items in your cart.">
                    <Link to="/search" className="btn btn-primary">
                        Start shopping
                    </Link>
                </EmptyState>
            </main>
        );
    }

    const wrongRole = user && user.role !== "CUSTOMER";
    const saveForLater = (line) => {
        if (!isWatching(line.product.id)) toggleWatch(line.live ?? line.product);
        removeFromCart(line.product.id);
    };

    return (
        <main className="container page">
            <h1 className="page-title">Shopping cart</h1>
            <ErrorMessage error={error} onRetry={reload} title="Couldn't refresh prices and stock" />
            <div className="two-col">
                <section className="cart-lines">
                    {lines.map((line) => (
                        <article key={line.product.id} className={`cart-line card${line.problem ? " has-problem" : ""}`}>
                            <Link to={`/products/${line.product.id}`}>
                                <ProductImage product={line.live ?? line.product} size="sm" />
                            </Link>
                            <div className="cart-line-body">
                                <Link to={`/products/${line.product.id}`} className="cart-line-title">
                                    {line.product.name}
                                </Link>
                                <div className="muted small">
                                    {conditionLabel(line.product.condition)} · Sold by{" "}
                                    <Link to={`/sellers/${line.product.sellerId}`}>{line.product.sellerName}</Link>
                                </div>
                                {line.priceChanged && (
                                    <div className="small text-warning">
                                        Price changed from {formatPrice(line.product.price)} to {formatPrice(line.price)}
                                    </div>
                                )}
                                {line.problem && <div className="small text-danger">{line.problem}</div>}
                                <div className="cart-line-actions">
                                    <QuantityStepper
                                        value={line.quantity}
                                        max={line.live ? Math.max(line.live.quantity, 1) : undefined}
                                        onChange={(q) => setQuantity(line.product.id, q)}
                                    />
                                    <button type="button" className="link-button" onClick={() => saveForLater(line)}>
                                        Save for later
                                    </button>
                                    <button type="button" className="link-button" onClick={() => removeFromCart(line.product.id)}>
                                        Remove
                                    </button>
                                </div>
                            </div>
                            <div className="cart-line-price">{formatPrice(line.lineTotal)}</div>
                        </article>
                    ))}
                </section>
                <OrderSummary totals={estimate} estimate itemCount={lines.reduce((n, l) => n + l.quantity, 0)}>
                    {wrongRole && <div className="alert alert-info small">Sign in with a customer account to check out.</div>}
                    {hasProblems && <div className="alert alert-warning small">Fix the highlighted items to continue.</div>}
                    <button
                        type="button"
                        className="btn btn-primary btn-lg btn-block"
                        disabled={loading || hasProblems || wrongRole}
                        onClick={() => navigate("/checkout")}
                    >
                        Go to checkout
                    </button>
                </OrderSummary>
            </div>
        </main>
    );
}
