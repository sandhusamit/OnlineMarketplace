import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ordersApi, productsApi, sellersApi } from "../../api/services.js";
import { useAuth, useToast } from "../../context/contexts.js";
import { useAsync } from "../../hooks/useAsync.js";
import { PRODUCT_STATUSES, categoryLabel } from "../../utils/constants.js";
import { formatDate, formatPrice, shortId, titleCase } from "../../utils/format.js";
import { fieldError } from "../../utils/forms.js";
import Field from "../../components/Field.jsx";
import ProductImage from "../../components/ProductImage.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { EmptyState, ErrorMessage, Spinner } from "../../components/Feedback.jsx";

function StockInput({ product, onSave }) {
    const [value, setValue] = useState(String(product.quantity));
    const dirty = value !== String(product.quantity);
    return (
        <form
            className="inline-edit"
            onSubmit={(e) => {
                e.preventDefault();
                onSave(Number(value));
            }}
        >
            <input type="number" min="0" step="1" aria-label={`Quantity for ${product.name}`} value={value} onChange={(e) => setValue(e.target.value)} />
            {dirty && (
                <button type="submit" className="btn btn-primary btn-xs">
                    Save
                </button>
            )}
        </form>
    );
}

function Listings({ sellerId }) {
    const toast = useToast();
    const [filter, setFilter] = useState("");
    const { data, error, loading, reload, setData } = useAsync(
        () => productsApi.search({ sellerId, includeInactive: true, size: 100 }),
        [sellerId],
    );

    const replace = (updated) =>
        setData((d) => ({ ...d, content: d.content.map((p) => (p.id === updated.id ? updated : p)) }));

    const act = async (fn, message) => {
        try {
            const updated = await fn();
            if (updated) replace(updated);
            toast.success(message);
        } catch (err) {
            toast.error(err.fieldErrors?.[0]?.message ?? err.message);
        }
    };

    const remove = async (product) => {
        if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
        try {
            await productsApi.remove(product.id);
            setData((d) => ({ ...d, content: d.content.filter((p) => p.id !== product.id), totalElements: d.totalElements - 1 }));
            toast.success("Listing deleted");
        } catch (err) {
            toast.error(err.message);
        }
    };

    if (error) return <ErrorMessage error={error} onRetry={reload} />;
    if (loading && !data) return <Spinner />;

    const products = data.content.filter((p) => !filter || p.status === filter || (filter === "SOLD_OUT" && p.quantity === 0));
    const counts = {
        ACTIVE: data.content.filter((p) => p.status === "ACTIVE").length,
        SOLD_OUT: data.content.filter((p) => p.quantity === 0).length,
    };

    return (
        <section>
            <div className="page-header">
                <div className="chips">
                    {[
                        ["", `All (${data.content.length})`],
                        ["ACTIVE", `Active (${counts.ACTIVE})`],
                        ["SOLD_OUT", `Out of stock (${counts.SOLD_OUT})`],
                        ["INACTIVE", "Hidden"],
                        ["DISCONTINUED", "Discontinued"],
                    ].map(([id, label]) => (
                        <button key={id} type="button" className={`chip${filter === id ? " active" : ""}`} onClick={() => setFilter(id)}>
                            {label}
                        </button>
                    ))}
                </div>
                <Link to="/seller/products/new" className="btn btn-primary">
                    + Create listing
                </Link>
            </div>
            {products.length === 0 ? (
                <EmptyState icon="🏷️" title={data.content.length ? "No listings match this filter" : "You haven't listed anything yet"}>
                    {!data.content.length && <Link to="/seller/products/new">Create your first listing</Link>}
                </EmptyState>
            ) : (
                <div className="table-wrap card">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Listing</th>
                                <th className="num">Price</th>
                                <th>Available</th>
                                <th>Status</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {products.map((p) => (
                                <tr key={p.id}>
                                    <td>
                                        <div className="listing-cell">
                                            <ProductImage product={p} size="xs" />
                                            <div>
                                                <Link to={`/products/${p.id}`}>{p.name}</Link>
                                                <div className="muted small">
                                                    {categoryLabel(p.category)} · Listed {formatDate(p.createdAt)}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="num">{formatPrice(p.price)}</td>
                                    <td>
                                        <StockInput
                                            key={p.quantity}
                                            product={p}
                                            onSave={(q) => act(() => productsApi.updateQuantity(p.id, q), "Quantity updated")}
                                        />
                                    </td>
                                    <td>
                                        <select
                                            aria-label={`Status for ${p.name}`}
                                            value={p.status}
                                            onChange={(e) => act(() => productsApi.updateStatus(p.id, e.target.value), "Status updated")}
                                        >
                                            {PRODUCT_STATUSES.map((s) => (
                                                <option key={s} value={s}>
                                                    {titleCase(s)}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="actions">
                                        <Link to={`/seller/products/${p.id}/edit`} className="btn btn-secondary btn-xs">
                                            Edit
                                        </Link>
                                        <button type="button" className="btn btn-danger-outline btn-xs" onClick={() => remove(p)}>
                                            Delete
                                        </button>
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

function Sales() {
    const { data: orders, error, loading, reload } = useAsync(() => ordersApi.list(), []);
    if (error) return <ErrorMessage error={error} onRetry={reload} />;
    if (loading && !orders) return <Spinner />;
    if (!orders.length) return <EmptyState icon="📦" title="No sales yet">When customers buy your items, orders appear here.</EmptyState>;
    return (
        <div className="table-wrap card">
            <table className="table">
                <thead>
                    <tr>
                        <th>Order</th>
                        <th>Date</th>
                        <th>Buyer</th>
                        <th>Items</th>
                        <th className="num">Your total</th>
                        <th>Status</th>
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
                            <td>{o.items.map((i) => `${i.productName} × ${i.quantity}`).join(", ")}</td>
                            <td className="num">{formatPrice(o.sellerSubtotal)}</td>
                            <td>
                                <StatusBadge status={o.status} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function StoreProfile({ sellerId }) {
    const toast = useToast();
    const { data: seller, error: loadError, loading, reload, setData } = useAsync(() => sellersApi.get(sellerId), [sellerId]);
    if (loadError) return <ErrorMessage error={loadError} onRetry={reload} />;
    if (loading && !seller) return <Spinner />;
    return <StoreProfileForm key={seller.id} seller={seller} onSaved={(s) => (setData(s), toast.success("Store profile saved"))} />;
}

function StoreProfileForm({ seller, onSaved }) {
    const [form, setForm] = useState(seller);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);
    const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const save = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
            onSaved(await sellersApi.update(seller.id, form));
        } catch (err) {
            setError(err);
        } finally {
            setSaving(false);
        }
    };

    return (
        <form className="card form narrow" onSubmit={save}>
            <div className="form-row">
                <Field label="Store name" name="storeName" value={form.storeName} onChange={set} error={fieldError(error, "storeName")} />
                <Field label="Contact name" name="contactName" value={form.contactName} onChange={set} error={fieldError(error, "contactName")} />
            </div>
            <div className="form-row">
                <Field label="Phone" name="phone" value={form.phone ?? ""} onChange={set} error={fieldError(error, "phone")} />
                <Field label="Location" name="location" value={form.location ?? ""} onChange={set} placeholder="City, Province" />
            </div>
            <Field label="Email" value={form.email} disabled hint="Contact the administrator to change your account email." />
            <Field label="About your store" as="textarea" rows={4} name="description" value={form.description ?? ""} onChange={set} error={fieldError(error, "description")} />
            <ErrorMessage error={error && !error.fieldErrors?.length ? error : null} title="Couldn't save" />
            <div className="button-row">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? "Saving…" : "Save profile"}
                </button>
                <Link to={`/sellers/${seller.id}`} className="btn btn-secondary">
                    View public store
                </Link>
            </div>
        </form>
    );
}

const TABS = [
    ["listings", "Listings"],
    ["sales", "Sales"],
    ["profile", "Store profile"],
];

export default function SellerDashboard() {
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const tab = params.get("tab") ?? "listings";

    return (
        <main className="container page">
            <div className="page-header">
                <h1 className="page-title">Seller Studio</h1>
            </div>
            <nav className="tabs" role="tablist">
                {TABS.map(([id, label]) => (
                    <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "active" : ""} onClick={() => setParams({ tab: id })}>
                        {label}
                    </button>
                ))}
            </nav>
            {tab === "listings" && <Listings sellerId={user.sellerId} />}
            {tab === "sales" && <Sales />}
            {tab === "profile" && <StoreProfile sellerId={user.sellerId} />}
        </main>
    );
}
