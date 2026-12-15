import { formatPrice } from "../utils/format.js";

export default function OrderSummary({ totals, estimate = false, itemCount, children }) {
    return (
        <aside className="summary card">
            <h2>{estimate ? "Order summary" : "Order total"}</h2>
            <dl>
                <dt>Items{itemCount !== undefined && ` (${itemCount})`}</dt>
                <dd>{formatPrice(totals.subtotal)}</dd>
                <dt>Shipping</dt>
                <dd>{totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}</dd>
                <dt>{estimate ? "Estimated tax (13%)" : "Tax"}</dt>
                <dd>{formatPrice(totals.tax)}</dd>
                <dt className="summary-total">{estimate ? "Estimated total" : "Total"}</dt>
                <dd className="summary-total">{formatPrice(totals.total)}</dd>
            </dl>
            {estimate && <p className="muted small">The final total is calculated by the marketplace when you place your order.</p>}
            {children}
        </aside>
    );
}
