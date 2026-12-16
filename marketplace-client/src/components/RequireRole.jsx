import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/contexts.js";
import { EmptyState } from "./Feedback.jsx";

// Hides pages from the wrong role. This is a UX guard only: the API enforces
// authorization on every request (US08-WP04).
export default function RequireRole({ roles, children }) {
    const { user } = useAuth();
    const location = useLocation();

    if (!user) {
        const redirect = encodeURIComponent(location.pathname + location.search);
        return <Navigate to={`/login?redirect=${redirect}`} replace />;
    }
    if (roles && !roles.includes(user.role)) {
        return (
            <main className="container page">
                <EmptyState icon="🔒" title="This page isn't available for your account">
                    You're signed in as a {user.role.toLowerCase()}. Sign in with a different account to continue.
                </EmptyState>
            </main>
        );
    }
    return children;
}
