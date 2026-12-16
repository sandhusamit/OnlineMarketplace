package com.samit.marketplacegateway.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/auth")
public class AuthGatewayController {

    private final WebClient webClient;

    private static final String BASE_URL =
            "http://marketplace-service/api/auth";

    public AuthGatewayController(WebClient.Builder builder) {
        this.webClient = builder.build();
    }

    @PostMapping("/register")
    public Mono<ResponseEntity<String>> register(
            @RequestBody String request) {

        return webClient.post()
                .uri(BASE_URL + "/register")
                .header("Content-Type", "application/json")
                .bodyValue(request)
                .retrieve()
                .toEntity(String.class);
    }

    @PostMapping("/login")
    public Mono<ResponseEntity<String>> login(
            @RequestBody String request) {

        return webClient.post()
                .uri(BASE_URL + "/login")
                .header("Content-Type", "application/json")
                .bodyValue(request)
                .retrieve()
                .toEntity(String.class);
    }

    @GetMapping("/me")
    public Mono<ResponseEntity<String>> me() {

        return webClient.get()
                .uri(BASE_URL + "/me")
                .retrieve()
                .toEntity(String.class);
    }
}
