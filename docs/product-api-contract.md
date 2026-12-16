# US02 / US03 product contract
Gateway base: /api/products. GET list/detail public; POST, PUT, PATCH and DELETE seller owner or admin. Seller must exist and be active for creation. Public results hide inactive/discontinued products and inactive sellers. Zero quantity remains visible but unavailable.
Fields: id, sellerId, name, category, condition, price, quantity, description, status, imageUrl, createdAt, updatedAt.
POST/PUT: sellerId, name, category, condition, price, quantity, description, imageUrl; POST optionally status. PUT preserves seller and status. PATCH /{id}/quantity {"quantity":3}; PATCH /{id}/status {"status":"DISCONTINUED"}. DELETE /{id} returns 204.
GET filters: q/search/name, category, sellerId, condition, status, minPrice, maxPrice, inStock, sort (price_asc, price_desc, name). Empty results [].
Thymeleaf: /products public catalogue, /admin/products admin management.
Evidence pending: run build and live tests; capture screenshots. Inventory concurrency and order reservation are addressed in US05, not this batch.