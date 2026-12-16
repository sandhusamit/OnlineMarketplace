package com.samit.marketplaceservice;

import com.samit.marketplaceservice.controller.SellerController;
import com.samit.marketplaceservice.dto.*;
import com.samit.marketplaceservice.exception.GlobalExceptionHandler;
import com.samit.marketplaceservice.model.*;
import com.samit.marketplaceservice.service.SellerService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.web.server.ResponseStatusException;

import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.core.MethodParameter;
import org.springframework.web.reactive.BindingContext;
import org.springframework.web.reactive.result.method.HandlerMethodArgumentResolver;
import org.springframework.web.server.ServerWebExchange;

import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class SellerControllerTest {

    private SellerService service;
    private WebTestClient client;
    private Seller seller;

    @BeforeEach
    void setup() {
        service = mock(SellerService.class);

        client = WebTestClient
                .bindToController(new SellerController(service))
                .controllerAdvice(new GlobalExceptionHandler())
.argumentResolvers(config -> config.addCustomResolver(
    new HandlerMethodArgumentResolver() {
        @Override
        public boolean supportsParameter(MethodParameter parameter) {
            return parameter.getParameterType() == Jwt.class;
        }

        @Override
        public Mono<Object> resolveArgument(
                MethodParameter parameter,
                BindingContext context,
                ServerWebExchange exchange) {

            return Mono.just(Jwt.withTokenValue("test-token")
                    .header("alg", "HS256")
                    .subject("u1")
                    .claim("role", "ADMIN")
                    .build());
        }
    }
))
                .build();

        seller = new Seller(
                "s1", "u1", "TechHub", "John",
                "john@example.com", "4165550100",
                "Electronics store", "Toronto",
                SellerStatus.ACTIVE, Instant.now()
        );
    }

    @Test
    void shouldListSellers() {
        when(service.findAll(false))
                .thenReturn(Flux.just(seller));

        client.get()
                .uri("/api/sellers")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$[0].storeName").isEqualTo("TechHub");
    }

    @Test
    void shouldGetSeller() {
        when(service.findById("s1"))
                .thenReturn(Mono.just(seller));

        client.get()
                .uri("/api/sellers/s1")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.id").isEqualTo("s1");
    }

    @Test
    void shouldReturn404ForMissingSeller() {
        when(service.findById("missing"))
                .thenReturn(Mono.error(
                        new ResponseStatusException(HttpStatus.NOT_FOUND)
                ));

        client.get()
                .uri("/api/sellers/missing")
                .exchange()
                .expectStatus().isNotFound();
    }

    @Test
    void shouldCreateSeller() {
        when(service.create(any(CreateSellerRequest.class)))
                .thenReturn(Mono.just(seller));

        client.post()
                .uri("/api/sellers")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("""
                    {
                        "userId": "u1",
                        "storeName": "TechHub",
                        "contactName": "John",
                        "email": "john@example.com"
                    }
                    """)
                .exchange()
                .expectStatus().isCreated()
                .expectBody()
                .jsonPath("$.storeName").isEqualTo("TechHub");
    }

    @Test
    void shouldRejectInvalidSeller() {
        client.post()
                .uri("/api/sellers")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("""
                    {
                        "storeName": "",
                        "contactName": "",
                        "email": "invalid"
                    }
                    """)
                .exchange()
                .expectStatus().isBadRequest()
                .expectBody()
                .jsonPath("$.code").isEqualTo("VALIDATION_ERROR");

        verifyNoInteractions(service);
    }

    @Test
    void shouldUpdateSeller() {
        when(service.findById("s1"))
                .thenReturn(Mono.just(seller));
        when(service.update(eq("s1"), any(UpdateSellerRequest.class)))
                .thenReturn(Mono.just(seller));

        client.put()
                .uri("/api/sellers/s1")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("""
                    {
                        "storeName": "TechHub",
                        "contactName": "John",
                        "phone": "4165550100",
                        "location": "Toronto"
                    }
                    """)
                .exchange()
                .expectStatus().isOk();

        verify(service).update(eq("s1"), any(UpdateSellerRequest.class));
    }

    @Test
    void shouldUpdateStatus() {
        when(service.findById("s1"))
                .thenReturn(Mono.just(seller));
        Seller suspended = new Seller(
                seller.id(), seller.userId(),
                seller.storeName(), seller.contactName(),
                seller.email(), seller.phone(),
                seller.description(), seller.location(),
                SellerStatus.SUSPENDED, seller.createdAt()
        );

        when(service.updateStatus("s1", SellerStatus.SUSPENDED))
                .thenReturn(Mono.just(suspended));

        client.patch()
                .uri("/api/sellers/s1/status")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("""
                    {"status": "SUSPENDED"}
                    """)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.status").isEqualTo("SUSPENDED");
    }

    @Test
    void shouldDeleteSeller() {
        when(service.delete("s1"))
                .thenReturn(Mono.empty());

        client.delete()
                .uri("/api/sellers/s1")
                .exchange()
                .expectStatus().isNoContent();

        verify(service).delete("s1");
    }
}

