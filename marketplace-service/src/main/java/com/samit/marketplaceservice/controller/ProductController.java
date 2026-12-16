package com.samit.marketplaceservice.controller;

import com.samit.marketplaceservice.dto.ProductRequest;
import com.samit.marketplaceservice.model.Product;
import com.samit.marketplaceservice.service.ProductService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import reactor.core.publisher.*;
import java.util.Map;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    private String user(Jwt j) {
        return j == null ? null : j.getSubject();
    }

    private boolean admin(Jwt j) {
        return j != null && "ADMIN".equals(j.getClaimAsString("role"));
    }

    @GetMapping
    public Flux<Product> list(@RequestParam Map<String, String> q, @AuthenticationPrincipal Jwt j) {
        return service.search(q, user(j), admin(j));
    }

    @GetMapping("/{id}")
    public Mono<Product> get(@PathVariable String id, @AuthenticationPrincipal Jwt j) {
        return service.get(id, user(j), admin(j));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<Product> create(@Valid @RequestBody ProductRequest r, @AuthenticationPrincipal Jwt j) {
        return service.create(r, user(j), admin(j));
    }

    @PutMapping("/{id}")
    public Mono<Product> update(@PathVariable String id, @Valid @RequestBody ProductRequest r,
            @AuthenticationPrincipal Jwt j) {
        return service.update(id, r, user(j), admin(j));
    }

    public record Quantity(@NotNull @Min(0) Integer quantity) {
    }

    public record Status(@NotBlank String status) {
    }

    @PatchMapping("/{id}/quantity")
    public Mono<Product> quantity(@PathVariable String id, @Valid @RequestBody Quantity r,
            @AuthenticationPrincipal Jwt j) {
        return service.change(id, r.quantity(), null, user(j), admin(j));
    }

    @PatchMapping("/{id}/status")
    public Mono<Product> status(@PathVariable String id, @Valid @RequestBody Status r, @AuthenticationPrincipal Jwt j) {
        return service.change(id, null, r.status(), user(j), admin(j));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> delete(@PathVariable String id, @AuthenticationPrincipal Jwt j) {
        return service.delete(id, user(j), admin(j));
    }
}