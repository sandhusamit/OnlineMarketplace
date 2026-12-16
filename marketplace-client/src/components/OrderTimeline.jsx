import { formatDateTime, titleCase } from "../utils/format.js";

const FLOW = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED"];

export default function OrderTimeline({ order }) {
    const reached = Object.fromEntries(order.statusHistory.map((h) => [h.status, h.at]));
    const done = (s) => s in reached;
    if (order.status === "CANCELLED") {
        return (
            <ol className="timeline cancelled">
                {order.statusHistory.map((h) => (
                    <li key={h.status} className="done">
                        <span className="timeline-dot" />
                        <span>{titleCase(h.status)}</span>
                        <span className="muted small">{formatDateTime(h.at)}</span>
                    </li>
                ))}
            </ol>
        );
    }
    return (
        <ol className="timeline">
            {FLOW.map((s) => (
                <li key={s} className={done(s) ? "done" : ""}>
                    <span className="timeline-dot" />
                    <span>{titleCase(s)}</span>
                    <span className="muted small">{reached[s] ? formatDateTime(reached[s]) : ""}</span>
                </li>
            ))}
        </ol>
    );
}
