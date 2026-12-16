package com.samit.marketplaceservice.controller;

import com.samit.marketplaceservice.dto.*;
import com.samit.marketplaceservice.model.*;
import com.samit.marketplaceservice.service.SellerService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/sellers")
public class SellerController {

    private final SellerService service;

    public SellerController(SellerService service) {
        this.service = service;
    }

    private boolean isAdmin(Jwt jwt) {
        return jwt != null &&
                "ADMIN".equals(jwt.getClaimAsString("role"));
    }

    private boolean isOwner(Seller seller, Jwt jwt) {
        return jwt != null &&
                jwt.getSubject().equals(seller.userId());
    }

    private Mono<Seller> authorizeOwner(String id, Jwt jwt) {
        return service.findById(id)
                .flatMap(seller ->
                        isAdmin(jwt) || isOwner(seller, jwt)
                                ? Mono.just(seller)
                                : Mono.error(forbidden()));
    }

    private ResponseStatusException forbidden() {
        return new ResponseStatusException(
                HttpStatus.FORBIDDEN, "Access denied");
    }

    @GetMapping
    public Flux<Seller> findAll(
            @RequestParam(defaultValue = "false") boolean all,
            @AuthenticationPrincipal Jwt jwt) {

        if (all && !isAdmin(jwt)) {
            return Flux.error(forbidden());
        }

        return service.findAll(all);
    }

    @GetMapping("/{id}")
    public Mono<Seller> findById(
            @PathVariable String id,
            @AuthenticationPrincipal Jwt jwt) {

        return service.findById(id)
                .flatMap(seller ->
                        seller.status() == SellerStatus.ACTIVE
                                || isAdmin(jwt)
                                || isOwner(seller, jwt)
                                ? Mono.just(seller)
                                : Mono.error(new ResponseStatusException(
                                HttpStatus.NOT_FOUND)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<Seller> create(
            @Valid @RequestBody CreateSellerRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        if (!isAdmin(jwt)) {
            return Mono.error(forbidden());
        }

        return service.create(request);
    }

    @PutMapping("/{id}")
    public Mono<Seller> update(
            @PathVariable String id,
            @Valid @RequestBody UpdateSellerRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        return authorizeOwner(id, jwt)
                .then(service.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public Mono<Seller> updateStatus(
            @PathVariable String id,
            @Valid @RequestBody UpdateSellerStatusRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        return authorizeOwner(id, jwt)
                .flatMap(seller -> {

                    if (!isAdmin(jwt) &&
                            (request.status() == SellerStatus.SUSPENDED ||
                                    seller.status() == SellerStatus.SUSPENDED)) {
                        return Mono.error(forbidden());
                    }

                    return service.updateStatus(id, request.status());
                });
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> delete(@PathVariable String id) {
        return service.delete(id);
    }
}