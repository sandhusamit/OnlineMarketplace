package com.samit.marketplaceservice.service;

import com.samit.marketplaceservice.model.*;
import com.samit.marketplaceservice.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.data.mongodb.core.ReactiveMongoTemplate;
import org.springframework.data.mongodb.core.query.*;
import reactor.core.publisher.*;
import java.util.*;
import java.time.Instant;
import java.math.BigDecimal;

@Service
public class OrderService {
    public record Line(String productId, int quantity) {
    }

    public record Request(String customerId, List<Line> items, String shippingAddress) {
    }

    private final OrderRepository orders;
    private final ProductRepository products;
    private final SellerRepository sellers;
    private final CustomerService customers;
    private final ReactiveMongoTemplate mongo;

    public OrderService(OrderRepository orders, ProductRepository products, SellerRepository sellers,
            CustomerService customers, ReactiveMongoTemplate mongo) {
        this.orders = orders;
        this.products = products;
        this.sellers = sellers;
        this.customers = customers;
        this.mongo = mongo;
    }

    private ResponseStatusException error(HttpStatus s, String m) {
        return new ResponseStatusException(s, m);
    }

    public Flux<MarketplaceOrder> list(String id, boolean admin) {
        return (admin && id == null ? orders.findAll() : orders.findByCustomerId(id))
                .sort(Comparator.comparing(MarketplaceOrder::createdAt).reversed());
    }

    public Mono<MarketplaceOrder> get(String id, String user, boolean admin) {
        return orders.findById(id).switchIfEmpty(Mono.error(error(HttpStatus.NOT_FOUND, "Order not found")))
                .flatMap(o -> admin || o.customerId().equals(user) ? Mono.just(o)
                        : Mono.error(error(HttpStatus.FORBIDDEN, "Access denied")));
    }

    private Mono<MarketplaceOrder.Item> quote(Line l) {
        return products.findById(l.productId())
                .switchIfEmpty(Mono.error(error(HttpStatus.NOT_FOUND, "Product not found")))
                .flatMap(p -> sellers.findById(p.sellerId()).filter(s -> s.status() == SellerStatus.ACTIVE)
                        .switchIfEmpty(Mono.error(error(HttpStatus.CONFLICT, "Seller unavailable"))).thenReturn(p))
                .flatMap(p -> p.available() && p.quantity() >= l.quantity()
                        ? Mono.just(new MarketplaceOrder.Item(p.id(), p.name(), p.sellerId(), l.quantity(), p.price(),
                                p.price().multiply(BigDecimal.valueOf(l.quantity()))))
                        : Mono.error(error(HttpStatus.CONFLICT, "Insufficient stock")));
    }

    private Mono<Void> stock(MarketplaceOrder.Item i, int delta) {
        Criteria c = Criteria.where("_id").is(i.productId());
        if (delta < 0)
            c.and("quantity").gte(-delta).and("status").is("ACTIVE").and("price").is(i.unitPrice());
        return mongo
                .updateFirst(Query.query(c), new Update().inc("quantity", delta).set("updatedAt", Instant.now()),
                        Product.class)
                .flatMap(r -> r.getMatchedCount() == 1 ? Mono.empty()
                        : Mono.error(error(HttpStatus.CONFLICT, "Inventory changed")));
    }

    public Mono<MarketplaceOrder> place(String user, Request r) {
        return Mono.defer(() -> {
            if (r.customerId() != null && !r.customerId().equals(user))
                return Mono.error(error(HttpStatus.FORBIDDEN, "Access denied"));
            if (r.items() == null || r.items().isEmpty())
                return Mono.error(error(HttpStatus.BAD_REQUEST, "Items required"));
            Map<String, Integer> qty = new LinkedHashMap<>();
            for (Line l : r.items()) {
                if (l == null || l.productId() == null || l.quantity() <= 0 || qty.containsKey(l.productId()))
                    return Mono
                            .error(error(HttpStatus.BAD_REQUEST, "Positive quantities and unique products required"));
                qty.put(l.productId(), l.quantity());
            }
            return customers.get(user).flatMap(c -> {
                String address = r.shippingAddress() == null || r.shippingAddress().isBlank() ? c.shippingAddress()
                        : r.shippingAddress();
                if (address == null || address.isBlank())
                    return Mono.error(error(HttpStatus.BAD_REQUEST, "Shipping address required"));
                return Flux.fromIterable(r.items()).concatMap(this::quote).collectList().flatMap(items -> {
                    List<MarketplaceOrder.Item> reserved = new ArrayList<>();
                    return Flux.fromIterable(items)
                            .concatMap(i -> stock(i, -i.quantity()).then(Mono.fromRunnable(() -> reserved.add(i))))
                            .then(Mono.defer(() -> orders.save(new MarketplaceOrder(null, user, items,
                                    items.stream().map(MarketplaceOrder.Item::lineTotal).reduce(BigDecimal.ZERO,
                                            BigDecimal::add),
                                    address, "PLACED", Instant.now()))))
                            .onErrorResume(e -> Flux.fromIterable(reserved).concatMap(i -> stock(i, i.quantity()))
                                    .then(Mono.error(e)));
                });
            });
        });
    }

    private Mono<MarketplaceOrder> transition(MarketplaceOrder o, String next) {
        return mongo.findAndModify(Query.query(Criteria.where("_id").is(o.id()).and("status").is(o.status())),
                new Update().set("status", next),
                org.springframework.data.mongodb.core.FindAndModifyOptions.options().returnNew(true),
                MarketplaceOrder.class).switchIfEmpty(Mono.error(error(HttpStatus.CONFLICT, "Order changed")));
    }

    public Mono<MarketplaceOrder> cancel(String id, String user, boolean admin) {
        return get(id, user, admin).flatMap(o -> {
            if (!"PLACED".equals(o.status()))
                return Mono.error(error(HttpStatus.CONFLICT, "Only placed orders can be cancelled"));
            return transition(o, "CANCELLED").flatMap(saved -> Flux.fromIterable(o.items())
                    .concatMap(i -> stock(i, i.quantity())).then(Mono.just(saved)));
        });
    }

    public Mono<MarketplaceOrder> advance(String id, String next) {
        return get(id, null, true).flatMap(o -> {
            String allowed = switch (o.status()) {
                case "PLACED" -> "PROCESSING";
                case "PROCESSING" -> "SHIPPED";
                case "SHIPPED" -> "DELIVERED";
                default -> "";
            };
            if (next == null || allowed.isEmpty() || !allowed.equals(next))
                return Mono.error(error(HttpStatus.CONFLICT, "Invalid transition"));
            return transition(o, next);
        });
    }
}