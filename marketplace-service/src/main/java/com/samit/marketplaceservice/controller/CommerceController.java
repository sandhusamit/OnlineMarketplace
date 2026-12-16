package com.samit.marketplaceservice.controller;

import com.samit.marketplaceservice.service.*;
import com.samit.marketplaceservice.repository.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.*;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CommerceController {
    private final CustomerService customers;
    private final OrderService orders;
    private final SellerRepository sellers;
    private final ProductRepository products;
    private final OrderRepository records;

    public CommerceController(CustomerService customers, OrderService orders, SellerRepository sellers,
            ProductRepository products, OrderRepository records) {
        this.customers = customers;
        this.orders = orders;
        this.sellers = sellers;
        this.products = products;
        this.records = records;
    }

    private boolean admin(Jwt j) {
        return "ADMIN".equals(j.getClaimAsString("role"));
    }

    private void require(boolean b) {
        if (!b)
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    private boolean customer(Jwt j) {
        return "CUSTOMER".equals(j.getClaimAsString("role"));
    }

    @GetMapping("/customers")
    public Flux<CustomerService.Profile> customers(@AuthenticationPrincipal Jwt j) {
        require(admin(j));
        return customers.list();
    }

    @GetMapping("/customers/{id}")
    public Mono<CustomerService.Profile> customer(@PathVariable String id, @AuthenticationPrincipal Jwt j) {
        require(admin(j) || customer(j) && id.equals(j.getSubject()));
        return customers.get(id);
    }

    @PutMapping("/customers/{id}")
    public Mono<CustomerService.Profile> edit(@PathVariable String id, @RequestBody CustomerService.Edit e,
            @AuthenticationPrincipal Jwt j) {
        require(admin(j) || customer(j) && id.equals(j.getSubject()));
        return customers.update(id, e);
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<?> place(@RequestBody OrderService.Request r, @AuthenticationPrincipal Jwt j) {
        require(customer(j));
        return orders.place(j.getSubject(), r);
    }

    @GetMapping("/orders")
    public Flux<?> list(@RequestParam(required = false) String customerId, @AuthenticationPrincipal Jwt j) {
        require(admin(j) || customer(j));
        return orders.list(admin(j) ? customerId : j.getSubject(), admin(j));
    }

    @GetMapping("/orders/{id}")
    public Mono<?> get(@PathVariable String id, @AuthenticationPrincipal Jwt j) {
        require(admin(j) || customer(j));
        return orders.get(id, j.getSubject(), admin(j));
    }

    @PostMapping("/orders/{id}/cancel")
    public Mono<?> cancel(@PathVariable String id, @AuthenticationPrincipal Jwt j) {
        require(admin(j) || customer(j));
        return orders.cancel(id, j.getSubject(), admin(j));
    }

    @PatchMapping("/orders/{id}/status")
    public Mono<?> status(@PathVariable String id, @RequestBody Map<String, String> body,
            @AuthenticationPrincipal Jwt j) {
        require(admin(j));
        return orders.advance(id, body.get("status"));
    }

    @GetMapping("/admin/summary")
    public Mono<?> summary(@AuthenticationPrincipal Jwt j) {
        require(admin(j));
        return Mono.zip(customers.list().count(), sellers.count(), products.count(), records.count()).map(
                t -> Map.of("customers", t.getT1(), "sellers", t.getT2(), "products", t.getT3(), "orders", t.getT4()));
    }
}