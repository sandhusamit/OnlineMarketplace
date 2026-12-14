import { Link } from "react-router-dom";
import { systemApi } from "../api/services.js";
import { USE_MOCK_API, API_BASE_URL } from "../api/apiClient.js";
import { resetMockDatabase } from "../api/mock/mockAdapter.js";
import { useAsync } from "../hooks/useAsync.js";
import { CATEGORIES } from "../utils/constants.js";
import { LogoMark } from "./Navbar.jsx";

function BackendStatus() {
    const { data, error, loading } = useAsync(() => systemApi.health(), []);
    const status = loading ? "Connecting..." : error ? "Disconnected" : "Connected";
    const tone = loading ? "neutral" : error ? "danger" : "success";
    return (
        <span className={`status-dot status-${tone}`} title={data ? JSON.stringify(data) : API_BASE_URL}>
            Backend status: {status}
        </span>
    );
}

export default function Footer() {
    const reset = () => {
        if (window.confirm("Reset all demo data (products, orders, accounts) to the original seed?")) {
            resetMockDatabase();
            window.location.reload();
        }
    };

    return (
        <footer className="site-footer">
            <div className="container footer-grid">
                <div className="footer-brand">
                    <Link to="/" className="logo" aria-label="Agora home">
                        <LogoMark />
                        <span className="logo-word">agora</span>
                    </Link>
                    <p>A neighbourhood market for the whole country. Independent sellers, honest listings, good things passed along.</p>
                </div>
                <div>
                    <h4>Shop</h4>
                    <Link to="/register">Create an account</Link>
                    <Link to="/search">Browse the market</Link>
                    <Link to="/sellers">All stalls</Link>
                    <Link to="/watchlist">Saved items</Link>
                </div>
                <div>
                    <h4>Sell</h4>
                    <Link to="/register?role=SELLER">Open a stall</Link>
                    <Link to="/seller">Seller Studio</Link>
                    <Link to="/seller/products/new">List an item</Link>
                </div>
                <div>
                    <h4>Aisles</h4>
                    {CATEGORIES.slice(0, 4).map((c) => (
                        <Link key={c.id} to={`/search?category=${c.id}`}>
                            {c.label}
                        </Link>
                    ))}
                </div>
                <div>
                    <h4>System</h4>
                    <BackendStatus />
                    <span className="muted small">
                        Data source: {USE_MOCK_API ? "demo data (in-browser mock API)" : API_BASE_URL}
                    </span>
                    {USE_MOCK_API && (
                        <button type="button" className="link-button small" onClick={reset}>
                            Reset demo data
                        </button>
                    )}
                </div>
            </div>
            <div className="container footer-bottom">
                © {new Date().getFullYear()} Agora Online Marketplace · COMP303 project
            </div>
        </footer>
    );
}
