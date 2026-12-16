import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { adminApi, customersApi, ordersApi, productsApi, sellersApi } from "../../api/services.js";
import { useToast } from "../../context/contexts.js";
import { useAsync } from "../../hooks/useAsync.js";
import { ORDER_STATUSES, ORDER_TRANSITIONS, PRODUCT_STATUSES, SELLER_STATUSES, categoryLabel } from "../../utils/constants.js";
import { formatDate, formatPrice, shortId, titleCase } from "../../utils/format.js";
import StatusBadge from "../../components/StatusBadge.jsx";
import { EmptyState, ErrorMessage, Spinner } from "../../components/Feedback.jsx";

function useAction() {
    const toast = useToast();
    const [busy, setBusy] = useState(null);
    const run = async (key, fn, message, onDone) => {
        setBusy(key);
        try {
            const result = await fn();
            onDone?.(result);
            toast.success(message);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(null);
        }
    };
    return [busy, run];
}

function Overview() {
    const { data: s, error, loading, reload } = useAsync(() => adminApi.summary(), []);
    if (error) return <ErrorMessage error={error} onRetry={reload} />;
    if (loading && !s) return <Spinner />;
    const max = Math.max(1, ...Object.values(s.ordersByStatus));
    return (
        <div className="stack">
            <div className="stat-grid">
                <div className="stat card">
                    <span className="stat-label">Gross sales</span>
                    <span className="stat-value">{formatPrice(s.revenue)}</span>
                    <span className="muted small">Excludes cancelled orders</span>
                </div>
                <div className="stat card">
                    <span className="stat-label">Orders</span>
                    <span className="stat-value">{s.orders}</span>
                    <span className="muted small">{s.ordersByStatus.PENDING} awaiting confirmation</span>
                </div>
                <div className="stat card">
                    <span className="stat-label">Listings</span>
                    <span className="stat-value">{s.products}</span>
                    <span className="muted small">{s.activeProducts} active</span>
                </div>
                <div className="stat card">
                    <span className="stat-label">Sellers</span>
                    <span className="stat-value">{s.sellers}</span>
                    <span className="muted small">{s.suspendedSellers} suspended</span>
                </div>
                <div className="stat card">
                    <span className="stat-label">Customers</span>
                    <span className="stat-value">{s.customers}</span>
                </div>
            </div>
            <div className="two-col even">
                <section className="card">
                    <h2>Orders by status</h2>
                    <ul className="bars">
                        {Object.entries(s.ordersByStatus).map(([status, n]) => (
                            <li key={status}>
                                <Link to={`/admin?tab=orders&status=${status}`}>{titleCase(status)}</Link>
                                <span className="bar">
                                    <span style={{ width: `${(n / max) * 100}%` }} />
                                </span>
                                <span className="num">{n}</span>
                            </li>
                        ))}
                    </ul>
                </section>
                <section className="card">
                    <h2>Low stock (2 or fewer)</h2>
                    {s.lowStock.length === 0 ? (
                        <p className="muted">All active listings are well stocked.</p>
                    ) : (
                        <ul className="simple-list">
                            {s.lowStock.map((p) => (
                                <li key={p.id}>
                                    <Link to={`/products/${p.id}`}>{p.name}</Link>
                                    <span className={p.quantity === 0 ? "text-danger" : "text-warning"}>{p.quantity} left</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    );
}

function Orders() {
    const [params, setParams] = useSearchParams();
    const status = params.get("status") ?? "";
    const { data: orders, error, loading, reload, setData } = useAsync(() => ordersApi.list({ status }), [status]);
    const [busy, run] = useAction();

    if (error) return <ErrorMessage error={error} onRetry={reload} />;

    return (
        <section>
            <div className="chips">
                {["", ...ORDER_STATUSES].map((s) => (
                    <button key={s} type="button" className={`chip${status === s ? " active" : ""}`} onClick={() => setParams(s ? { tab: "orders", status: s } : { tab: "orders" })}>
                        {s ? titleCase(s) : "All"}
                    </button>
                ))}
            </div>
            {loading && !orders ? (
                <Spinner />
            ) : orders.length === 0 ? (
                <EmptyState icon="🧾" title="No orders" />
            ) : (
                <div className="table-wrap card">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Order</th>
                                <th>Date</th>
                                <th>Customer</th>
                                <th className="num">Items</th>
                                <th className="num">Total</th>
                                <th>Status</th>
                                <th>Move to</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map((o) => (
                                <tr key={o.id}>
                                    <td>
                                        <Link to={`/orders/${o.id}`} className="mono">
                                            #{shortId(o.id)}
                                        </Link>
                                    </td>
                                    <td>{formatDate(o.createdAt)}</td>
                                    <td>{o.customerName}</td>
                                    <td className="num">{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                                    <td className="num">{formatPrice(o.total)}</td>
                                    <td>
                                        <StatusBadge status={o.status} />
                                    </td>
                                    <td className="actions">
                                        {ORDER_TRANSITIONS[o.status].length === 0 && <span className="muted small">Final</span>}
                                        {ORDER_TRANSITIONS[o.status].map((next) => (
                                            <button
                                                key={next}
                                                type="button"
                                                className={`btn btn-xs ${next === "CANCELLED" ? "btn-danger-outline" : "btn-secondary"}`}
                                                disabled={busy === o.id}
                                                onClick={() =>
                                                    (next !== "CANCELLED" || window.confirm("Cancel this order and restore stock?")) &&
                                                    run(o.id, () => ordersApi.updateStatus(o.id, next), `Order #${shortId(o.id)} → ${titleCase(next)}`, (u) =>
                                                        setData((list) => (status ? list.filter((x) => x.id !== u.id) : list.map((x) => (x.id === u.id ? u : x)))),
                                                    )
                                                }
                                            >
                                                {titleCase(next)}
                                            </button>
                                        ))}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

const SUSPEND_WARNING = (name) =>
    `Suspend ${name}? Their listings will be hidden and they won't be able to sign in.`;

function Sellers() {
    const { data: sellers, error, loading, reload, setData } = useAsync(() => sellersApi.list({ all: true }), []);
    const [busy, run] = useAction();
    if (error) return <ErrorMessage error={error} onRetry={reload} />;
    if (loading && !sellers) return <Spinner />;
    return (
        <div className="table-wrap card">
            <table className="table">
                <thead>
                    <tr>
                        <th>Store</th>
                        <th>Contact</th>
                        <th>Joined</th>
                        <th className="num">Active listings</th>
                        <th className="num">Sold</th>
                        <th>Status</th>
                        <th />
                    </tr>
                </thead>
                <tbody>
                    {sellers.map((s) => (
                        <tr key={s.id}>
                            <td>
                                <Link to={`/sellers/${s.id}`}>{s.storeName}</Link>
                            </td>
                            <td>
                                {s.contactName}
                                <div className="muted small">{s.email}</div>
                            </td>
                            <td>{formatDate(s.createdAt)}</td>
                            <td className="num">{s.activeListings ?? "—"}</td>
                            <td className="num">{s.itemsSold ?? "—"}</td>
                            <td>
                                <StatusBadge status={s.status} />
                            </td>
                            <td className="actions">
                                <select
                                    aria-label={`Status for ${s.storeName}`}
                                    value={s.status}
                                    disabled={busy === s.id}
                                    onChange={(e) => {
                                        const next = e.target.value;
                                        if (next === "SUSPENDED" && !window.confirm(SUSPEND_WARNING(s.storeName))) return;
                                        run(s.id, () => sellersApi.updateStatus(s.id, next), `${s.storeName} is now ${titleCase(next).toLowerCase()}`, (u) =>
                                            setData((list) => list.map((x) => (x.id === u.id ? u : x))),
                                        );
                                    }}
                                >
                                    {SELLER_STATUSES.map((st) => (
                                        <option key={st} value={st}>
                                            {titleCase(st)}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    className="btn btn-xs btn-danger-outline"
                                    disabled={busy === s.id}
                                    onClick={() =>
                                        window.confirm(`Delete ${s.storeName}? This removes the store and its listings and cannot be undone.`) &&
                                        run(s.id, () => sellersApi.remove(s.id), `${s.storeName} deleted`, () =>
                                            setData((list) => list.filter((x) => x.id !== s.id)),
                                        )
                                    }
                                >
                                    Delete
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Customers() {
    const { data: customers, error, loading, reload } = useAsync(() => customersApi.list(), []);
    if (error) return <ErrorMessage error={error} onRetry={reload} />;
    if (loading && !customers) return <Spinner />;
    return (
        <div className="table-wrap card">
            <table className="table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Location</th>
                        <th>Joined</th>
                        <th className="num">Orders</th>
                    </tr>
                </thead>
                <tbody>
                    {customers.map((c) => (
                        <tr key={c.id}>
                            <td>{c.name}</td>
                            <td>{c.email}</td>
                            <td>{c.phone || "—"}</td>
                            <td>{[c.address?.city, c.address?.province].filter(Boolean).join(", ") || "—"}</td>
                            <td>{formatDate(c.createdAt)}</td>
                            <td className="num">
                                <Link to={`/admin?tab=orders`}>{c.orderCount}</Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Listings() {
    const [q, setQ] = useState("");
    const { data, error, loading, reload, setData } = useAsync(() => productsApi.search({ includeInactive: true, q, size: 100 }), [q]);
    const [busy, run] = useAction();
    if (error) return <ErrorMessage error={error} onRetry={reload} />;
    return (
        <section>
            <form
                className="inline-search"
                onSubmit={(e) => {
                    e.preventDefault();
                    setQ(new FormData(e.currentTarget).get("q"));
                }}
            >
                <input name="q" type="search" placeholder="Search all listings" defaultValue={q} aria-label="Search all listings" />
                <button type="submit" className="btn btn-secondary btn-sm">
                    Search
                </button>
            </form>
            {loading && !data ? (
                <Spinner />
            ) : (
                <div className="table-wrap card">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Listing</th>
                                <th>Seller</th>
                                <th>Category</th>
                                <th className="num">Price</th>
                                <th className="num">Qty</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.content.map((p) => (
                                <tr key={p.id}>
                                    <td>
                                        <Link to={`/products/${p.id}`}>{p.name}</Link>
                                    </td>
                                    <td>
                                        <Link to={`/sellers/${p.sellerId}`}>{p.sellerName}</Link>
                                        {p.sellerStatus !== "ACTIVE" && (
                                            <>
                                                {" "}
                                                <StatusBadge status={p.sellerStatus} />
                                            </>
                                        )}
                                    </td>
                                    <td>{categoryLabel(p.category)}</td>
                                    <td className="num">{formatPrice(p.price)}</td>
                                    <td className="num">{p.quantity}</td>
                                    <td>
                                        <select
                                            aria-label={`Status for ${p.name}`}
                                            value={p.status}
                                            disabled={busy === p.id}
                                            onChange={(e) =>
                                                run(p.id, () => productsApi.updateStatus(p.id, e.target.value), "Listing status updated", (u) =>
                                                    setData((d) => ({ ...d, content: d.content.map((x) => (x.id === u.id ? u : x)) })),
                                                )
                                            }
                                        >
                                            {PRODUCT_STATUSES.map((s) => (
                                                <option key={s} value={s}>
                                                    {titleCase(s)}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

const TABS = [
    ["overview", "Overview", Overview],
    ["orders", "Orders", Orders],
    ["sellers", "Sellers", Sellers],
    ["customers", "Customers", Customers],
    ["listings", "Listings", Listings],
];

export default function AdminDashboard() {
    const [params, setParams] = useSearchParams();
    const tab = params.get("tab") ?? "overview";
    const Active = (TABS.find(([id]) => id === tab) ?? TABS[0])[2];
    return (
        <main className="container page">
            <h1 className="page-title">Admin dashboard</h1>
            <nav className="tabs" role="tablist">
                {TABS.map(([id, label]) => (
                    <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "active" : ""} onClick={() => setParams({ tab: id })}>
                        {label}
                    </button>
                ))}
            </nav>
            <Active />
        </main>
    );
}
