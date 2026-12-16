import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/contexts.js";
import { homeFor, rememberReturnTo, serverAuthUrl, takeReturnTo } from "../utils/auth.js";
import { ErrorMessage, Spinner } from "../components/Feedback.jsx";

// /login and /register: hand off to the server-rendered pages on marketplace-service.
export function ServerAuthRedirect({ page }) {
    const [params] = useSearchParams();

    useEffect(() => {
        rememberReturnTo(params.get("redirect"));
        window.location.replace(serverAuthUrl(page, { role: params.get("role") }));
    }, [page, params]);

    return (
        <main className="container page">
            <Spinner label={page === "register" ? "Opening registration…" : "Opening sign-in…"} />
        </main>
    );
}

// /auth/callback#token=…: the service sends users here after signing in or registering.
export function AuthCallback() {
    const { signInWithToken } = useAuth();
    const navigate = useNavigate();
    const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token"));
    const [signInError, setSignInError] = useState(null);
    const started = useRef(false);

    useEffect(() => {
        if (started.current) return; // StrictMode runs effects twice in development.
        started.current = true;

        // Remove the token from the address bar and browser history.
        window.history.replaceState(null, "", window.location.pathname);
        if (!token) return;

        signInWithToken(token).then(
            (user) => navigate(takeReturnTo() || homeFor(user.role), { replace: true }),
            setSignInError,
        );
    }, [token, signInWithToken, navigate]);

    const error = token ? signInError : { message: "The sign-in response didn't include a session. Please try again." };
    if (!error) {
        return (
            <main className="container page">
                <Spinner label="Signing you in…" />
            </main>
        );
    }
    return (
        <main className="container page">
            <ErrorMessage error={error} title="Sign-in failed" />
            <p>
                <Link to="/login" className="btn btn-primary">
                    Try again
                </Link>
            </p>
        </main>
    );
}
