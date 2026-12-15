package com.samit.marketplaceservice.controller;

import com.samit.marketplaceservice.dto.CreateSellerRequest;
import com.samit.marketplaceservice.dto.UpdateSellerRequest;
import com.samit.marketplaceservice.dto.UpdateSellerStatusRequest;
import com.samit.marketplaceservice.model.Seller;
import com.samit.marketplaceservice.service.SellerService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/sellers")
public class SellerController {

    private final SellerService service;

    public SellerController(SellerService service) {
        this.service = service;
    }

    @GetMapping
    public Flux<Seller> findAll(
            @RequestParam(name = "all", defaultValue = "false")
            boolean all) {

        return service.findAll(all);
    }

    @GetMapping("/{id}")
    public Mono<Seller> findById(
            @PathVariable("id") String id) {

        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<Seller> create(
            @Valid @RequestBody CreateSellerRequest request) {

        return service.create(request);
    }

    @PutMapping("/{id}")
    public Mono<Seller> update(
            @PathVariable("id") String id,
            @Valid @RequestBody UpdateSellerRequest request) {

        return service.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public Mono<Seller> updateStatus(
            @PathVariable("id") String id,
            @Valid @RequestBody UpdateSellerStatusRequest request) {

        return service.updateStatus(id, request.status());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> delete(
            @PathVariable("id") String id) {

        return service.delete(id);
    }
}
