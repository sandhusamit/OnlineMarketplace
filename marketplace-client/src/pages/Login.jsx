import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { USE_MOCK_API } from "../api/apiClient.js";
import { DEMO_PASSWORD } from "../api/mock/seed.js";
import { useAuth } from "../context/contexts.js";
import { fieldError } from "../utils/forms.js";
import Field from "../components/Field.jsx";
import { ErrorMessage } from "../components/Feedback.jsx";

const DEMO_ACCOUNTS = [
    { label: "Customer", email: "alice@example.com" },
    { label: "Seller", email: "techhub@example.com" },
    { label: "Admin", email: "admin@marketplace.test" },
];

const homeFor = (role) => (role === "ADMIN" ? "/admin" : role === "SELLER" ? "/seller" : "/");

export default function Login() {
    const { login, user } = useAuth();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const redirect = params.get("redirect");
    if (user && !submitting) return <Navigate to={redirect || homeFor(user.role)} replace />;

    const submit = async (credentials) => {
        setSubmitting(true);
        setError(null);
        try {
            const u = await login(credentials);
            navigate(redirect || homeFor(u.role), { replace: true });
        } catch (err) {
            setError(err);
            setSubmitting(false);
        }
    };

    const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    return (
        <main className="container page auth-page">
            <form
                className="card form auth-card"
                onSubmit={(e) => {
                    e.preventDefault();
                    submit(form);
                }}
            >
                <h1>Sign in to your account</h1>
                <p className="muted">
                    New here? <Link to="/register">Create an account</Link>
                </p>
                <Field label="Email" type="email" name="email" value={form.email} onChange={set} error={fieldError(error, "email")} autoComplete="email" autoFocus />
                <Field label="Password" type="password" name="password" value={form.password} onChange={set} error={fieldError(error, "password")} autoComplete="current-password" />
                <ErrorMessage error={error && !error.fieldErrors?.length ? error : null} title="Sign-in failed" />
                <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
                    {submitting ? "Signing in…" : "Sign in"}
                </button>

                {USE_MOCK_API && (
                    <div className="demo-accounts">
                        <span className="muted small">Demo accounts:</span>
                        {DEMO_ACCOUNTS.map((a) => (
                            <button key={a.email} type="button" className="btn btn-secondary btn-sm" disabled={submitting} onClick={() => submit({ email: a.email, password: DEMO_PASSWORD })}>
                                {a.label}
                            </button>
                        ))}
                    </div>
                )}
            </form>
        </main>
    );
}
