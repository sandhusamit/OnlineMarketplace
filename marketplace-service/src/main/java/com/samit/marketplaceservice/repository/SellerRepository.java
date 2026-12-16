package com.samit.marketplaceservice.repository;

import com.samit.marketplaceservice.model.Seller;
import com.samit.marketplaceservice.model.SellerStatus;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface SellerRepository
        extends ReactiveMongoRepository<Seller, String> {

    Flux<Seller> findAllByStatus(SellerStatus status);

    Mono<Seller> findByUserId(String userId);
}
