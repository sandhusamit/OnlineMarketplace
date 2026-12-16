// Sign-in and registration are server-rendered by marketplace-service (Thymeleaf).
// The client sends users there with ?client=react; after a successful sign-in the
// service redirects back to /auth/callback#token=<jwt>.

export const AUTH_BASE_URL = (import.meta.env.VITE_AUTH_BASE_URL || "http://localhost:8081").replace(/\/$/, "");

// Where to go after sign-in, kept while the user is on the server's pages.
const RETURN_TO_KEY = "marketplace.returnTo";

export const homeFor = (role) => (role === "ADMIN" ? "/admin" : role === "SELLER" ? "/seller" : "/");

// Only same-app paths are accepted, so a crafted ?redirect= can't send users elsewhere.
const isAppPath = (path) => typeof path === "string" && path.startsWith("/") && !path.startsWith("//");

export function rememberReturnTo(path) {
    if (isAppPath(path)) sessionStorage.setItem(RETURN_TO_KEY, path);
    else sessionStorage.removeItem(RETURN_TO_KEY);
}

export function takeReturnTo() {
    const path = sessionStorage.getItem(RETURN_TO_KEY);
    sessionStorage.removeItem(RETURN_TO_KEY);
    return isAppPath(path) ? path : null;
}

export function serverAuthUrl(page, { role } = {}) {
    const url = new URL(`${AUTH_BASE_URL}/${page}`);
    url.searchParams.set("client", "react");
    if (role === "SELLER" || role === "CUSTOMER") url.searchParams.set("role", role);
    return url.toString();
}
