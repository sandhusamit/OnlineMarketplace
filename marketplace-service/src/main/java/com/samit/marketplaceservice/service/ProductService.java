package com.samit.marketplaceservice.service;

import com.samit.marketplaceservice.model.*;
import com.samit.marketplaceservice.dto.ProductRequest;
import com.samit.marketplaceservice.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.*;
import java.time.Instant;
import java.util.*;
import java.math.BigDecimal;

@Service
public class ProductService {
    private final ProductRepository products;
    private final SellerRepository sellers;

    public ProductService(ProductRepository products, SellerRepository sellers) {
        this.products = products;
        this.sellers = sellers;
    }

    private ResponseStatusException err(HttpStatus s, String m) {
        return new ResponseStatusException(s, m);
    }

    private Mono<Seller> seller(String id) {
        return id == null || id.isBlank() ? Mono.error(err(HttpStatus.BAD_REQUEST, "Seller required"))
                : sellers.findById(id).switchIfEmpty(Mono.error(err(HttpStatus.BAD_REQUEST, "Unknown seller")));
    }

    private Mono<Product> raw(String id) {
        return products.findById(id).switchIfEmpty(Mono.error(err(HttpStatus.NOT_FOUND, "Product not found")));
    }

    private boolean owns(Seller s, String user, boolean admin) {
        return admin || (user != null && Objects.equals(s.userId(), user));
    }

    private Mono<Product> owned(String id, String user, boolean admin) {
        return raw(id).flatMap(p -> seller(p.sellerId()).flatMap(
                s -> owns(s, user, admin) ? Mono.just(p) : Mono.error(err(HttpStatus.FORBIDDEN, "Access denied"))));
    }

    private Mono<Boolean> visible(Product p, String user, boolean admin) {
        return sellers.findById(p.sellerId())
                .map(s -> owns(s, user, admin) || ("ACTIVE".equals(p.status()) && s.status() == SellerStatus.ACTIVE))
                .defaultIfEmpty(false);
    }

    public Mono<Product> get(String id, String user, boolean admin) {
        return raw(id).filterWhen(p -> visible(p, user, admin))
                .switchIfEmpty(Mono.error(err(HttpStatus.NOT_FOUND, "Product not found")));
    }

    public Flux<Product> search(Map<String, String> q, String user, boolean admin) {
        String sid = q.getOrDefault("sellerId", "");
        String cat = q.getOrDefault("category", "");
        String name = q.getOrDefault("q", q.getOrDefault("search", q.getOrDefault("name", "")));
        Flux<Product> source = !sid.isBlank() ? products.findBySellerId(sid)
                : !cat.isBlank() ? products.findByCategory(cat)
                        : !name.isBlank() ? products.findByNameContainingIgnoreCase(name) : products.findAll();
        return source
                .filter(p -> (cat.isBlank() || cat.equalsIgnoreCase(p.category()))
                        && (name.isBlank() || p.name().toLowerCase(Locale.ROOT).contains(name.toLowerCase(Locale.ROOT)))
                        && (q.getOrDefault("condition", "").isBlank() || q.get("condition").equals(p.condition()))
                        && (!"true".equalsIgnoreCase(q.get("inStock")) || p.available())
                        && (q.getOrDefault("status", "").isBlank() || q.get("status").equals(p.status())))
                .filter(p -> (q.getOrDefault("minPrice", "").isBlank()
                        || p.price().compareTo(new BigDecimal(q.get("minPrice"))) >= 0)
                        && (q.getOrDefault("maxPrice", "").isBlank()
                                || p.price().compareTo(new BigDecimal(q.get("maxPrice"))) <= 0))
                .filterWhen(p -> visible(p, user, admin)).sort(switch (q.getOrDefault("sort", "")) {
                    case "price_asc", "priceAsc" -> Comparator.comparing(Product::price);
                    case "price_desc", "priceDesc" -> Comparator.comparing(Product::price).reversed();
                    case "name" -> Comparator.comparing(Product::name);
                    default -> Comparator.comparing(Product::createdAt).reversed();
                });
    }

    private void validate(ProductRequest r) {
        if (r.name() == null || r.name().isBlank() || r.price() == null || r.price().signum() <= 0
                || r.price().scale() > 2 || r.quantity() == null || r.quantity() < 0
                || !Set.of("ELECTRONICS", "COLLECTIBLES", "BOOKS", "HOME_GARDEN", "FASHION", "SPORTS", "TOYS",
                        "AUTOMOTIVE", "OTHER").contains(Objects.toString(r.category(), ""))
                || !Set.of("NEW", "USED", "REFURBISHED", "OPEN_BOX").contains(Objects.toString(r.condition(), "")))
            throw err(HttpStatus.BAD_REQUEST, "Invalid product fields");
    }

    private String status(String s) {
        if (!Set.of("ACTIVE", "INACTIVE", "DISCONTINUED").contains(Objects.toString(s, "")))
            throw err(HttpStatus.BAD_REQUEST, "Invalid status");
        return s;
    }

    public Mono<Product> create(ProductRequest r, String user, boolean admin) {
        return Mono.defer(() -> {
            validate(r);
            return seller(r.sellerId()).flatMap(s -> {
                if (!owns(s, user, admin))
                    return Mono.error(err(HttpStatus.FORBIDDEN, "Access denied"));
                if (s.status() != SellerStatus.ACTIVE)
                    return Mono.error(err(HttpStatus.CONFLICT, "Seller inactive"));
                Instant now = Instant.now();
                return products.save(new Product(null, s.id(), r.name(), r.category(), r.condition(), r.price(),
                        r.quantity(), r.description(), status(r.status() == null ? "ACTIVE" : r.status()), r.imageUrl(),
                        now, now));
            });
        });
    }

    public Mono<Product> update(String id, ProductRequest r, String user, boolean admin) {
        return Mono.defer(() -> {
            validate(r);
            return owned(id, user, admin).flatMap(
                    p -> products.save(new Product(id, p.sellerId(), r.name(), r.category(), r.condition(), r.price(),
                            r.quantity(), r.description(), p.status(), r.imageUrl(), p.createdAt(), Instant.now())));
        });
    }

    public Mono<Product> change(String id, Integer qty, String st, String user, boolean admin) {
        return owned(id, user, admin).flatMap(p -> {
            if (qty != null && qty < 0)
                return Mono.error(err(HttpStatus.BAD_REQUEST, "Invalid quantity"));
            return products.save(new Product(id, p.sellerId(), p.name(), p.category(), p.condition(), p.price(),
                    qty == null ? p.quantity() : qty, p.description(), st == null ? p.status() : status(st),
                    p.imageUrl(), p.createdAt(), Instant.now()));
        });
    }

    public Mono<Void> delete(String id, String user, boolean admin) {
        return owned(id, user, admin).flatMap(products::delete);
    }
}