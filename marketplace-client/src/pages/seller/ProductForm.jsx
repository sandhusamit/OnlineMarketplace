import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { productsApi } from "../../api/services.js";
import { useAuth, useToast } from "../../context/contexts.js";
import { useAsync } from "../../hooks/useAsync.js";
import { CATEGORIES, CONDITIONS, PRODUCT_STATUSES } from "../../utils/constants.js";
import { fieldError } from "../../utils/forms.js";
import { titleCase } from "../../utils/format.js";
import Field from "../../components/Field.jsx";
import ProductImage from "../../components/ProductImage.jsx";
import { ErrorMessage, Spinner } from "../../components/Feedback.jsx";

const EMPTY = {
    name: "",
    description: "",
    category: "",
    condition: "NEW",
    price: "",
    quantity: 1,
    status: "ACTIVE",
    imageUrl: "",
};

function ListingForm({ initial, isNew }) {
    const navigate = useNavigate();
    const toast = useToast();
    const { user } = useAuth();
    const [form, setForm] = useState(initial);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);
    const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        const payload = {
            ...form,
            // The service requires the owning seller on create; on update it keeps the existing owner.
            sellerId: isNew ? user.sellerId : initial.sellerId,
            price: form.price === "" ? "" : Number(form.price),
            quantity: form.quantity === "" ? "" : Number(form.quantity),
        };
        try {
            const saved = isNew ? await productsApi.create(payload) : await productsApi.update(initial.id, payload);
            toast.success(isNew ? "Your listing is live!" : "Listing updated");
            navigate(`/products/${saved.id}`);
        } catch (err) {
            setError(err);
            setSaving(false);
        }
    };

    const err = (f) => fieldError(error, f);

    return (
        <div className="two-col">
            <form className="card form" onSubmit={submit} noValidate>
                <Field label="Title" name="name" value={form.name} onChange={set} error={err("name")} maxLength={120} hint={`${form.name.length}/120 — include brand, model and key details`} />
                <div className="form-row">
                    <Field label="Category" as="select" name="category" value={form.category} onChange={set} error={err("category")}>
                        <option value="">Select a category</option>
                        {CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.label}
                            </option>
                        ))}
                    </Field>
                    <Field label="Condition" as="select" name="condition" value={form.condition} onChange={set} error={err("condition")}>
                        {CONDITIONS.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.label}
                            </option>
                        ))}
                    </Field>
                </div>
                <div className="form-row">
                    <Field label="Price (CAD)" type="number" min="0.01" step="0.01" name="price" value={form.price} onChange={set} error={err("price")} />
                    <Field label="Quantity available" type="number" min="0" step="1" name="quantity" value={form.quantity} onChange={set} error={err("quantity")} />
                    <Field label="Status" as="select" name="status" value={form.status} onChange={set} error={err("status")}>
                        {PRODUCT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {titleCase(s)}
                            </option>
                        ))}
                    </Field>
                </div>
                <Field label="Image URL (optional)" type="url" name="imageUrl" value={form.imageUrl} onChange={set} error={err("imageUrl")} placeholder="https://…" />
                <Field label="Description" as="textarea" rows={6} name="description" value={form.description} onChange={set} error={err("description")} hint={`${form.description.length}/2000`} />
                <ErrorMessage error={error && !error.fieldErrors?.length ? error : null} title="Couldn't save listing" />
                {error?.fieldErrors?.length > 0 && <div className="alert alert-error small">Please fix the highlighted fields.</div>}
                <div className="button-row">
                    <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
                        {saving ? "Saving…" : isNew ? "List it" : "Save changes"}
                    </button>
                    <Link to="/seller" className="btn btn-secondary btn-lg">
                        Cancel
                    </Link>
                </div>
            </form>
            <aside className="card preview">
                <h2>Preview</h2>
                <ProductImage product={{ ...form, id: initial.id ?? form.name }} />
                <p className="preview-title">{form.name || "Your item title"}</p>
                <p className="price-big">{form.price ? `$${Number(form.price).toFixed(2)}` : "$0.00"}</p>
            </aside>
        </div>
    );
}

export default function ProductForm() {
    const { id } = useParams();
    const { user } = useAuth();
    const isNew = !id;
    const { data, error, loading, reload } = useAsync(() => (isNew ? Promise.resolve(EMPTY) : productsApi.get(id)), [id]);

    return (
        <main className="container page">
            <nav className="breadcrumbs">
                <Link to="/seller">Seller Studio</Link> › <span>{isNew ? "Create listing" : "Edit listing"}</span>
            </nav>
            <h1 className="page-title">{isNew ? "Create a listing" : "Edit listing"}</h1>
            {error ? (
                <ErrorMessage error={error} onRetry={reload} />
            ) : loading || !data ? (
                <Spinner />
            ) : !isNew && user.role === "SELLER" && data.sellerId !== user.sellerId ? (
                <div className="alert alert-error">You can only edit your own listings.</div>
            ) : (
                <ListingForm key={id ?? "new"} initial={data} isNew={isNew} />
            )}
        </main>
    );
}
