# Online Marketplace — Startup and Service Reference

## Service Registry

| Application | Service name | Port | Purpose |
|---|---|---:|---|
| Discovery Server | `discovery-server` | `8761` | Registers and discovers backend services |
| Marketplace Service | `marketplace-service` | `8081` | Reactive API, MongoDB persistence, security and Thymeleaf functionality |
| Marketplace Gateway | `marketplace-gateway` | `8082` | Communicates with Marketplace Service through WebClient |
| Marketplace Client | `marketplace-client` | `5173` | React user interface |

## Startup Order

Start the applications in this order:

1. MongoDB
2. Discovery Server
3. Marketplace Service
4. Marketplace Gateway
5. Marketplace Client

The discovery server starts before the microservices so that they can register when they start.

MongoDB starts before Marketplace Service because the service requires a database connection.

The React client starts last because it depends on the backend API being available.

## Development URLs

| Resource | URL |
|---|---|
| Eureka dashboard | `http://localhost:8761` |
| Marketplace Service | `http://localhost:8081` |
| Marketplace Gateway | `http://localhost:8082` |
| React Client | `http://localhost:5173` |

## Request Flow

```mermaid
flowchart LR
    React["React Client :5173"]
    Gateway["Marketplace Gateway :8082"]
    Service["Marketplace Service :8081"]
    MongoDB[("MongoDB")]
    Eureka["Eureka :8761"]

    React --> Gateway
    Gateway --> Service
    Service --> MongoDB
    Gateway -. discovery .-> Eureka
    Service -. registration .-> Eureka