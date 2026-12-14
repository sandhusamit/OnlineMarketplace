import { Link } from "react-router-dom";
import { useShop } from "../context/contexts.js";
import ProductCard from "../components/ProductCard.jsx";
import { EmptyState } from "../components/Feedback.jsx";

export default function Watchlist() {
    const { watchlist } = useShop();
    return (
        <main className="container page">
            <h1 className="page-title">Watchlist</h1>
            {watchlist.length === 0 ? (
                <EmptyState icon="♡" title="Your watchlist is empty">
                    Tap the heart on any listing to keep an eye on it. <Link to="/search">Browse listings</Link>
                </EmptyState>
            ) : (
                <>
                    <p className="muted">Prices shown are from when you saved the item — open a listing for the latest price and stock.</p>
                    <div className="product-grid">
                        {watchlist.map((p) => (
                            <ProductCard key={p.id} product={{ quantity: 1, ...p }} />
                        ))}
                    </div>
                </>
            )}
        </main>
    );
}
