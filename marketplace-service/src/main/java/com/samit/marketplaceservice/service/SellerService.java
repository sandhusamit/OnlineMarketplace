package com.samit.marketplaceservice.service;

import com.samit.marketplaceservice.dto.CreateSellerRequest;
import com.samit.marketplaceservice.dto.UpdateSellerRequest;
import com.samit.marketplaceservice.model.Seller;
import com.samit.marketplaceservice.model.SellerStatus;
import com.samit.marketplaceservice.repository.SellerRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.Comparator;

@Service
public class SellerService {

    private final SellerRepository repository;

    public SellerService(SellerRepository repository) {
        this.repository = repository;
    }

    public Flux<Seller> findAll(boolean includeInactive) {
        Flux<Seller> sellers = includeInactive
                ? repository.findAll()
                : repository.findAllByStatus(SellerStatus.ACTIVE);

        return sellers.sort(
                Comparator.comparing(
                        Seller::storeName,
                        String.CASE_INSENSITIVE_ORDER
                )
        );
    }

    public Mono<Seller> findById(String id) {
        return repository.findById(id)
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Seller not found: " + id
                        )
                ));
    }

    public Mono<Seller> create(CreateSellerRequest request) {
        Seller seller = new Seller(
                null,
                request.userId(),
                clean(request.storeName()),
                clean(request.contactName()),
                clean(request.email()),
                clean(request.phone()),
                clean(request.description()),
                clean(request.location()),
                SellerStatus.ACTIVE,
                Instant.now()
        );

        return repository.save(seller);
    }

    public Mono<Seller> update(
            String id,
            UpdateSellerRequest request) {

        return findById(id)
                .flatMap(existing -> repository.save(
                        new Seller(
                                existing.id(),
                                existing.userId(),
                                clean(request.storeName()),
                                clean(request.contactName()),
                                existing.email(),
                                clean(request.phone()),
                                clean(request.description()),
                                clean(request.location()),
                                existing.status(),
                                existing.createdAt()
                        )
                ));
    }

    public Mono<Seller> updateStatus(
            String id,
            SellerStatus status) {

        if (status == null) {
            return Mono.error(new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Seller status is required"
            ));
        }

        return findById(id)
                .flatMap(existing -> repository.save(
                        new Seller(
                                existing.id(),
                                existing.userId(),
                                existing.storeName(),
                                existing.contactName(),
                                existing.email(),
                                existing.phone(),
                                existing.description(),
                                existing.location(),
                                status,
                                existing.createdAt()
                        )
                ));
    }

    public Mono<Void> delete(String id) {
        return findById(id)
                .flatMap(repository::delete);
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }
}
