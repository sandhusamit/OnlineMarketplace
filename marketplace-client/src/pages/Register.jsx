import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth, useToast } from "../context/contexts.js";
import { fieldError } from "../utils/forms.js";
import Field from "../components/Field.jsx";
import { ErrorMessage } from "../components/Feedback.jsx";

export default function Register() {
    const { register } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const [form, setForm] = useState({
        role: params.get("role") === "SELLER" ? "SELLER" : "CUSTOMER",
        name: "",
        email: "",
        password: "",
        storeName: "",
        phone: "",
    });
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    const isSeller = form.role === "SELLER";

    const submit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        try {
            const user = await register(form);
            toast.success(`Welcome, ${user.name.split(" ")[0]}!`);
            navigate(user.role === "SELLER" ? "/seller" : "/account", { replace: true });
        } catch (err) {
            setError(err);
            setSubmitting(false);
        }
    };

    return (
        <main className="container page auth-page">
            <form className="card form auth-card" onSubmit={submit}>
                <h1>Create an account</h1>
                <p className="muted">
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
                <div className="segmented segmented-wide" role="radiogroup" aria-label="Account type">
                    {[
                        ["CUSTOMER", "Personal account", "Buy from sellers"],
                        ["SELLER", "Seller account", "List items for sale"],
                    ].map(([role, label, hint]) => (
                        <button key={role} type="button" role="radio" aria-checked={form.role === role} className={form.role === role ? "active" : ""} onClick={() => setForm((f) => ({ ...f, role }))}>
                            <strong>{label}</strong>
                            <span className="small">{hint}</span>
                        </button>
                    ))}
                </div>
                <Field label="Full name" name="name" value={form.name} onChange={set} error={fieldError(error, "name")} autoComplete="name" />
                {isSeller && <Field label="Store name" name="storeName" value={form.storeName} onChange={set} error={fieldError(error, "storeName")} />}
                <Field label="Email" type="email" name="email" value={form.email} onChange={set} error={fieldError(error, "email")} autoComplete="email" />
                <Field label="Phone (optional)" type="tel" name="phone" value={form.phone} onChange={set} error={fieldError(error, "phone")} autoComplete="tel" />
                <Field
                    label="Password"
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={set}
                    error={fieldError(error, "password")}
                    hint="At least 8 characters"
                    autoComplete="new-password"
                />
                <ErrorMessage error={error && !error.fieldErrors?.length ? error : null} title="Registration failed" />
                <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
                    {submitting ? "Creating account…" : isSeller ? "Create seller account" : "Create personal account"}
                </button>
            </form>
        </main>
    );
}
