import axios from "axios";
import { mockAdapter } from "./mock/mockAdapter.js";

export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

// Requests go to the real gateway by default. Set VITE_USE_MOCK_API=true to use
// the in-browser mock (same REST contract, demo data) when no backend is running.
export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API === "true";

export const TOKEN_STORAGE_KEY = "marketplace.token";

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: { "Content-Type": "application/json" },
    timeout: 10000,
    ...(USE_MOCK_API ? { adapter: mockAdapter } : {}),
});

apiClient.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Normalise every failure into the shape defined in docs/api-error-contract.md
// so pages can render `error.message` and `error.fieldErrors` uniformly.
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const body = error.response?.data;
        const normalized = {
            status: error.response?.status ?? 0,
            code: body?.code ?? (error.response ? "HTTP_ERROR" : "NETWORK_ERROR"),
            message:
                body?.message ??
                (error.response
                    ? `Request failed with status ${error.response.status}`
                    : "Cannot reach the marketplace. Check that the gateway is running."),
            fieldErrors: body?.fieldErrors ?? [],
            traceId: body?.traceId,
        };
        if (normalized.status === 401) {
            window.dispatchEvent(new CustomEvent("marketplace:unauthorized"));
        }
        return Promise.reject(normalized);
    },
);

// The health check always targets the real gateway, even in mock mode, so the
// UI can report whether the backend stack is up (US00-WP04 acceptance check).
export const healthClient = axios.create({ baseURL: API_BASE_URL, timeout: 5000 });

export default apiClient;
