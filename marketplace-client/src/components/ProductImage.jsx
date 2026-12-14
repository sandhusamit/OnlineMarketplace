import { useState } from "react";
import { categoryIcon } from "../utils/constants.js";

const hue = (id = "") => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

// Shows the listing photo, or a generated placeholder tile when a listing has
// no image (or the URL fails to load).
export default function ProductImage({ product, size = "md" }) {
    const [failed, setFailed] = useState(false);
    if (product?.imageUrl && !failed) {
        return (
            <div className={`product-image product-image-${size}`}>
                <img src={product.imageUrl} alt={product.name} loading="lazy" onError={() => setFailed(true)} />
            </div>
        );
    }
    const h = hue(product?.id);
    return (
        <div
            className={`product-image product-image-${size} placeholder`}
            style={{ background: `radial-gradient(circle at 30% 25%, hsl(${h} 60% 93%), hsl(${(h + 30) % 360} 42% 80%))` }}
            role="img"
            aria-label={product?.name}
        >
            <span>{categoryIcon(product?.category)}</span>
        </div>
    );
}
