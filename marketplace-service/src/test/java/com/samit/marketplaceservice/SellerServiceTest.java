package com.samit.marketplaceservice;

import com.samit.marketplaceservice.dto.*;
import com.samit.marketplaceservice.model.*;
import com.samit.marketplaceservice.repository.SellerRepository;
import com.samit.marketplaceservice.service.SellerService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class SellerServiceTest {

    private SellerRepository repository;
    private SellerService service;
    private Seller seller;

    @BeforeEach
    void setup() {
        repository = mock(SellerRepository.class);
        service = new SellerService(repository);

        seller = new Seller(
                "s1", "u1", "TechHub", "John",
                "john@example.com", "4165550100",
                "Electronics store", "Toronto",
                SellerStatus.ACTIVE, Instant.now()
        );
    }

    @Test
    void shouldReturnActiveSellers() {
        when(repository.findAllByStatus(SellerStatus.ACTIVE))
                .thenReturn(Flux.just(seller));

        StepVerifier.create(service.findAll(false))
                .expectNext(seller)
                .verifyComplete();
    }

    @Test
    void shouldReturnAllSellers() {
        when(repository.findAll())
                .thenReturn(Flux.just(seller));

        StepVerifier.create(service.findAll(true))
                .expectNext(seller)
                .verifyComplete();
    }

    @Test
    void shouldFindSellerById() {
        when(repository.findById("s1"))
                .thenReturn(Mono.just(seller));

        StepVerifier.create(service.findById("s1"))
                .expectNext(seller)
                .verifyComplete();
    }

    @Test
    void shouldReturnNotFoundForMissingSeller() {
        when(repository.findById("missing"))
                .thenReturn(Mono.empty());

        StepVerifier.create(service.findById("missing"))
                .expectErrorSatisfies(error -> {
                    assertInstanceOf(ResponseStatusException.class, error);

                    assertEquals(
                            HttpStatus.NOT_FOUND,
                            ((ResponseStatusException) error).getStatusCode()
                    );
                })
                .verify();
    }

    @Test
    void shouldCreateActiveSeller() {
        CreateSellerRequest request = new CreateSellerRequest(
                "u1", " TechHub ", "John",
                "john@example.com", "4165550100",
                "Electronics store", "Toronto"
        );

        when(repository.save(any(Seller.class)))
                .thenAnswer(invocation ->
                        Mono.just(invocation.getArgument(0, Seller.class)));

        StepVerifier.create(service.create(request))
                .assertNext(result -> {
                    assertEquals("TechHub", result.storeName());
                    assertEquals(SellerStatus.ACTIVE, result.status());
                    assertNotNull(result.createdAt());
                })
                .verifyComplete();
    }

    @Test
    void shouldUpdateSeller() {
        when(repository.findById("s1"))
                .thenReturn(Mono.just(seller));

        when(repository.save(any(Seller.class)))
                .thenAnswer(invocation ->
                        Mono.just(invocation.getArgument(0, Seller.class)));

        UpdateSellerRequest request = new UpdateSellerRequest(
                "New Store", "John",
                "4165550101", "Updated description", "Toronto"
        );

        StepVerifier.create(service.update("s1", request))
                .assertNext(result -> {
                    assertEquals("New Store", result.storeName());
                    assertEquals("s1", result.id());
                    assertEquals(seller.userId(), result.userId());
                    assertEquals(seller.email(), result.email());
                    assertEquals(seller.createdAt(), result.createdAt());
                })
                .verifyComplete();
    }

    @Test
    void shouldUpdateSellerStatus() {
        when(repository.findById("s1"))
                .thenReturn(Mono.just(seller));

        when(repository.save(any(Seller.class)))
                .thenAnswer(invocation ->
                        Mono.just(invocation.getArgument(0, Seller.class)));

        StepVerifier.create(
                service.updateStatus("s1", SellerStatus.SUSPENDED))
                .assertNext(result ->
                        assertEquals(SellerStatus.SUSPENDED, result.status()))
                .verifyComplete();
    }

    @Test
    void shouldRejectNullStatus() {
        StepVerifier.create(service.updateStatus("s1", null))
                .expectErrorSatisfies(error -> {
                    assertInstanceOf(ResponseStatusException.class, error);

                    assertEquals(
                            HttpStatus.BAD_REQUEST,
                            ((ResponseStatusException) error).getStatusCode()
                    );
                })
                .verify();

        verifyNoInteractions(repository);
    }

    @Test
    void shouldDeleteSeller() {
        when(repository.findById("s1"))
                .thenReturn(Mono.just(seller));

        when(repository.delete(seller))
                .thenReturn(Mono.empty());

        StepVerifier.create(service.delete("s1"))
                .verifyComplete();

        verify(repository).delete(seller);
    }
}
