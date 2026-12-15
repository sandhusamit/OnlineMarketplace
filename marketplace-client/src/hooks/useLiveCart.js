import { productsApi } from "../api/services.js";
import { useShop } from "../context/contexts.js";
import { useAsync } from "./useAsync.js";

const SHIPPING_FEE = 9.99;
const FREE_SHIPPING_THRESHOLD = 100;
const TAX_RATE = 0.13;

/**
 * Re-reads every cart product from the API so the cart reflects current
 * prices and stock, and flags lines that can't be purchased as-is.
 * Totals here are estimates for display; the order API calculates the real one.
 */
export function useLiveCart() {
    const { cart } = useShop();
    const ids = cart.map((i) => i.product.id);
    const { data: live, loading, error, reload } = useAsync(
        () =>
            Promise.all(
                ids.map((id) => productsApi.get(id).catch((err) => ({ id, missing: true, err }))),
            ),
        [ids],
    );

    const lines = cart.map((item) => {
        const product = live?.find((p) => p.id === item.product.id);
        let problem = null;
        if (product?.missing) problem = "This listing is no longer available.";
        else if (product && !product.available) {
            problem = product.quantity === 0 ? "Out of stock." : "This item is no longer for sale.";
        } else if (product && product.quantity < item.quantity) {
            problem = `Only ${product.quantity} available — reduce the quantity.`;
        }
        const price = product && !product.missing ? product.price : item.product.price;
        return {
            ...item,
            live: product && !product.missing ? product : null,
            price,
            priceChanged: product && !product.missing && product.price !== item.product.price,
            lineTotal: Math.round(price * item.quantity * 100) / 100,
            problem,
        };
    });

    const subtotal = Math.round(lines.reduce((s, l) => s + l.lineTotal, 0) * 100) / 100;
    const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const tax = Math.round(subtotal * TAX_RATE * 100) / 100;

    return {
        lines,
        loading,
        error,
        reload,
        hasProblems: lines.some((l) => l.problem),
        estimate: { subtotal, shipping, tax, total: Math.round((subtotal + shipping + tax) * 100) / 100 },
    };
}
