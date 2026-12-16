package com.samit.marketplaceservice.repository;

import com.samit.marketplaceservice.model.MarketplaceOrder;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import reactor.core.publisher.Flux;

public interface OrderRepository extends ReactiveMongoRepository<MarketplaceOrder, String> {
    Flux<MarketplaceOrder> findByCustomerId(String customerId);
}