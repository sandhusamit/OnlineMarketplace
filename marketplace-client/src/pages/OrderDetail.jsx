import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ordersApi } from "../api/services.js";
import { useAuth, useToast } from "../context/contexts.js";
import { useAsync } from "../hooks/useAsync.js";
import { CUSTOMER_CANCELLABLE, ORDER_TRANSITIONS } from "../utils/constants.js";
import { formatDateTime, formatPrice, shortId, titleCase } from "../utils/format.js";
import StatusBadge from "../components/StatusBadge.jsx";
import OrderTimeline from "../components/OrderTimeline.jsx";
import OrderSummary from "../components/OrderSummary.jsx";
import { EmptyState, ErrorMessage, Spinner } from "../components/Feedback.jsx";

export default function OrderDetail() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const { user } = useAuth();
    const toast = useToast();
    const { data: order, error, loading, reload, setData } = useAsync(() => ordersApi.get(id), [id]);
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState(null);

    if (loading && order?.id !== id) return <Spinner />;
    if (error?.status === 404 || error?.status === 403) {
        return (
            <main className="container page">
                <EmptyState icon="🧾" title={error.status === 404 ? "Order not found" : "You can't view this order"}>
                    {error.message} <Link to="/">Go home</Link>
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

    const run = async (action, success) => {
        setBusy(true);
        setActionError(null);
        try {
            setData(await action());
            toast.success(success);
        } catch (err) {
            setActionError(err);
        } finally {
            setBusy(false);
        }
    };

    const isAdmin = user.role === "ADMIN";
    const isSeller = user.role === "SELLER";
    const canCancel = user.role === "CUSTOMER" && CUSTOMER_CANCELLABLE.includes(order.status);
    const transitions = isAdmin ? ORDER_TRANSITIONS[order.status] : [];
    const a = order.shippingAddress;

    return (
        <main className="container page">
            {params.get("placed") && (
                <div className="alert alert-success banner">
                    <strong>Thank you! Your order has been placed.</strong> We've let the seller know. Order #{shortId(order.id)}.
                </div>
            )}
            <nav className="breadcrumbs">
                {isAdmin ? <Link to="/admin?tab=orders">Admin · Orders</Link> : isSeller ? <Link to="/seller?tab=sales">Seller Studio · Sales</Link> : <Link to="/orders">Purchase history</Link>} ›{" "}
                <span>Order #{shortId(order.id)}</span>
            </nav>
            <div className="page-header">
                <h1 className="page-title">
                    Order #{shortId(order.id)} <StatusBadge status={order.status} />
                </h1>
                <div className="button-row">
                    {canCancel && (
                        <button
                            type="button"
                            className="btn btn-danger-outline"
                            disabled={busy}
                            onClick={() =>
                                window.confirm("Cancel this order? Items will be returned to stock.") &&
                                run(() => ordersApi.cancel(order.id), "Order cancelled")
                            }
                        >
                            Cancel order
                        </button>
                    )}
                    {transitions.map((s) => (
                        <button
                            key={s}
                            type="button"
                            className={s === "CANCELLED" ? "btn btn-danger-outline" : "btn btn-primary"}
                            disabled={busy}
                            onClick={() => run(() => ordersApi.updateStatus(order.id, s), `Order marked ${titleCase(s).toLowerCase()}`)}
                        >
                            Mark {titleCase(s).toLowerCase()}
                        </button>
                    ))}
                </div>
            </div>
            <ErrorMessage error={actionError} title="Action failed" />

            <section className="card">
                <OrderTimeline order={order} />
            </section>

            <div className="two-col">
                <div className="stack">
                    <section className="card">
                        <h2>{isSeller ? "Your items in this order" : "Items"}</h2>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th className="num">Price</th>
                                    <th className="num">Qty</th>
                                    <th className="num">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {order.items.map((i) => (
                                    <tr key={i.productId}>
                                        <td>
                                            <Link to={`/products/${i.productId}`}>{i.productName}</Link>
                                        </td>
                                        <td className="num">{formatPrice(i.unitPrice)}</td>
                                        <td className="num">{i.quantity}</td>
                                        <td className="num">{formatPrice(i.lineTotal)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                    <section className="card">
                        <h2>Shipping address</h2>
                        <address>
                            {a.name}
                            <br />
                            {a.street}
                            <br />
                            {a.city}, {a.province} {a.postalCode}
                            <br />
                            {a.country}
                        </address>
                        <p className="muted small">
                            Placed {formatDateTime(order.createdAt)}
                            {(isAdmin || isSeller) && ` by ${order.customerName}`}
                        </p>
                    </section>
                </div>
                {isSeller ? (
                    <aside className="summary card">
                        <h2>Your sale</h2>
                        <dl>
                            <dt className="summary-total">Your items</dt>
                            <dd className="summary-total">{formatPrice(order.sellerSubtotal)}</dd>
                        </dl>
                    </aside>
                ) : (
                    <OrderSummary totals={order} itemCount={order.items.reduce((n, i) => n + i.quantity, 0)} />
                )}
            </div>
        </main>
    );
}
