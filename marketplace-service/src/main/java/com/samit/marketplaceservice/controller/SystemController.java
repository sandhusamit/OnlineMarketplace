package com.samit.marketplaceservice.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/system")
public class SystemController {

    @GetMapping("/ping")
    public Mono<Map<String, String>> ping() {
        return Mono.just(
                Map.of(
                        "service", "marketplace-service",
                        "status", "UP"
                )
        );
    }
}