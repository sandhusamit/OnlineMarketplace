import { Link } from "react-router-dom";
import { useShop } from "../context/contexts.js";
import { conditionLabel } from "../utils/constants.js";
import { formatPrice } from "../utils/format.js";
import ProductImage from "./ProductImage.jsx";

export function WatchButton({ product, label = false }) {
    const { isWatching, toggleWatch } = useShop();
    const watching = isWatching(product.id);
    return (
        <button
            type="button"
            className={`watch-button${watching ? " watching" : ""}${label ? " with-label" : ""}`}
            aria-pressed={watching}
            aria-label={watching ? "Remove from watchlist" : "Add to watchlist"}
            onClick={(e) => {
                e.preventDefault();
                toggleWatch(product);
            }}
        >
            {watching ? "♥" : "♡"}
            {label && <span>{watching ? "Watching" : "Add to Watchlist"}</span>}
        </button>
    );
}

export default function ProductCard({ product, layout = "grid" }) {
    const lowStock = product.quantity > 0 && product.quantity <= 3;
    return (
        <article className={`product-card product-card-${layout}`}>
            <Link to={`/products/${product.id}`} className="product-card-image">
                <ProductImage product={product} />
            </Link>
            <WatchButton product={product} />
            <div className="product-card-body">
                <Link to={`/products/${product.id}`} className="product-card-title">
                    {product.name}
                </Link>
                <div className="product-card-meta">{conditionLabel(product.condition)}</div>
                <div className="product-card-price">{formatPrice(product.price)}</div>
                <div className="product-card-shipping">
                    {product.price >= 100 ? "Free shipping" : "+ shipping"}
                </div>
                {product.quantity === 0 ? (
                    <div className="stock-note out">Out of stock</div>
                ) : lowStock ? (
                    <div className="stock-note low">Only {product.quantity} left</div>
                ) : null}
                {layout === "list" && product.description && (
                    <p className="product-card-description">{product.description}</p>
                )}
                <div className="product-card-seller">
                    <Link to={`/sellers/${product.sellerId}`}>{product.sellerName}</Link>
                </div>
            </div>
        </article>
    );
}
