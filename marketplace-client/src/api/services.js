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
    login: (credentials) => data(apiClient.post("/auth/login", credentials)),
    register: (payload) => data(apiClient.post("/auth/register", payload)),
    me: () => data(apiClient.get("/auth/me")),
};

export const productsApi = {
    search: (params) => data(apiClient.get("/products", { params: clean(params) })),
    get: (id) => data(apiClient.get(`/products/${id}`)),
    create: (product) => data(apiClient.post("/products", product)),
    update: (id, product) => data(apiClient.put(`/products/${id}`, product)),
    updateStatus: (id, status) =>
        data(apiClient.patch(`/products/${id}/status`, { status })),
    updateQuantity: (id, quantity) =>
        data(apiClient.patch(`/products/${id}/quantity`, { quantity })),
    remove: (id) => data(apiClient.delete(`/products/${id}`)),
};

export const sellersApi = {
    list: (params) => data(apiClient.get("/sellers", { params: clean(params) })),
    get: (id) => data(apiClient.get(`/sellers/${id}`)),
    update: (id, seller) => data(apiClient.put(`/sellers/${id}`, seller)),
    updateStatus: (id, status) =>
        data(apiClient.patch(`/sellers/${id}/status`, { status })),
};

export const customersApi = {
    list: () => data(apiClient.get("/customers")),
    get: (id) => data(apiClient.get(`/customers/${id}`)),
    update: (id, customer) => data(apiClient.put(`/customers/${id}`, customer)),
};

export const ordersApi = {
    // Only product ids and quantities are sent; prices and totals are always
    // calculated by the server (US05: clients cannot submit a trusted total).
    place: (order) => data(apiClient.post("/orders", order)),
    list: (params) => data(apiClient.get("/orders", { params: clean(params) })),
    get: (id) => data(apiClient.get(`/orders/${id}`)),
    cancel: (id) => data(apiClient.post(`/orders/${id}/cancel`)),
    updateStatus: (id, status) =>
        data(apiClient.patch(`/orders/${id}/status`, { status })),
};

export const adminApi = {
    summary: () => data(apiClient.get("/admin/summary")),
};
