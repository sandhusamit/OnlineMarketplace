# marketplace-client

React + Vite storefront for the Online Marketplace: browse and search listings, buy items, track and cancel orders, run a store (Seller Hub), and administer the marketplace.

## Running

```bash
npm install
npm run dev        # http://localhost:5173
npm run lint
npm run build
```

Or start the whole stack from the repository root with `docker compose up -d --build --wait`.

## Data source: mock API vs. gateway

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Gateway base URL |
| `VITE_AUTH_BASE_URL` | `http://localhost:8081` | marketplace-service, which serves the sign-in and registration pages |
| `VITE_USE_MOCK_API` | `false` | `false` = real gateway; `true` = in-browser mock API with demo data |

By default the client calls the real gateway. Set `VITE_USE_MOCK_API=true` to use the in-browser mock instead ([src/api/mock/mockAdapter.js](src/api/mock/mockAdapter.js)), e.g. when no backend is running. It's plugged into axios as an adapter, so page code makes exactly the same HTTP calls either way. Mock data persists in `localStorage`. **Reset demo data** in the footer restores the seed.

Sign-in and registration are server-rendered by marketplace-service (`/login`, `/register`). The client's `/login` and `/register` routes redirect there with `?client=react`, and the service sends the user back to `/auth/callback#token=…`. The mock API has no sign-in pages, so in mock mode you can browse but not sign in.

The footer's **Backend status** always checks the real gateway (`GET /api/health`), even in mock mode.

### Demo accounts (mock mode only)

All use the password `password123`. The login page also has one-click buttons.

| Role | Email |
|---|---|
| Customer | `alice@example.com`, `bob@example.com` |
| Seller | `techhub@example.com`, `vintage@example.com`, `peak@example.com`, `maple@example.com` |
| Seller (suspended) | `bargain@example.com` |
| Admin | `admin@marketplace.test` |

## Features by role

- **Everyone:** home page, keyword search, category/condition/price/stock filters, sorting, grid/list view, pagination, product detail, store pages, watchlist, cart.
- **Customer:** checkout with shipping address, order confirmation, purchase history, order detail with status timeline, cancel while `PENDING`/`CONFIRMED`, profile and default address.
- **Seller:** Seller Hub with listings (inline stock and status edits, edit, delete), sales (only the seller's own lines), store profile, create/edit listing form with server validation messages.
- **Admin:** overview (sales, counts, orders by status, low stock), order status transitions, seller suspend/reinstate, customer list, all listings with status control.

Role checks in the UI only hide things. The API must enforce every rule.

## REST contract

All paths are relative to `VITE_API_BASE_URL`. Errors follow [docs/api-error-contract.md](../docs/api-error-contract.md), and the client shows `message` and `fieldErrors[].message`. Authenticated requests send `Authorization: Bearer <token>`.

| Method & path | Who | Notes |
|---|---|---|
| `POST /auth/login` | anyone | `{email, password}` → `{token, user:{id,name,email,role,customerId,sellerId}}`; 401 `INVALID_CREDENTIALS` |
| `POST /auth/register` | anyone | `{name,email,password,role: CUSTOMER\|SELLER, storeName?, phone?}` → 201 session; 409 `DUPLICATE_EMAIL` |
| `GET /auth/me` | signed in | current user |
| `GET /products` | anyone | `q, category, sellerId, condition (comma list), minPrice, maxPrice, inStock, sort (newest\|price_asc\|price_desc\|name_asc), page (0-based), size` → `{content,page,size,totalElements,totalPages}`. Public results show only `ACTIVE` listings from `ACTIVE` sellers. `includeInactive=true` is allowed for admins and for the seller whose `sellerId` is given. |
| `GET /products/{id}` | anyone | includes `sellerName`, `sellerStatus`, `available`. `DISCONTINUED` stays viewable; `INACTIVE` returns 404 to anyone except the owner or an admin. |
| `POST /products` | seller | 201; validation: name 3–120, category, condition, price > 0, quantity integer ≥ 0 |
| `PUT /products/{id}` | owner, admin | full update |
| `PATCH /products/{id}/status` | owner, admin | `{status: ACTIVE\|INACTIVE\|DISCONTINUED}` |
| `PATCH /products/{id}/quantity` | owner, admin | `{quantity}` |
| `DELETE /products/{id}` | owner, admin | 204; 409 `PRODUCT_HAS_ORDERS` if the listing is in any order |
| `GET /sellers` | anyone | active sellers with `activeListings`, `itemsSold`; `all=true` is admin-only |
| `GET /sellers/{id}` · `PUT /sellers/{id}` | anyone · owner, admin | |
| `PATCH /sellers/{id}/status` | admin | `{status: ACTIVE\|SUSPENDED}`. A suspended seller can't sign in and their listings are hidden. |
| `GET /customers` | admin | includes `orderCount` |
| `GET /customers/{id}` · `PUT /customers/{id}` | owner, admin | `{name,email,phone,address:{street,city,province,postalCode,country}}`; 409 `DUPLICATE_EMAIL` |
| `POST /orders` | customer | `{items:[{productId,quantity}], shippingAddress:{name,street,city,province,postalCode,country}}`. The server prices the order and ignores any client-supplied prices or totals. Returns 201 with `{subtotal, shipping, tax, total, items[].unitPrice/lineTotal, status: PENDING, statusHistory}`. Errors: 409 `INSUFFICIENT_STOCK` or `PRODUCT_UNAVAILABLE`; 400 for quantity < 1. Stock is decremented. |
| `GET /orders` | signed in | customer gets own orders; seller gets orders with their items (only their lines, plus `sellerSubtotal`); admin gets all. Filters: `status`, `customerId` (admin). |
| `GET /orders/{id}` | owner, seller of a line, admin | 403 / 404 otherwise |
| `POST /orders/{id}/cancel` | owner, admin | only `PENDING`/`CONFIRMED`, else 409 `ORDER_NOT_CANCELLABLE`; restores stock |
| `PATCH /orders/{id}/status` | admin | `{status}`, following the transition table below, else 409 `INVALID_STATUS_TRANSITION`; cancelling restores stock |
| `GET /admin/summary` | admin | counts, `revenue`, `ordersByStatus`, `lowStock` |

Pricing used by the mock: shipping is $9.99, free when the subtotal is $100 or more. Tax is 13%.

**Order status transitions**

| From | Allowed next |
|---|---|
| `PENDING` | `CONFIRMED`, `CANCELLED` |
| `CONFIRMED` | `SHIPPED`, `CANCELLED` |
| `SHIPPED` | `DELIVERED` |
| `DELIVERED`, `CANCELLED` | final |

## Project layout

```
src/
  api/          apiClient (axios, auth header, error normalisation), services, mock/
  context/      auth, cart & watchlist, toasts
  hooks/        useAsync (loading/error state), useLiveCart (re-checks prices and stock)
  components/   header, footer, product card, form field, badges, guards…
  pages/        storefront, cart/checkout, orders, account, seller/, admin/
  utils/        enums and transition table, formatting
```
