package com.samit.marketplaceservice.repository;

import com.samit.marketplaceservice.model.Product;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import reactor.core.publisher.Flux;

public interface ProductRepository extends ReactiveMongoRepository<Product, String> {
    Flux<Product> findBySellerId(String sellerId);

    Flux<Product> findByCategory(String category);

    Flux<Product> findByNameContainingIgnoreCase(String name);
}