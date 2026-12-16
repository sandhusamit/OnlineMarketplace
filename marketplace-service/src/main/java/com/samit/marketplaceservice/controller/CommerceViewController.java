package com.samit.marketplaceservice.controller;

import com.samit.marketplaceservice.service.*;
import com.samit.marketplaceservice.repository.*;
import com.samit.marketplaceservice.model.*;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.*;
import org.springframework.http.HttpStatus;
import reactor.core.publisher.*;
import java.security.Principal;
import java.util.*;

@Controller
public class CommerceViewController {
    private final CustomerService customers;
    private final OrderService orders;
    private final ProductService products;
    private final UserRepository users;

    public CommerceViewController(CustomerService customers, OrderService orders, ProductService products,
            UserRepository users) {
        this.customers = customers;
        this.orders = orders;
        this.products = products;
        this.users = users;
    }

    private Mono<User> actor(Principal p) {
        return p == null ? Mono.error(new ResponseStatusException(HttpStatus.UNAUTHORIZED))
                : users.findByEmail(p.getName())
                        .switchIfEmpty(Mono.error(new ResponseStatusException(HttpStatus.UNAUTHORIZED)));
    }

    private boolean admin(User u) {
        return u.role() == Role.ADMIN;
    }

    private Mono<User> allowed(Principal p, boolean adminOnly) {
        return actor(p).filter(u -> admin(u) || (!adminOnly && u.role() == Role.CUSTOMER))
                .switchIfEmpty(Mono.error(new ResponseStatusException(HttpStatus.FORBIDDEN)));
    }

    private Mono<User> customer(Principal p) {
        return actor(p).filter(u -> u.role() == Role.CUSTOMER)
                .switchIfEmpty(Mono.error(new ResponseStatusException(HttpStatus.FORBIDDEN)));
    }

    private Mono<User> owner(Principal p, String id) {
        return allowed(p, false).filter(u -> admin(u) || u.id().equals(id))
                .switchIfEmpty(Mono.error(new ResponseStatusException(HttpStatus.FORBIDDEN)));
    }

    private Mono<String> error(Throwable e, Model m) {
        m.addAttribute("error", e instanceof ResponseStatusException r ? r.getReason() : "Unable to complete request");
        return Mono.just("commerce/error");
    }

    @GetMapping("/profile")
    public Mono<String> profile(Principal p) {
        return customer(p).map(u -> "redirect:/customers/" + u.id());
    }

    @GetMapping("/customers")
    public Mono<String> list(Principal p, Model m) {
        return allowed(p, true).thenMany(customers.list()).collectList().map(v -> {
            m.addAttribute("customers", v);
            return "commerce/customers";
        });
    }

    @GetMapping("/customers/{id}")
    public Mono<String> detail(@PathVariable String id, Principal p, Model m) {
        return owner(p, id).then(customers.get(id)).map(v -> {
            m.addAttribute("customer", v);
            return "commerce/profile";
        });
    }

    @PostMapping("/customers/{id}")
    public Mono<String> edit(@PathVariable String id, Principal p, ServerWebExchange x, Model m) {
        return owner(p, id)
                .flatMap(u -> x.getFormData()
                        .flatMap(f -> customers.update(id,
                                new CustomerService.Edit(f.getFirst("name"), f.getFirst("email"), f.getFirst("phone"),
                                        f.getFirst("shippingAddress"))))
                        .thenReturn("redirect:/customers/" + id))
                .onErrorResume(e -> error(e, m));
    }

    @GetMapping("/checkout")
    public Mono<String> checkout(@RequestParam(required = false) String productId, Principal p, Model m) {
        return customer(p).flatMap(u -> products.search(Map.of("inStock", "true"), null, false).collectList())
                .map(v -> {
                    m.addAttribute("products", v);
                    m.addAttribute("selectedProductId", productId);
                    return "commerce/checkout";
                });
    }

    @PostMapping("/checkout")
    public Mono<String> place(Principal p, ServerWebExchange x, Model m) {
        return customer(p)
                .flatMap(u -> x.getFormData()
                        .flatMap(f -> orders.place(u.id(), new OrderService.Request(u.id(),
                                List.of(new OrderService.Line(f.getFirst("productId"),
                                        Integer.parseInt(f.getFirst("quantity")))),
                                f.getFirst("shippingAddress")))))
                .map(o -> "redirect:/orders/" + o.id()).onErrorResume(e -> error(e, m));
    }

    @GetMapping("/orders")
    public Mono<String> history(Principal p, Model m) {
        return allowed(p, false).flatMap(u -> orders.list(admin(u) ? null : u.id(), admin(u)).collectList()).map(v -> {
            m.addAttribute("orders", v);
            return "commerce/orders";
        });
    }

    @GetMapping("/orders/{id}")
    public Mono<String> order(@PathVariable String id, Principal p, Model m) {
        return allowed(p, false).flatMap(u -> orders.get(id, u.id(), admin(u)).map(o -> {
            m.addAttribute("order", o);
            m.addAttribute("admin", admin(u));
            return "commerce/order";
        }));
    }

    @PostMapping("/orders/{id}/cancel")
    public Mono<String> cancel(@PathVariable String id, Principal p, Model m) {
        return allowed(p, false).flatMap(u -> orders.cancel(id, u.id(), admin(u))).thenReturn("redirect:/orders/" + id)
                .onErrorResume(e -> error(e, m));
    }

    @PostMapping("/orders/{id}/status")
    public Mono<String> status(@PathVariable String id, Principal p, ServerWebExchange x, Model m) {
        return allowed(p, true).then(x.getFormData()).flatMap(f -> orders.advance(id, f.getFirst("status")))
                .thenReturn("redirect:/orders/" + id).onErrorResume(e -> error(e, m));
    }

    @GetMapping("/admin")
    public Mono<String> dashboard(Principal p) {
        return allowed(p, true).thenReturn("commerce/admin");
    }
}
