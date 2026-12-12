package com.samit.marketplacegateway.controller;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@RestController

public class HealthController {

    private final WebClient webClient;

    public HealthController(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.build();

    }
    @GetMapping("/api/health")
    public Mono<String> health() {
        return webClient
                .get()
                .uri("http://marketplace-service/api/system/ping")
                .retrieve()
                .bodyToMono(String.class);
    }
}