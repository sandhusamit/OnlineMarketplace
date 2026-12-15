package com.samit.marketplaceservice;

import com.samit.marketplaceservice.exception.GlobalExceptionHandler;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

class GlobalExceptionHandlerTest {

    private WebTestClient client;

    @BeforeEach
    void setup() {
        client = WebTestClient
                .bindToController(new TestController())
                .controllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    record TestRequest(
            @NotBlank(message = "Name is required")
            String name
    ) {}

    @RestController
    static class TestController {

        @PostMapping("/test/validation")
        public TestRequest validate(
                @Valid @RequestBody TestRequest request) {
            return request;
        }

        @GetMapping("/test/not-found")
        public void notFound() {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND);
        }

        @GetMapping("/test/error")
        public void error() {
            throw new RuntimeException("Internal details");
        }
    }

    @Test
    void shouldReturnValidationError() {
        client.post()
                .uri("/test/validation")
                .header("Content-Type", "application/json")
                .bodyValue("{\"name\":\"\"}")
                .exchange()
                .expectStatus().isBadRequest()
                .expectBody()
                .jsonPath("$.status").isEqualTo(400)
                .jsonPath("$.code").isEqualTo("VALIDATION_ERROR")
                .jsonPath("$.fieldErrors[0].field").isEqualTo("name")
                .jsonPath("$.traceId").exists();
    }

    @Test
    void shouldPreserveNotFound() {
        client.get()
                .uri("/test/not-found")
                .exchange()
                .expectStatus().isNotFound()
                .expectBody()
                .jsonPath("$.status").isEqualTo(404);
    }

    @Test
    void shouldReturnSafeInternalError() {
        client.get()
                .uri("/test/error")
                .exchange()
                .expectStatus().is5xxServerError()
                .expectBody()
                .jsonPath("$.message")
                .isEqualTo("An unexpected error occurred");
    }
}