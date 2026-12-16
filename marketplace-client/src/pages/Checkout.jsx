import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { customersApi, ordersApi } from "../api/services.js";
import { useAuth, useShop, useToast } from "../context/contexts.js";
import { useAsync } from "../hooks/useAsync.js";
import { useLiveCart } from "../hooks/useLiveCart.js";
import { fieldError } from "../utils/forms.js";
import { formatPrice } from "../utils/format.js";
import Field from "../components/Field.jsx";
import OrderSummary from "../components/OrderSummary.jsx";
import ProductImage from "../components/ProductImage.jsx";
import { EmptyState, ErrorMessage, Spinner } from "../components/Feedback.jsx";

const PROVINCES = ["AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT"];

function AddressForm({ initial, onSubmit, submitting, error, disabled }) {
    const [address, setAddress] = useState(initial);
    const set = (e) => setAddress((a) => ({ ...a, [e.target.name]: e.target.value }));
    const err = (f) => fieldError(error, `shippingAddress.${f}`);
    return (
        <form
            className="card form"
            onSubmit={(e) => {
                e.preventDefault();
                onSubmit(address);
            }}
        >
            <h2>Ship to</h2>
            <Field label="Full name" name="name" value={address.name} onChange={set} error={err("name")} autoComplete="name" />
            <Field label="Street address" name="street" value={address.street} onChange={set} error={err("street")} autoComplete="street-address" />
            <div className="form-row">
                <Field label="City" name="city" value={address.city} onChange={set} error={err("city")} autoComplete="address-level2" />
                <Field label="Province" as="select" name="province" value={address.province} onChange={set} error={err("province")}>
                    <option value="">Select…</option>
                    {PROVINCES.map((p) => (
                        <option key={p}>{p}</option>
                    ))}
                </Field>
                <Field label="Postal code" name="postalCode" value={address.postalCode} onChange={set} error={err("postalCode")} autoComplete="postal-code" />
            </div>
            <Field label="Country" name="country" value={address.country} onChange={set} error={err("country")} autoComplete="country-name" />
            <ErrorMessage error={error && !error.fieldErrors?.length ? error : null} title="We couldn't place your order" />
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting || disabled}>
                {submitting ? "Placing order…" : "Confirm and pay"}
            </button>
            <p className="muted small">
                Payment is simulated for this project — no card is charged.
            </p>
        </form>
    );
}

export default function Checkout() {
    const navigate = useNavigate();
    const toast = useToast();
    const { user } = useAuth();
    const { removeFromCart } = useShop();
    const { lines, estimate, hasProblems, loading: cartLoading, reload } = useLiveCart();
    const { data: customer, loading } = useAsync(() => customersApi.get(user.customerId ?? user.id), [user.customerId, user.id]);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    if (lines.length === 0) {
        return (
            <main className="container page">
                <EmptyState icon="🛒" title="Your cart is empty">
                    <Link to="/search">Find something you'll love</Link>
                </EmptyState>
            </main>
        );
    }
    if (loading && !customer) return <Spinner />;

    const placeOrder = async (shippingAddress) => {
        setSubmitting(true);
        setError(null);
        try {
            // Only ids and quantities are sent; the server prices the order.
            const order = await ordersApi.place({
                items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
                shippingAddress,
            });
            lines.forEach((l) => removeFromCart(l.product.id));
            toast.success("Order placed!");
            navigate(`/orders/${order.id}?placed=1`);
        } catch (err) {
            setError(err);
            if (err.status === 409) reload();
        } finally {
            setSubmitting(false);
        }
    };

    const initial = {
        name: customer?.name ?? user.name,
        street: customer?.address?.street ?? "",
        city: customer?.address?.city ?? "",
        province: customer?.address?.province ?? "",
        postalCode: customer?.address?.postalCode ?? "",
        country: customer?.address?.country || "Canada",
    };

    return (
        <main className="container page">
            <h1 className="page-title">Checkout</h1>
            <div className="two-col">
                <div className="stack">
                    <AddressForm
                        key={customer?.id ?? "guest"}
                        initial={initial}
                        onSubmit={placeOrder}
                        submitting={submitting}
                        error={error}
                        disabled={cartLoading || hasProblems}
                    />
                    <section className="card">
                        <h2>Review items</h2>
                        {hasProblems && (
                            <div className="alert alert-warning small">
                                Some items changed since you added them. <Link to="/cart">Review your cart</Link>.
                            </div>
                        )}
                        <ul className="review-list">
                            {lines.map((l) => (
                                <li key={l.product.id}>
                                    <ProductImage product={l.live ?? l.product} size="xs" />
                                    <span className="review-name">
                                        {l.product.name}
                                        <span className="muted small">
                                            {" "}
                                            × {l.quantity} · {l.product.sellerName}
                                        </span>
                                        {l.problem && <span className="small text-danger"> — {l.problem}</span>}
                                    </span>
                                    <span>{formatPrice(l.lineTotal)}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
                <OrderSummary totals={estimate} estimate itemCount={lines.reduce((n, l) => n + l.quantity, 0)} />
            </div>
        </main>
    );
}
