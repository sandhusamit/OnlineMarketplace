import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth, useShop } from "../context/contexts.js";
import { CATEGORIES } from "../utils/constants.js";

function SearchBar() {
    const navigate = useNavigate();
    const location = useLocation();
    const [params] = useSearchParams();
    const onSearchPage = location.pathname === "/search";
    const [q, setQ] = useState(onSearchPage ? (params.get("q") ?? "") : "");

    const submit = (e) => {
        e.preventDefault();
        const next = new URLSearchParams();
        if (q.trim()) next.set("q", q.trim());
        // Searching from inside an aisle keeps you in that aisle.
        if (onSearchPage && params.get("category")) next.set("category", params.get("category"));
        navigate(`/search?${next}`);
    };

    return (
        <form className="search-bar" role="search" onSubmit={submit}>
            <input
                type="search"
                placeholder="What are you hunting for today?"
                aria-label="Search listings"
                value={q}
                onChange={(e) => setQ(e.target.value)}
            />
            <button type="submit" className="search-submit" aria-label="Search">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
                    <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
            </button>
        </form>
    );
}

export function LogoMark() {
    return (
        <svg className="logo-mark" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
            <path d="M3 12 6 5h20l3 7z" fill="var(--accent)" />
            <path d="M3 12h26v2.5a3.25 3.25 0 0 1-6.5 0 3.25 3.25 0 0 1-6.5 0 3.25 3.25 0 0 1-6.5 0 3.25 3.25 0 0 1-6.5 0z" fill="var(--tag)" />
            <path d="M6 18v9h20v-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M13 27v-5h6v5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
    );
}

export default function Navbar() {
    const { user, hasRole, logout } = useAuth();
    const { cartCount, watchlist } = useShop();
    const location = useLocation();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const activeCategory = location.pathname === "/search" ? params.get("category") : null;

    const signOut = () => {
        logout();
        navigate("/");
    };

    return (
        <header className="site-header">
            <div className="topbar">
                <div className="container topbar-inner">
                    <span className="topbar-left">Free shipping over $100 · Every stall run by an independent Canadian seller</span>
                    <span className="topbar-right">
                        {hasRole("SELLER") ? (
                            <Link to="/seller">Seller Studio →</Link>
                        ) : (
                            !user && <Link to="/register?role=SELLER">Open your own stall →</Link>
                        )}
                        {hasRole("ADMIN") && <Link to="/admin">Admin console →</Link>}
                    </span>
                </div>
            </div>

            <div className="mainbar container">
                <Link to="/" className="logo" aria-label="Agora home">
                    <LogoMark />
                    <span className="logo-word">agora</span>
                </Link>
                <SearchBar key={location.key} />
                <nav className="account-nav" aria-label="Account">
                    {user ? (
                        <>
                            <NavLink to="/account" className="nav-item">
                                <span className="nav-kicker">Hello, {user.name.split(" ")[0]}</span>
                                <span>Account</span>
                            </NavLink>
                            {hasRole("CUSTOMER") && (
                                <NavLink to="/orders" className="nav-item">
                                    <span className="nav-kicker">Track</span>
                                    <span>Orders</span>
                                </NavLink>
                            )}
                            <button type="button" className="nav-item nav-button" onClick={signOut}>
                                <span className="nav-kicker">Done?</span>
                                <span>Sign out</span>
                            </button>
                        </>
                    ) : (
                        <Link
                            to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}
                            className="nav-item"
                        >
                            <span className="nav-kicker">Welcome</span>
                            <span>Sign in</span>
                        </Link>
                    )}
                    <NavLink to="/watchlist" className="icon-link" aria-label={`Saved items, ${watchlist.length}`}>
                        <span aria-hidden="true">♥</span>
                        {watchlist.length > 0 && <span className="icon-count">{watchlist.length}</span>}
                    </NavLink>
                    <NavLink to="/cart" className="icon-link cart-link" aria-label={`Cart, ${cartCount} items`}>
                        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                            <path d="M4 9h16l-1.6 10.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                            <path d="M8.5 9 11 3.5M15.5 9 13 3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        {cartCount > 0 && <span className="icon-count cart-count">{cartCount}</span>}
                    </NavLink>
                </nav>
            </div>

            <nav className="category-nav container" aria-label="Aisles">
                {CATEGORIES.map((c) => (
                    <Link key={c.id} to={`/search?category=${c.id}`} className={activeCategory === c.id ? "active" : ""}>
                        <span aria-hidden="true">{c.icon}</span> {c.label}
                    </Link>
                ))}
                <span className="category-nav-divider" aria-hidden="true" />
                <Link to="/search?sort=price_asc&maxPrice=50">Under $50</Link>
                <NavLink to="/sellers">All stalls</NavLink>
            </nav>
        </header>
    );
}
