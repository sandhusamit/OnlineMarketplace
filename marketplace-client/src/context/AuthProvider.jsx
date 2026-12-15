import { useCallback, useEffect, useMemo, useState } from "react";
import { authApi } from "../api/services.js";
import { TOKEN_STORAGE_KEY } from "../api/apiClient.js";
import { AuthContext } from "./contexts.js";

const USER_STORAGE_KEY = "marketplace.user";

const readStoredUser = () => {
    try {
        return JSON.parse(localStorage.getItem(USER_STORAGE_KEY));
    } catch {
        return null;
    }
};

export default function AuthProvider({ children }) {
    const [user, setUser] = useState(() =>
        localStorage.getItem(TOKEN_STORAGE_KEY) ? readStoredUser() : null,
    );

    const persist = useCallback((session) => {
        if (session) {
            localStorage.setItem(TOKEN_STORAGE_KEY, session.token);
            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(session.user));
            setUser(session.user);
        } else {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
            localStorage.removeItem(USER_STORAGE_KEY);
            setUser(null);
        }
    }, []);

    const logout = useCallback(() => persist(null), [persist]);

    // Re-validate a stored session on load; an expired token signs the user out.
    useEffect(() => {
        if (!localStorage.getItem(TOKEN_STORAGE_KEY)) return;
        authApi.me().then(
            (me) => {
                localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(me));
                setUser(me);
            },
            (err) => err.status === 401 && persist(null),
        );
    }, [persist]);

    useEffect(() => {
        window.addEventListener("marketplace:unauthorized", logout);
        return () => window.removeEventListener("marketplace:unauthorized", logout);
    }, [logout]);

    const value = useMemo(
        () => ({
            user,
            isAuthenticated: Boolean(user),
            hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
            login: async (credentials) => {
                const session = await authApi.login(credentials);
                persist(session);
                return session.user;
            },
            register: async (payload) => {
                const session = await authApi.register(payload);
                persist(session);
                return session.user;
            },
            logout,
        }),
        [user, persist, logout],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
