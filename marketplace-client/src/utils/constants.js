// Domain enums shared by the UI. Keep these in sync with the REST contract
// documented in marketplace-client/README.md.

export const ROLES = {
    CUSTOMER: "CUSTOMER",
    SELLER: "SELLER",
    ADMIN: "ADMIN",
};

export const CATEGORIES = [
    { id: "ELECTRONICS", label: "Electronics", icon: "💻" },
    { id: "FASHION", label: "Fashion", icon: "👟" },
    { id: "HOME_GARDEN", label: "Home & Garden", icon: "🪴" },
    { id: "SPORTS", label: "Sporting Goods", icon: "🚲" },
    { id: "TOYS", label: "Toys & Hobbies", icon: "🧸" },
    { id: "BOOKS", label: "Books & Media", icon: "📚" },
    { id: "COLLECTIBLES", label: "Collectibles & Art", icon: "🏺" },
    { id: "AUTOMOTIVE", label: "Auto & Parts", icon: "🚗" },
];

export const categoryLabel = (id) =>
    CATEGORIES.find((c) => c.id === id)?.label ?? id;

export const categoryIcon = (id) =>
    CATEGORIES.find((c) => c.id === id)?.icon ?? "📦";

export const CONDITIONS = [
    { id: "NEW", label: "New" },
    { id: "OPEN_BOX", label: "Open box" },
    { id: "REFURBISHED", label: "Refurbished" },
    { id: "USED", label: "Used" },
];

export const conditionLabel = (id) =>
    CONDITIONS.find((c) => c.id === id)?.label ?? id;

export const PRODUCT_STATUSES = ["ACTIVE", "INACTIVE", "DISCONTINUED"];

export const SELLER_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"];

export const ORDER_STATUSES = [
    "PENDING",
    "CONFIRMED",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
];

// Valid order-status transitions (US07-WP01). The server is the authority;
// the client only uses this table to decide which buttons to show.
export const ORDER_TRANSITIONS = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["DELIVERED"],
    DELIVERED: [],
    CANCELLED: [],
};

// Customers may cancel their own order until it ships (US06-WP01).
export const CUSTOMER_CANCELLABLE = ["PENDING", "CONFIRMED"];

export const SORT_OPTIONS = [
    { id: "newest", label: "Newly listed" },
    { id: "price_asc", label: "Price: lowest first" },
    { id: "price_desc", label: "Price: highest first" },
    { id: "name_asc", label: "Name: A–Z" },
];

export const isPurchasable = (product) =>
    product?.status === "ACTIVE" && product?.quantity > 0;
