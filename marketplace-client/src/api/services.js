import apiClient, { healthClient } from "./apiClient.js";

const data = (promise) => promise.then((res) => res.data);

// Drop empty query parameters so URLs stay clean.
const clean = (params = {}) =>
    Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""),
    );

export const systemApi = {
    health: () => data(healthClient.get("/health")),
};

export const authApi = {
    me: () => data(apiClient.get("/auth/me")),
};

// The service filters and sorts but returns every match as a plain array, while the
// pages expect a Spring-style page. Slice it here so callers can stay page-based.
const toPage = (result, { page = 0, size = 12 } = {}) => {
    if (!Array.isArray(result)) return result;
    const pageNo = Math.max(0, Number(page) || 0);
    const pageSize = Math.max(1, Number(size) || 12);
    return {
        content: result.slice(pageNo * pageSize, (pageNo + 1) * pageSize),
        page: pageNo,
        size: pageSize,
        totalElements: result.length,
        totalPages: Math.ceil(result.length / pageSize),
    };
};

// Listings only carry a sellerId, but cards and the detail page show the stall's
// name. One shared seller lookup fills that in; it's refreshed every 30 seconds.
let sellerLookup = null;
let sellerLookupAt = 0;
const sellersById = () => {
    if (!sellerLookup || Date.now() - sellerLookupAt > 30_000) {
        sellerLookupAt = Date.now();
        sellerLookup = data(apiClient.get("/sellers"))
            .then((list) => new Map(list.map((s) => [s.id, s])))
            .catch(() => {
                sellerLookup = null;
                return new Map();
            });
    }
    return sellerLookup;
};

const withSeller = (p, sellers) =>
    p && {
        ...p,
        // Same rule as Product.available() on the service, which isn't serialised.
        available: p.available ?? (p.status === "ACTIVE" && p.quantity > 0),
        sellerName: p.sellerName ?? sellers.get(p.sellerId)?.storeName,
        sellerStatus: p.sellerStatus ?? sellers.get(p.sellerId)?.status,
    };

const product = (promise) => Promise.all([data(promise), sellersById()]).then(([p, sellers]) => withSeller(p, sellers));

export const productsApi = {
    search: (params = {}) =>
        Promise.all([data(apiClient.get("/products", { params: clean(params) })), sellersById()]).then(([result, sellers]) => {
            const page = toPage(result, params);
            return { ...page, content: page.content.map((p) => withSeller(p, sellers)) };
        }),
    get: (id) => product(apiClient.get(`/products/${id}`)),
    create: (p) => product(apiClient.post("/products", p)),
    update: (id, p) => product(apiClient.put(`/products/${id}`, p)),
    updateStatus: (id, status) => product(apiClient.patch(`/products/${id}/status`, { status })),
    updateQuantity: (id, quantity) => product(apiClient.patch(`/products/${id}/quantity`, { quantity })),
    remove: (id) => data(apiClient.delete(`/products/${id}`)),
};

// Stall pages show how many listings each seller has live; count them from the
// public product list, which only holds active listings.
const withListingCounts = async (sellers) => {
    const list = [sellers].flat();
    if (list.every((s) => s.activeListings !== undefined)) return sellers;
    const products = await data(apiClient.get("/products"));
    const counted = list.map((s) => ({
        ...s,
        activeListings: s.activeListings ?? products.filter((p) => p.sellerId === s.id && p.status === "ACTIVE").length,
    }));
    return Array.isArray(sellers) ? counted : counted[0];
};

export const sellersApi = {
    list: (params) => data(apiClient.get("/sellers", { params: clean(params) })).then(withListingCounts),
    get: (id) => data(apiClient.get(`/sellers/${id}`)).then(withListingCounts),
    update: (id, seller) => data(apiClient.put(`/sellers/${id}`, seller)),
    updateStatus: (id, status) =>
        data(apiClient.patch(`/sellers/${id}/status`, { status })),
};

// The service stores an address as one line of text; the pages edit it as fields.
// The line is "street, city, province, postal code, country", optionally led by the
// recipient's name on orders. Anything that doesn't split cleanly lands in street.
const ADDRESS_PARTS = ["street", "city", "province", "postalCode", "country"];

const toAddressLine = (address) =>
    typeof address === "string"
        ? address
        : [address?.name, ...ADDRESS_PARTS.map((k) => address?.[k])].map((v) => (v ?? "").trim()).filter(Boolean).join(", ");

const fromAddressLine = (line) => {
    if (line && typeof line === "object") return line;
    const parts = (line ?? "").split(",").map((v) => v.trim());
    if (parts.length === ADDRESS_PARTS.length + 1) {
        const [name, ...rest] = parts;
        return { name, ...Object.fromEntries(ADDRESS_PARTS.map((k, i) => [k, rest[i]])) };
    }
    if (parts.length === ADDRESS_PARTS.length) return Object.fromEntries(ADDRESS_PARTS.map((k, i) => [k, parts[i]]));
    return { street: line ?? "" };
};

const fromCustomer = (c) => (c && !c.address ? { ...c, address: fromAddressLine(c.shippingAddress) } : c);

// The service keeps no status history, only the current status and when the order was placed.
const ORDER_FLOW = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED"];
const fromOrder = (o) => {
    if (!o) return o;
    const reached = o.status === "CANCELLED" ? ["PLACED", "CANCELLED"] : ORDER_FLOW.slice(0, ORDER_FLOW.indexOf(o.status) + 1);
    return {
        ...o,
        shippingAddress: fromAddressLine(o.shippingAddress),
        items: (o.items ?? []).map((i) => ({ productName: i.name, ...i })),
        statusHistory: o.statusHistory ?? reached.map((status) => ({ status, at: status === "PLACED" ? o.createdAt : null })),
    };
};

export const customersApi = {
    list: () => data(apiClient.get("/customers")).then((list) => list.map(fromCustomer)),
    get: (id) => data(apiClient.get(`/customers/${id}`)).then(fromCustomer),
    update: (id, customer) =>
        data(
            apiClient.put(`/customers/${id}`, {
                name: customer.name,
                email: customer.email,
                phone: customer.phone,
                shippingAddress: toAddressLine(customer.address),
            }),
        ).then(fromCustomer),
};

export const ordersApi = {
    // Only product ids and quantities are sent; prices and totals are always
    // calculated by the server (US05: clients cannot submit a trusted total).
    place: (order) =>
        data(apiClient.post("/orders", { ...order, shippingAddress: toAddressLine(order.shippingAddress) })).then(fromOrder),
    // The service doesn't filter by status, so that filter is applied here.
    list: ({ status, ...params } = {}) =>
        data(apiClient.get("/orders", { params: clean(params) })).then((list) =>
            list.map(fromOrder).filter((o) => !status || o.status === status),
        ),
    get: (id) => data(apiClient.get(`/orders/${id}`)).then(fromOrder),
    cancel: (id) => data(apiClient.post(`/orders/${id}/cancel`)).then(fromOrder),
    // Cancelling has its own endpoint (it restores stock); the status endpoint only moves orders forward.
    updateStatus: (id, status) =>
        status === "CANCELLED"
            ? ordersApi.cancel(id)
            : data(apiClient.patch(`/orders/${id}/status`, { status })).then(fromOrder),
};

export const adminApi = {
    // The service only returns counts, so the dashboard's breakdowns are worked out
    // here from the lists an admin can already read.
    summary: async () => {
        const counts = await data(apiClient.get("/admin/summary"));
        if (counts.ordersByStatus) return counts;
        const [orders, products, sellers] = await Promise.all([
            ordersApi.list(),
            data(apiClient.get("/products", { params: { includeInactive: true } })),
            data(apiClient.get("/sellers", { params: { all: true } })),
        ]);
        const ordersByStatus = Object.fromEntries([...ORDER_FLOW, "CANCELLED"].map((s) => [s, 0]));
        orders.forEach((o) => (ordersByStatus[o.status] = (ordersByStatus[o.status] ?? 0) + 1));
        return {
            ...counts,
            ordersByStatus,
            revenue: orders.filter((o) => o.status !== "CANCELLED").reduce((sum, o) => sum + Number(o.total ?? 0), 0),
            activeProducts: products.filter((p) => p.status === "ACTIVE").length,
            suspendedSellers: sellers.filter((s) => s.status === "SUSPENDED").length,
            lowStock: products.filter((p) => p.status === "ACTIVE" && p.quantity <= 2),
        };
    },
};
