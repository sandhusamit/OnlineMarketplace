// In-browser implementation of the marketplace REST contract, plugged into
// axios as a custom adapter. It lets the React client be developed and
// demonstrated before the gateway endpoints exist, and doubles as an
// executable reference for the business rules the backend must enforce.
//
// Data is persisted in localStorage; call resetMockDatabase() (exposed in the
// footer) to restore the seed data.

import { AxiosError } from "axios";
import {
    seedCustomers,
    seedOrders,
    seedProducts,
    seedSellers,
    seedUsers,
} from "./seed.js";

const DB_KEY = "marketplace.mockdb.v1";
const LATENCY_MS = 250;

const CATEGORIES = ["ELECTRONICS", "FASHION", "HOME_GARDEN", "SPORTS", "TOYS", "BOOKS", "COLLECTIBLES", "AUTOMOTIVE"];
const CONDITIONS = ["NEW", "OPEN_BOX", "REFURBISHED", "USED"];
const PRODUCT_STATUSES = ["ACTIVE", "INACTIVE", "DISCONTINUED"];
const SELLER_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"];
const TRANSITIONS = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["DELIVERED"],
    DELIVERED: [],
    CANCELLED: [],
};
const CUSTOMER_CANCELLABLE = ["PENDING", "CONFIRMED"];
const TAX_RATE = 0.13;
const FREE_SHIPPING_THRESHOLD = 100;
const SHIPPING_FEE = 9.99;

// ---------------------------------------------------------------- database

const freshDb = () =>
    structuredClone({
        users: seedUsers,
        customers: seedCustomers,
        sellers: seedSellers,
        products: seedProducts,
        orders: seedOrders,
    });

let db = load();

function load() {
    try {
        const raw = localStorage.getItem(DB_KEY);
        if (raw) return JSON.parse(raw);
    } catch {
        // fall through to seed data
    }
    return freshDb();
}

const save = () => localStorage.setItem(DB_KEY, JSON.stringify(db));

export function resetMockDatabase() {
    db = freshDb();
    save();
}

const newId = (prefix) =>
    `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const now = () => new Date().toISOString();
const round2 = (n) => Math.round(n * 100) / 100;

// ----------------------------------------------------------------- errors

class ApiError extends Error {
    constructor(status, code, message, fieldErrors = []) {
        super(message);
        this.status = status;
        this.code = code;
        this.fieldErrors = fieldErrors;
    }
}

const REASONS = { 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 409: "Conflict", 500: "Internal Server Error" };

const notFound = (what, id) => new ApiError(404, "RESOURCE_NOT_FOUND", `${what} ${id} was not found.`);
const forbidden = (msg = "You do not have permission to perform this action.") => new ApiError(403, "FORBIDDEN", msg);
const unauthorized = () => new ApiError(401, "UNAUTHORIZED", "Please sign in to continue.");
const conflict = (code, msg) => new ApiError(409, code, msg);

function validationError(fieldErrors) {
    return new ApiError(400, "VALIDATION_ERROR", "Request validation failed", fieldErrors);
}

function check(fieldErrors) {
    const errors = fieldErrors.filter(Boolean);
    if (errors.length) throw validationError(errors);
}

const fe = (field, message) => ({ field, message });
const isBlank = (v) => v === undefined || v === null || String(v).trim() === "";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ------------------------------------------------------------------- auth

function currentUser(config) {
    const header = config.headers?.Authorization ?? config.headers?.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token?.startsWith("mock-token.")) return null;
    return db.users.find((u) => u.id === token.slice("mock-token.".length)) ?? null;
}

const requireUser = (user) => {
    if (!user) throw unauthorized();
    return user;
};

const requireRole = (user, ...roles) => {
    requireUser(user);
    if (!roles.includes(user.role)) throw forbidden();
    return user;
};

const publicUser = (u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    customerId: u.customerId ?? null,
    sellerId: u.sellerId ?? null,
});

const session = (u) => ({ token: `mock-token.${u.id}`, user: publicUser(u) });

// ---------------------------------------------------------------- helpers

const sellerById = (id) => db.sellers.find((s) => s.id === id);
const productById = (id) => db.products.find((p) => p.id === id);

function presentProduct(p) {
    const seller = sellerById(p.sellerId);
    return {
        ...p,
        sellerName: seller?.storeName ?? "Unknown seller",
        sellerStatus: seller?.status ?? "SUSPENDED",
        available: p.status === "ACTIVE" && p.quantity > 0 && seller?.status === "ACTIVE",
    };
}

// Mirrors the seller service: storeName, contactName and email are required on
// creation; email is fixed afterwards (the update payload has no email field).
function validateSellerProfile(body, { creating }) {
    check([
        isBlank(body.storeName) ? fe("storeName", "Store name is required") : null,
        String(body.storeName ?? "").length > 80 ? fe("storeName", "Store name must be at most 80 characters") : null,
        isBlank(body.contactName) ? fe("contactName", "Contact name is required") : null,
        creating && isBlank(body.email) ? fe("email", "Email is required") : null,
        creating && !isBlank(body.email) && !EMAIL_RE.test(body.email) ? fe("email", "Enter a valid email address") : null,
        String(body.description ?? "").length > 1000 ? fe("description", "Description must be at most 1000 characters") : null,
    ]);
}

const sellerProfileFields = (body) => ({
    storeName: String(body.storeName).trim(),
    contactName: String(body.contactName).trim(),
    phone: String(body.phone ?? "").trim(),
    description: String(body.description ?? "").trim(),
    location: String(body.location ?? "").trim(),
});

function createSeller(body) {
    const seller = {
        id: newId("s"),
        userId: body.userId ?? null,
        ...sellerProfileFields(body),
        email: String(body.email).trim().toLowerCase(),
        status: "ACTIVE",
        createdAt: now(),
    };
    db.sellers.push(seller);
    return seller;
}

function presentSeller(s) {
    const products = db.products.filter((p) => p.sellerId === s.id);
    const soldItems = db.orders
        .filter((o) => o.status !== "CANCELLED")
        .flatMap((o) => o.items)
        .filter((i) => i.sellerId === s.id)
        .reduce((n, i) => n + i.quantity, 0);
    return {
        ...s,
        activeListings: products.filter((p) => p.status === "ACTIVE").length,
        itemsSold: soldItems,
    };
}

const canManageProduct = (user, product) =>
    user && (user.role === "ADMIN" || (user.role === "SELLER" && user.sellerId === product.sellerId));

function paginate(items, page = 0, size = 12) {
    const p = Math.max(0, Number(page) || 0);
    const s = Math.min(100, Math.max(1, Number(size) || 12));
    return {
        content: items.slice(p * s, p * s + s),
        page: p,
        size: s,
        totalElements: items.length,
        totalPages: Math.max(1, Math.ceil(items.length / s)),
    };
}

function validateProduct(body) {
    const price = Number(body.price);
    const quantity = Number(body.quantity);
    check([
        isBlank(body.name) ? fe("name", "Title is required") : null,
        !isBlank(body.name) && String(body.name).trim().length < 3 ? fe("name", "Title must be at least 3 characters") : null,
        String(body.name ?? "").length > 120 ? fe("name", "Title must be at most 120 characters") : null,
        String(body.description ?? "").length > 2000 ? fe("description", "Description must be at most 2000 characters") : null,
        !CATEGORIES.includes(body.category) ? fe("category", "Choose a valid category") : null,
        !CONDITIONS.includes(body.condition) ? fe("condition", "Choose a valid condition") : null,
        isBlank(body.price) || !Number.isFinite(price) || price <= 0 ? fe("price", "Price must be greater than 0") : null,
        price > 1000000 ? fe("price", "Price must be at most 1,000,000") : null,
        isBlank(body.quantity) || !Number.isInteger(quantity) || quantity < 0 ? fe("quantity", "Quantity must be a whole number of 0 or more") : null,
        body.status !== undefined && !PRODUCT_STATUSES.includes(body.status) ? fe("status", "Choose a valid status") : null,
    ]);
    return {
        name: String(body.name).trim(),
        description: String(body.description ?? "").trim(),
        category: body.category,
        condition: body.condition,
        price: round2(price),
        quantity,
        status: body.status ?? "ACTIVE",
        imageUrl: String(body.imageUrl ?? "").trim(),
    };
}

function validateAddress(a, prefix) {
    return [
        isBlank(a?.street) ? fe(`${prefix}.street`, "Street address is required") : null,
        isBlank(a?.city) ? fe(`${prefix}.city`, "City is required") : null,
        isBlank(a?.province) ? fe(`${prefix}.province`, "Province is required") : null,
        isBlank(a?.postalCode) ? fe(`${prefix}.postalCode`, "Postal code is required") : null,
        isBlank(a?.country) ? fe(`${prefix}.country`, "Country is required") : null,
    ];
}

function restoreStock(order) {
    for (const item of order.items) {
        const product = productById(item.productId);
        if (product) product.quantity += item.quantity;
    }
}

function setOrderStatus(order, status) {
    order.status = status;
    order.updatedAt = now();
    order.statusHistory.push({ status, at: order.updatedAt });
}

function orderVisibleTo(user, order) {
    if (user.role === "ADMIN") return true;
    if (user.role === "CUSTOMER") return order.customerId === user.customerId;
    if (user.role === "SELLER") return order.items.some((i) => i.sellerId === user.sellerId);
    return false;
}

function presentOrderFor(user, order) {
    if (user.role !== "SELLER") return order;
    // Sellers only see their own lines of a multi-seller order.
    const items = order.items.filter((i) => i.sellerId === user.sellerId);
    return { ...order, items, sellerSubtotal: round2(items.reduce((s, i) => s + i.lineTotal, 0)) };
}

// ----------------------------------------------------------------- routes

const REPLY = Symbol("reply");
const reply = (status, data) => ({ [REPLY]: true, status, data });

const routes = [];
const route = (method, pattern, handler) => {
    const keys = [];
    const regex = new RegExp(
        "^" + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "/?$",
    );
    routes.push({ method, regex, keys, handler });
};

// --- auth

route("post", "/auth/login", ({ body }) => {
    check([
        isBlank(body.email) ? fe("email", "Email is required") : null,
        isBlank(body.password) ? fe("password", "Password is required") : null,
    ]);
    const user = db.users.find((u) => u.email.toLowerCase() === String(body.email).trim().toLowerCase());
    if (!user || user.password !== body.password) {
        throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
    }
    if (user.role === "SELLER" && sellerById(user.sellerId)?.status === "SUSPENDED") {
        throw forbidden("This seller account has been suspended. Contact the marketplace administrator.");
    }
    return session(user);
});

route("post", "/auth/register", ({ body }) => {
    const role = body.role ?? "CUSTOMER";
    check([
        isBlank(body.name) ? fe("name", "Name is required") : null,
        isBlank(body.email) ? fe("email", "Email is required") : null,
        !isBlank(body.email) && !EMAIL_RE.test(body.email) ? fe("email", "Enter a valid email address") : null,
        String(body.password ?? "").length < 8 ? fe("password", "Password must be at least 8 characters") : null,
        !["CUSTOMER", "SELLER"].includes(role) ? fe("role", "Choose customer or seller") : null,
        role === "SELLER" && isBlank(body.storeName) ? fe("storeName", "Store name is required") : null,
    ]);
    const email = String(body.email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
        throw new ApiError(409, "DUPLICATE_EMAIL", "An account with this email already exists.", [
            fe("email", "This email is already registered"),
        ]);
    }
    const user = { id: newId("u"), name: String(body.name).trim(), email, password: body.password, role };
    if (role === "CUSTOMER") {
        const customer = {
            id: newId("c"), userId: user.id, name: user.name, email, phone: body.phone ?? "",
            address: { street: "", city: "", province: "", postalCode: "", country: "Canada" },
            createdAt: now(),
        };
        db.customers.push(customer);
        user.customerId = customer.id;
    } else {
        const seller = createSeller({ userId: user.id, storeName: body.storeName, contactName: user.name, email, phone: body.phone });
        user.sellerId = seller.id;
    }
    db.users.push(user);
    save();
    return reply(201, session(user));
});

route("get", "/auth/me", ({ user }) => publicUser(requireUser(user)));

// --- products

route("get", "/products", ({ params, user }) => {
    const { q, category, sellerId, condition, minPrice, maxPrice, inStock, includeInactive, sort = "newest", page, size } = params;
    const privileged =
        includeInactive === "true" &&
        user && (user.role === "ADMIN" || (user.role === "SELLER" && user.sellerId === sellerId));
    if (includeInactive === "true" && !privileged) throw forbidden();

    let items = db.products.map(presentProduct);
    if (!privileged) {
        // Public catalogue: hide unlisted, discontinued and suspended-seller items.
        items = items.filter((p) => p.status === "ACTIVE" && p.sellerStatus === "ACTIVE");
    }
    if (q) {
        const terms = String(q).toLowerCase().split(/\s+/).filter(Boolean);
        items = items.filter((p) => {
            const haystack = `${p.name} ${p.description} ${p.sellerName}`.toLowerCase();
            return terms.every((t) => haystack.includes(t));
        });
    }
    if (category) items = items.filter((p) => p.category === category);
    if (sellerId) items = items.filter((p) => p.sellerId === sellerId);
    if (condition) {
        const set = String(condition).split(",");
        items = items.filter((p) => set.includes(p.condition));
    }
    if (minPrice) items = items.filter((p) => p.price >= Number(minPrice));
    if (maxPrice) items = items.filter((p) => p.price <= Number(maxPrice));
    if (inStock === "true") items = items.filter((p) => p.quantity > 0);

    const sorters = {
        newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
        price_asc: (a, b) => a.price - b.price,
        price_desc: (a, b) => b.price - a.price,
        name_asc: (a, b) => a.name.localeCompare(b.name),
    };
    items.sort(sorters[sort] ?? sorters.newest);
    return paginate(items, page, size);
});

route("get", "/products/:id", ({ id, user }) => {
    const product = productById(id);
    if (!product) throw notFound("Product", id);
    if (product.status === "INACTIVE" && !canManageProduct(user, product)) throw notFound("Product", id);
    return presentProduct(product);
});

route("post", "/products", ({ body, user }) => {
    requireRole(user, "SELLER");
    const seller = sellerById(user.sellerId);
    if (seller?.status !== "ACTIVE") throw forbidden("Only active sellers can create listings.");
    const product = { id: newId("p"), sellerId: user.sellerId, ...validateProduct(body), createdAt: now(), updatedAt: now() };
    db.products.push(product);
    save();
    return reply(201, presentProduct(product));
});

route("put", "/products/:id", ({ id, body, user }) => {
    requireUser(user);
    const product = productById(id);
    if (!product) throw notFound("Product", id);
    if (!canManageProduct(user, product)) throw forbidden("You can only edit your own listings.");
    Object.assign(product, validateProduct({ ...product, ...body }), { updatedAt: now() });
    save();
    return presentProduct(product);
});

route("patch", "/products/:id/status", ({ id, body, user }) => {
    requireUser(user);
    const product = productById(id);
    if (!product) throw notFound("Product", id);
    if (!canManageProduct(user, product)) throw forbidden("You can only edit your own listings.");
    check([!PRODUCT_STATUSES.includes(body.status) ? fe("status", "Choose a valid status") : null]);
    product.status = body.status;
    product.updatedAt = now();
    save();
    return presentProduct(product);
});

route("patch", "/products/:id/quantity", ({ id, body, user }) => {
    requireUser(user);
    const product = productById(id);
    if (!product) throw notFound("Product", id);
    if (!canManageProduct(user, product)) throw forbidden("You can only edit your own listings.");
    const quantity = Number(body.quantity);
    check([!Number.isInteger(quantity) || quantity < 0 ? fe("quantity", "Quantity must be a whole number of 0 or more") : null]);
    product.quantity = quantity;
    product.updatedAt = now();
    save();
    return presentProduct(product);
});

route("delete", "/products/:id", ({ id, user }) => {
    requireUser(user);
    const product = productById(id);
    if (!product) throw notFound("Product", id);
    if (!canManageProduct(user, product)) throw forbidden("You can only delete your own listings.");
    if (db.orders.some((o) => o.items.some((i) => i.productId === id))) {
        throw conflict("PRODUCT_HAS_ORDERS", "This listing appears in existing orders. Mark it as discontinued instead of deleting it.");
    }
    db.products = db.products.filter((p) => p.id !== id);
    save();
    return reply(204, null);
});

// --- sellers

route("get", "/sellers", ({ params, user }) => {
    const all = params.all === "true";
    if (all) requireRole(user, "ADMIN");
    return db.sellers
        .filter((s) => all || s.status === "ACTIVE")
        .map(presentSeller)
        .sort((a, b) => a.storeName.localeCompare(b.storeName));
});

route("get", "/sellers/:id", ({ id, user }) => {
    const seller = sellerById(id);
    const isOwner = user?.sellerId === id;
    if (!seller || (seller.status !== "ACTIVE" && user?.role !== "ADMIN" && !isOwner)) throw notFound("Seller", id);
    return presentSeller(seller);
});

route("post", "/sellers", ({ body, user }) => {
    requireUser(user);
    // Admins can create a store for any user; anyone else only for themselves.
    const userId = body.userId ?? user.id;
    if (user.role !== "ADMIN" && userId !== user.id) throw forbidden("You can only create a store for your own account.");
    validateSellerProfile(body, { creating: true });
    const owner = db.users.find((u) => u.id === userId);
    if (owner?.sellerId && sellerById(owner.sellerId)) {
        throw conflict("SELLER_EXISTS", "This user already has a seller profile.");
    }
    const seller = createSeller({ ...body, userId });
    if (owner) {
        owner.sellerId = seller.id;
        owner.role = owner.role === "ADMIN" ? "ADMIN" : "SELLER";
    }
    save();
    return reply(201, presentSeller(seller));
});

route("put", "/sellers/:id", ({ id, body, user }) => {
    requireUser(user);
    const seller = sellerById(id);
    if (!seller) throw notFound("Seller", id);
    if (user.role !== "ADMIN" && user.sellerId !== id) throw forbidden("You can only edit your own seller profile.");
    validateSellerProfile(body, { creating: false });
    // Any email in the body is ignored: it cannot be changed through this endpoint.
    Object.assign(seller, sellerProfileFields(body));
    save();
    return presentSeller(seller);
});

route("patch", "/sellers/:id/status", ({ id, body, user }) => {
    requireRole(user, "ADMIN");
    const seller = sellerById(id);
    if (!seller) throw notFound("Seller", id);
    check([!SELLER_STATUSES.includes(body.status) ? fe("status", "Choose a valid status") : null]);
    seller.status = body.status;
    save();
    return presentSeller(seller);
});

route("delete", "/sellers/:id", ({ id, user }) => {
    requireRole(user, "ADMIN");
    if (!sellerById(id)) throw notFound("Seller", id);
    // Past orders keep their line items; the seller's listings go with the store.
    db.sellers = db.sellers.filter((s) => s.id !== id);
    db.products = db.products.filter((p) => p.sellerId !== id);
    db.users.filter((u) => u.sellerId === id).forEach((u) => (u.sellerId = null));
    save();
    return reply(204, null);
});

// --- customers

route("get", "/customers", ({ user }) => {
    requireRole(user, "ADMIN");
    return db.customers.map((c) => ({
        ...c,
        orderCount: db.orders.filter((o) => o.customerId === c.id).length,
    }));
});

route("get", "/customers/:id", ({ id, user }) => {
    requireUser(user);
    const customer = db.customers.find((c) => c.id === id);
    if (!customer) throw notFound("Customer", id);
    if (user.role !== "ADMIN" && user.customerId !== id) throw forbidden("You can only view your own profile.");
    return customer;
});

route("put", "/customers/:id", ({ id, body, user }) => {
    requireUser(user);
    const customer = db.customers.find((c) => c.id === id);
    if (!customer) throw notFound("Customer", id);
    if (user.role !== "ADMIN" && user.customerId !== id) throw forbidden("You can only edit your own profile.");
    const email = String(body.email ?? "").trim().toLowerCase();
    check([
        isBlank(body.name) ? fe("name", "Name is required") : null,
        !EMAIL_RE.test(email) ? fe("email", "Enter a valid email address") : null,
        body.phone && !/^[\d\s()+-]{7,20}$/.test(body.phone) ? fe("phone", "Enter a valid phone number") : null,
    ]);
    if (db.users.some((u) => u.email.toLowerCase() === email && u.id !== customer.userId)) {
        throw new ApiError(409, "DUPLICATE_EMAIL", "Another account already uses this email.", [
            fe("email", "This email is already registered"),
        ]);
    }
    Object.assign(customer, {
        name: String(body.name).trim(),
        email,
        phone: String(body.phone ?? "").trim(),
        address: { ...customer.address, ...(body.address ?? {}) },
    });
    const account = db.users.find((u) => u.id === customer.userId);
    if (account) Object.assign(account, { name: customer.name, email });
    save();
    return customer;
});

// --- orders

route("post", "/orders", ({ body, user }) => {
    requireRole(user, "CUSTOMER");
    const customer = db.customers.find((c) => c.id === user.customerId);
    if (!customer) throw notFound("Customer", user.customerId);

    const requested = Array.isArray(body.items) ? body.items : [];
    check([
        requested.length === 0 ? fe("items", "Your order must contain at least one item") : null,
        ...requested.map((i, n) =>
            !Number.isInteger(Number(i.quantity)) || Number(i.quantity) < 1
                ? fe(`items[${n}].quantity`, "Quantity must be at least 1")
                : null,
        ),
        isBlank(body.shippingAddress?.name) ? fe("shippingAddress.name", "Recipient name is required") : null,
        ...validateAddress(body.shippingAddress, "shippingAddress"),
    ]);

    // Merge duplicate lines, then validate everything before touching stock.
    const merged = new Map();
    for (const i of requested) merged.set(i.productId, (merged.get(i.productId) ?? 0) + Number(i.quantity));

    const lines = [...merged].map(([productId, quantity]) => {
        const product = productById(productId);
        if (!product) throw notFound("Product", productId);
        const view = presentProduct(product);
        if (!view.available && product.quantity > 0) {
            throw conflict("PRODUCT_UNAVAILABLE", `"${product.name}" is no longer available.`);
        }
        if (product.quantity < quantity) {
            throw conflict(
                "INSUFFICIENT_STOCK",
                product.quantity === 0
                    ? `"${product.name}" is out of stock.`
                    : `Only ${product.quantity} of "${product.name}" left in stock.`,
            );
        }
        return { product, quantity };
    });

    const items = lines.map(({ product, quantity }) => {
        product.quantity -= quantity;
        product.updatedAt = now();
        return {
            productId: product.id,
            productName: product.name,
            sellerId: product.sellerId,
            unitPrice: product.price,
            quantity,
            lineTotal: round2(product.price * quantity),
        };
    });

    const subtotal = round2(items.reduce((s, i) => s + i.lineTotal, 0));
    const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const tax = round2(subtotal * TAX_RATE);
    const created = now();
    const order = {
        id: newId("o"),
        customerId: customer.id,
        customerName: customer.name,
        items,
        status: "PENDING",
        subtotal,
        shipping,
        tax,
        total: round2(subtotal + shipping + tax),
        shippingAddress: { ...body.shippingAddress },
        createdAt: created,
        updatedAt: created,
        statusHistory: [{ status: "PENDING", at: created }],
    };
    db.orders.push(order);
    save();
    return reply(201, order);
});

route("get", "/orders", ({ params, user }) => {
    requireUser(user);
    let orders = db.orders.filter((o) => orderVisibleTo(user, o));
    if (params.status) orders = orders.filter((o) => o.status === params.status);
    if (params.customerId && user.role === "ADMIN") orders = orders.filter((o) => o.customerId === params.customerId);
    return orders
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((o) => presentOrderFor(user, o));
});

route("get", "/orders/:id", ({ id, user }) => {
    requireUser(user);
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw notFound("Order", id);
    if (!orderVisibleTo(user, order)) throw forbidden("You can only view your own orders.");
    return presentOrderFor(user, order);
});

route("post", "/orders/:id/cancel", ({ id, user }) => {
    requireRole(user, "CUSTOMER", "ADMIN");
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw notFound("Order", id);
    if (user.role === "CUSTOMER" && order.customerId !== user.customerId) {
        throw forbidden("You can only cancel your own orders.");
    }
    if (!CUSTOMER_CANCELLABLE.includes(order.status)) {
        throw conflict("ORDER_NOT_CANCELLABLE", `Orders that are ${order.status.toLowerCase()} can no longer be cancelled.`);
    }
    restoreStock(order);
    setOrderStatus(order, "CANCELLED");
    save();
    return order;
});

route("patch", "/orders/:id/status", ({ id, body, user }) => {
    requireRole(user, "ADMIN");
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw notFound("Order", id);
    const allowed = TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(body.status)) {
        throw conflict(
            "INVALID_STATUS_TRANSITION",
            `Cannot change an order from ${order.status} to ${body.status}.`,
        );
    }
    if (body.status === "CANCELLED") restoreStock(order);
    setOrderStatus(order, body.status);
    save();
    return order;
});

// --- admin

route("get", "/admin/summary", ({ user }) => {
    requireRole(user, "ADMIN");
    const live = db.orders.filter((o) => o.status !== "CANCELLED");
    const ordersByStatus = Object.fromEntries(Object.keys(TRANSITIONS).map((s) => [s, 0]));
    db.orders.forEach((o) => (ordersByStatus[o.status] += 1));
    return {
        customers: db.customers.length,
        sellers: db.sellers.length,
        suspendedSellers: db.sellers.filter((s) => s.status === "SUSPENDED").length,
        inactiveSellers: db.sellers.filter((s) => s.status === "INACTIVE").length,
        products: db.products.length,
        activeProducts: db.products.filter((p) => p.status === "ACTIVE").length,
        orders: db.orders.length,
        revenue: round2(live.reduce((s, o) => s + o.total, 0)),
        ordersByStatus,
        lowStock: db.products
            .filter((p) => p.status === "ACTIVE" && p.quantity <= 2)
            .map(presentProduct)
            .sort((a, b) => a.quantity - b.quantity),
    };
});

// ---------------------------------------------------------------- adapter

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export async function mockAdapter(config) {
    await delay(LATENCY_MS);

    const method = (config.method ?? "get").toLowerCase();
    const url = new URL(config.url, "http://mock.local");
    const path = url.pathname.replace(/^\/api/, "");
    // Query values arrive as strings over HTTP; mirror that so the mock behaves the same.
    const params = {
        ...Object.fromEntries(url.searchParams),
        ...Object.fromEntries(Object.entries(config.params ?? {}).map(([k, v]) => [k, String(v)])),
    };
    let body;
    try {
        body = typeof config.data === "string" ? JSON.parse(config.data) : (config.data ?? {});
    } catch {
        body = {};
    }

    const respond = (status, data) => {
        const response = { data, status, statusText: REASONS[status] ?? "OK", headers: {}, config, request: {} };
        if (status >= 400) {
            throw new AxiosError(`Request failed with status code ${status}`, AxiosError.ERR_BAD_REQUEST, config, {}, response);
        }
        return response;
    };

    try {
        for (const r of routes) {
            if (r.method !== method) continue;
            const match = path.match(r.regex);
            if (!match) continue;
            const pathParams = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(match[i + 1])]));
            const result = r.handler({ ...pathParams, params, body, user: currentUser(config) });
            if (result?.[REPLY]) {
                return respond(result.status, structuredClone(result.data));
            }
            return respond(200, structuredClone(result));
        }
        throw new ApiError(404, "RESOURCE_NOT_FOUND", `No route for ${method.toUpperCase()} ${path}`);
    } catch (err) {
        if (err instanceof AxiosError) throw err;
        const status = err instanceof ApiError ? err.status : 500;
        return respond(status, {
            timestamp: now(),
            status,
            error: REASONS[status] ?? "Error",
            code: err instanceof ApiError ? err.code : "INTERNAL_SERVER_ERROR",
            message: err instanceof ApiError ? err.message : "An unexpected error occurred",
            path: `/api${path}`,
            fieldErrors: err.fieldErrors ?? [],
            traceId: Math.random().toString(16).slice(2, 10),
        });
    }
}
