import { useEffect, useMemo, useState } from "react";
import { ShopContext } from "./contexts.js";

const CART_KEY = "marketplace.cart";
const WATCH_KEY = "marketplace.watchlist";

const read = (key) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? [];
    } catch {
        return [];
    }
};

// The cart stores product ids, quantities and a display snapshot only. Prices
// shown in the cart are estimates; the server calculates the real total.
const snapshot = (product) => ({
    id: product.id,
    name: product.name,
    price: product.price,
    category: product.category,
    imageUrl: product.imageUrl,
    sellerId: product.sellerId,
    sellerName: product.sellerName,
    condition: product.condition,
});

export default function ShopProvider({ children }) {
    const [cart, setCart] = useState(() => read(CART_KEY));
    const [watchlist, setWatchlist] = useState(() => read(WATCH_KEY));

    useEffect(() => localStorage.setItem(CART_KEY, JSON.stringify(cart)), [cart]);
    useEffect(() => localStorage.setItem(WATCH_KEY, JSON.stringify(watchlist)), [watchlist]);

    const value = useMemo(
        () => ({
            cart,
            cartCount: cart.reduce((n, i) => n + i.quantity, 0),
            addToCart: (product, quantity = 1) =>
                setCart((items) => {
                    const existing = items.find((i) => i.product.id === product.id);
                    if (existing) {
                        return items.map((i) =>
                            i.product.id === product.id
                                ? { product: snapshot(product), quantity: i.quantity + quantity }
                                : i,
                        );
                    }
                    return [...items, { product: snapshot(product), quantity }];
                }),
            setQuantity: (productId, quantity) =>
                setCart((items) =>
                    items.map((i) => (i.product.id === productId ? { ...i, quantity } : i)),
                ),
            removeFromCart: (productId) =>
                setCart((items) => items.filter((i) => i.product.id !== productId)),
            clearCart: () => setCart([]),

            watchlist,
            isWatching: (productId) => watchlist.some((p) => p.id === productId),
            toggleWatch: (product) =>
                setWatchlist((items) =>
                    items.some((p) => p.id === product.id)
                        ? items.filter((p) => p.id !== product.id)
                        : [snapshot(product), ...items],
                ),
        }),
        [cart, watchlist],
    );

    return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
