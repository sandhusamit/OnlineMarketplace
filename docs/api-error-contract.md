# API Error Contract

All Marketplace REST endpoints should return errors using a consistent JSON structure.

## Standard error response

```json
{
  "timestamp": "2026-12-04T02:30:00Z",
  "status": 404,
  "error": "Not Found",
  "code": "RESOURCE_NOT_FOUND",
  "message": "Product 25 was not found.",
  "path": "/api/products/25",
  "fieldErrors": [],
  "traceId": "7bc93f1a"
}