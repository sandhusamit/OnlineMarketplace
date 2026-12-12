package com.samit.marketplaceservice.controller;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.data.mongodb.core.ReactiveMongoTemplate;

import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/system")
public class SystemController {


    private final ReactiveMongoTemplate mongoTemplate;

    public SystemController(ReactiveMongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @GetMapping("/ping")
    public Mono<Map<String, String>> ping() {
        return Mono.just(
                Map.of(
                        "service", "marketplace-service",
                        "status", "UP"
                )
        );
    }


    @GetMapping("/health")
    public Mono<Map<String, String>> health() {
        return mongoTemplate.executeCommand("{ \"ping\": 1 }")
                .map(result -> Map.of(
                        "service", "marketplace-service",
                        "database", "MongoDB",
                        "status", "UP"
                ));
    }

}