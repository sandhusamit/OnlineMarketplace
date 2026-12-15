import { useState } from "react";
import { Link } from "react-router-dom";
import { ordersApi } from "../api/services.js";
import { useToast } from "../context/contexts.js";
import { useAsync } from "../hooks/useAsync.js";
import { CUSTOMER_CANCELLABLE, ORDER_STATUSES } from "../utils/constants.js";
import { formatDate, formatPrice, shortId, titleCase } from "../utils/format.js";
import StatusBadge from "../components/StatusBadge.jsx";
import { EmptyState, ErrorMessage, Spinner } from "../components/Feedback.jsx";

export default function Orders() {
    const toast = useToast();
    const [status, setStatus] = useState("");
    const { data: orders, error, loading, reload, setData } = useAsync(() => ordersApi.list({ status }), [status]);
    const [busy, setBusy] = useState(null);

    const cancel = async (order) => {
        if (!window.confirm(`Cancel order #${shortId(order.id)}? Items will be returned to stock.`)) return;
        setBusy(order.id);
        try {
            const updated = await ordersApi.cancel(order.id);
            setData((list) => list.map((o) => (o.id === updated.id ? updated : o)));
            toast.success("Order cancelled");
        } catch (err) {
            toast.error(err.message);
            reload();
        } finally {
            setBusy(null);
        }
    };

    return (
        <main className="container page">
            <div className="page-header">
                <h1 className="page-title">Purchase history</h1>
                <label className="inline-select">
                    Show:
                    <select value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="">All orders</option>
                        {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {titleCase(s)}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {error ? (
                <ErrorMessage error={error} onRetry={reload} />
            ) : loading && !orders ? (
                <Spinner />
            ) : orders.length === 0 ? (
                <EmptyState icon="🧾" title={status ? `No ${status.toLowerCase()} orders` : "You haven't bought anything yet"}>
                    <Link to="/search">Start shopping</Link>
                </EmptyState>
            ) : (
                <div className="stack">
                    {orders.map((order) => (
                        <article key={order.id} className="order-card card">
                            <header className="order-card-header">
                                <div>
                                    <span className="muted small">Order placed</span>
                                    <div>{formatDate(order.createdAt)}</div>
                                </div>
                                <div>
                                    <span className="muted small">Total</span>
                                    <div>{formatPrice(order.total)}</div>
                                </div>
                                <div>
                                    <span className="muted small">Order #</span>
                                    <div className="mono">{shortId(order.id)}</div>
                                </div>
                                <StatusBadge status={order.status} />
                            </header>
                            <ul className="order-items">
                                {order.items.map((i) => (
                                    <li key={i.productId}>
                                        <Link to={`/products/${i.productId}`}>{i.productName}</Link>
                                        <span className="muted"> × {i.quantity}</span>
                                    </li>
                                ))}
                            </ul>
                            <footer className="order-card-actions">
                                <Link to={`/orders/${order.id}`} className="btn btn-secondary btn-sm">
                                    View order details
                                </Link>
                                {CUSTOMER_CANCELLABLE.includes(order.status) && (
                                    <button type="button" className="btn btn-danger-outline btn-sm" disabled={busy === order.id} onClick={() => cancel(order)}>
                                        {busy === order.id ? "Cancelling…" : "Cancel order"}
                                    </button>
                                )}
                            </footer>
                        </article>
                    ))}
                </div>
            )}
        </main>
    );
}
