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
    const [category, setCategory] = useState(onSearchPage ? (params.get("category") ?? "") : "");

    const submit = (e) => {
        e.preventDefault();
        const next = new URLSearchParams();
        if (q.trim()) next.set("q", q.trim());
        if (category) next.set("category", category);
        navigate(`/search?${next}`);
    };

    return (
        <form className="search-bar" role="search" onSubmit={submit}>
            <span className="search-icon" aria-hidden="true">⌕</span>
            <input
                type="search"
                placeholder="Search for anything"
                aria-label="Search for anything"
                value={q}
                onChange={(e) => setQ(e.target.value)}
            />
            <select
                aria-label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
            >
                <option value="">All categories</option>
                {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                        {c.label}
                    </option>
                ))}
            </select>
            <button type="submit" className="btn btn-primary">
                Search
            </button>
        </form>
    );
}

export default function Navbar() {
    const { user, hasRole, logout } = useAuth();
    const { cartCount, watchlist } = useShop();
    const location = useLocation();
    const navigate = useNavigate();

    const signOut = () => {
        logout();
        navigate("/");
    };

    return (
        <header className="site-header">
            <div className="topbar container">
                <div className="topbar-left">
                    {user ? (
                        <span>
                            Hi <strong>{user.name.split(" ")[0]}</strong>!{" "}
                            <button type="button" className="link-button" onClick={signOut}>
                                Sign out
                            </button>
                        </span>
                    ) : (
                        <span>
                            Hi! <Link to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}>Sign in</Link> or{" "}
                            <Link to="/register">register</Link>
                        </span>
                    )}
                    <Link to="/search?sort=price_asc&maxPrice=50">Daily Deals</Link>
                    <Link to="/sellers">Stores</Link>
                </div>
                <nav className="topbar-right" aria-label="Account">
                    {hasRole("SELLER") ? (
                        <NavLink to="/seller">Seller Hub</NavLink>
                    ) : (
                        !user && <Link to="/register?role=SELLER">Sell</Link>
                    )}
                    {hasRole("ADMIN") && <NavLink to="/admin">Admin</NavLink>}
                    {hasRole("CUSTOMER") && <NavLink to="/orders">My Orders</NavLink>}
                    {user && <NavLink to="/account">My Account</NavLink>}
                    <NavLink to="/watchlist">
                        Watchlist{watchlist.length > 0 && ` (${watchlist.length})`}
                    </NavLink>
                    <NavLink to="/cart" className="cart-link" aria-label={`Cart, ${cartCount} items`}>
                        <span aria-hidden="true">🛒</span>
                        {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
                    </NavLink>
                </nav>
            </div>
            <div className="mainbar container">
                <Link to="/" className="logo" aria-label="Online Marketplace home">
                    <span className="logo-mark">◆</span>
                    <span>
                        market<strong>place</strong>
                    </span>
                </Link>
                <SearchBar key={location.key} />
            </div>
            <nav className="category-nav container" aria-label="Categories">
                <NavLink to="/" end>
                    Home
                </NavLink>
                {CATEGORIES.map((c) => (
                    <Link key={c.id} to={`/search?category=${c.id}`}>
                        {c.label}
                    </Link>
                ))}
            </nav>
        </header>
    );
}
