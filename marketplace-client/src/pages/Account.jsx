import { useState } from "react";
import { Link } from "react-router-dom";
import { customersApi } from "../api/services.js";
import { useAuth, useToast } from "../context/contexts.js";
import { useAsync } from "../hooks/useAsync.js";
import { fieldError } from "../utils/forms.js";
import { formatDate } from "../utils/format.js";
import Field from "../components/Field.jsx";
import { ErrorMessage, Spinner } from "../components/Feedback.jsx";

function CustomerProfileForm({ customer, onSaved }) {
    const toast = useToast();
    const [form, setForm] = useState(customer);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);

    const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    const setAddr = (e) => setForm((f) => ({ ...f, address: { ...f.address, [e.target.name]: e.target.value } }));

    const save = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
            const updated = await customersApi.update(customer.id, form);
            onSaved(updated);
            toast.success("Profile saved");
        } catch (err) {
            setError(err);
        } finally {
            setSaving(false);
        }
    };

    return (
        <form className="card form" onSubmit={save}>
            <h2>Personal information</h2>
            <div className="form-row">
                <Field label="Full name" name="name" value={form.name} onChange={set} error={fieldError(error, "name")} />
                <Field label="Phone" name="phone" type="tel" value={form.phone ?? ""} onChange={set} error={fieldError(error, "phone")} />
            </div>
            <Field label="Email" name="email" type="email" value={form.email} onChange={set} error={fieldError(error, "email")} />
            <h2>Default shipping address</h2>
            <Field label="Street address" name="street" value={form.address?.street ?? ""} onChange={setAddr} />
            <div className="form-row">
                <Field label="City" name="city" value={form.address?.city ?? ""} onChange={setAddr} />
                <Field label="Province" name="province" value={form.address?.province ?? ""} onChange={setAddr} />
                <Field label="Postal code" name="postalCode" value={form.address?.postalCode ?? ""} onChange={setAddr} />
            </div>
            <Field label="Country" name="country" value={form.address?.country ?? ""} onChange={setAddr} />
            <ErrorMessage error={error && !error.fieldErrors?.length ? error : null} title="Couldn't save profile" />
            <div className="button-row">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? "Saving…" : "Save changes"}
                </button>
            </div>
        </form>
    );
}

function CustomerAccount({ user }) {
    const { data: customer, error, loading, reload, setData } = useAsync(() => customersApi.get(user.customerId ?? user.id), [user.customerId, user.id]);
    if (loading && !customer) return <Spinner />;
    if (error) return <ErrorMessage error={error} onRetry={reload} />;
    return (
        <div className="two-col">
            <CustomerProfileForm key={customer.id} customer={customer} onSaved={setData} />
            <aside className="card account-side">
                <h2>Shortcuts</h2>
                <Link to="/orders">Purchase history →</Link>
                <Link to="/watchlist">Saved items →</Link>
                <Link to="/cart">Shopping cart →</Link>
                <p className="muted small">Member since {formatDate(customer.createdAt)}</p>
            </aside>
        </div>
    );
}

export default function Account() {
    const { user } = useAuth();
    return (
        <main className="container page">
            <h1 className="page-title">My account</h1>
            {user.role === "CUSTOMER" ? (
                <CustomerAccount user={user} />
            ) : (
                <section className="card account-side">
                    <p>
                        Signed in as <strong>{user.name}</strong> ({user.email}) · {user.role.toLowerCase()} account
                    </p>
                    {user.role === "SELLER" && <Link to="/seller?tab=profile">Edit your store profile in Seller Studio →</Link>}
                    {user.role === "ADMIN" && <Link to="/admin">Go to the admin dashboard →</Link>}
                </section>
            )}
        </main>
    );
}
