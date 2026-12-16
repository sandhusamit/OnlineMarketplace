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
            aria-label={watching ? "Remove from saved items" : "Save for later"}
            onClick={(e) => {
                e.preventDefault();
                toggleWatch(product);
            }}
        >
            {watching ? "♥" : "♡"}
            {label && <span>{watching ? "Saved for later" : "Save for later"}</span>}
        </button>
    );
}

export default function ProductCard({ product, layout = "grid" }) {
    const lowStock = product.quantity > 0 && product.quantity <= 3;
    return (
        <article className={`product-card product-card-${layout}`}>
            <div className="product-card-media">
                <Link to={`/products/${product.id}`} className="product-card-image" tabIndex={-1} aria-hidden="true">
                    <ProductImage product={product} />
                </Link>
                <span className={`condition-sticker condition-${String(product.condition).toLowerCase()}`}>
                    {conditionLabel(product.condition)}
                </span>
                <WatchButton product={product} />
            </div>
            <div className="product-card-body">
                <div className="product-card-seller">
                    <Link to={`/sellers/${product.sellerId}`}>{product.sellerName}</Link>
                </div>
                <Link to={`/products/${product.id}`} className="product-card-title">
                    {product.name}
                </Link>
                {layout === "list" && product.description && (
                    <p className="product-card-description">{product.description}</p>
                )}
                {product.quantity === 0 ? (
                    <div className="stock-note out">Sold out</div>
                ) : lowStock ? (
                    <div className="stock-note low">Only {product.quantity} left</div>
                ) : null}
                <div className="product-card-footer">
                    <span className="product-card-price price-tag">{formatPrice(product.price)}</span>
                    <span className="product-card-shipping">
                        {product.price >= 100 ? "Ships free" : "+ shipping"}
                    </span>
                </div>
            </div>
        </article>
    );
}
