package com.samit.marketplacegateway.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/sellers")
public class SellerGatewayController {

    private final WebClient webClient;

    private static final String BASE_URL =
            "http://marketplace-service/api/sellers";

    public SellerGatewayController(WebClient.Builder builder) {
        this.webClient = builder.build();
    }

    @GetMapping
    public Mono<ResponseEntity<String>> findAll(
            @RequestParam(defaultValue = "false") boolean all) {

        return webClient.get()
                .uri(BASE_URL + "?all={all}", all)
                .retrieve()
                .toEntity(String.class);
    }

    @GetMapping("/{id}")
    public Mono<ResponseEntity<String>> findById(
            @PathVariable String id) {

        return webClient.get()
                .uri(BASE_URL + "/{id}", id)
                .retrieve()
                .toEntity(String.class);
    }

    @PostMapping
    public Mono<ResponseEntity<String>> create(
            @RequestBody String request) {

        return webClient.post()
                .uri(BASE_URL)
                .header("Content-Type", "application/json")
                .bodyValue(request)
                .retrieve()
                .toEntity(String.class);
    }

    @PutMapping("/{id}")
    public Mono<ResponseEntity<String>> update(
            @PathVariable String id,
            @RequestBody String request) {

        return webClient.put()
                .uri(BASE_URL + "/{id}", id)
                .header("Content-Type", "application/json")
                .bodyValue(request)
                .retrieve()
                .toEntity(String.class);
    }

    @PatchMapping("/{id}/status")
    public Mono<ResponseEntity<String>> updateStatus(
            @PathVariable String id,
            @RequestBody String request) {

        return webClient.patch()
                .uri(BASE_URL + "/{id}/status", id)
                .header("Content-Type", "application/json")
                .bodyValue(request)
                .retrieve()
                .toEntity(String.class);
    }

    @DeleteMapping("/{id}")
    public Mono<ResponseEntity<Void>> delete(
            @PathVariable String id) {

        return webClient.delete()
                .uri(BASE_URL + "/{id}", id)
                .retrieve()
                .toBodilessEntity();
    }
}