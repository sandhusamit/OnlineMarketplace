import { titleCase } from "../utils/format.js";

const TONES = {
    ACTIVE: "success",
    DELIVERED: "success",
    PROCESSING: "info",
    SHIPPED: "info",
    PLACED: "warning",
    INACTIVE: "neutral",
    DISCONTINUED: "neutral",
    SUSPENDED: "danger",
    CANCELLED: "danger",
};

export default function StatusBadge({ status }) {
    return <span className={`badge badge-${TONES[status] ?? "neutral"}`}>{titleCase(status)}</span>;
}
