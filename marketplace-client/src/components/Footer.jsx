import { Link } from "react-router-dom";
import { systemApi } from "../api/services.js";
import { USE_MOCK_API, API_BASE_URL } from "../api/apiClient.js";
import { resetMockDatabase } from "../api/mock/mockAdapter.js";
import { useAsync } from "../hooks/useAsync.js";
import { CATEGORIES } from "../utils/constants.js";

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
                <div>
                    <h4>Buy</h4>
                    <Link to="/register">Registration</Link>
                    <Link to="/search">Browse all listings</Link>
                    <Link to="/sellers">Stores</Link>
                    <Link to="/watchlist">Watchlist</Link>
                </div>
                <div>
                    <h4>Sell</h4>
                    <Link to="/register?role=SELLER">Start selling</Link>
                    <Link to="/seller">Seller Hub</Link>
                    <Link to="/seller/products/new">Create a listing</Link>
                </div>
                <div>
                    <h4>Categories</h4>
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
                © {new Date().getFullYear()} Online Marketplace · COMP303 project
            </div>
        </footer>
    );
}
