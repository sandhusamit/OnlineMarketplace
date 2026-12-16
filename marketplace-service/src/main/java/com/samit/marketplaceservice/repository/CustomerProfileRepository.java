package com.samit.marketplaceservice.repository;

import com.samit.marketplaceservice.model.CustomerProfile;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;

public interface CustomerProfileRepository extends ReactiveMongoRepository<CustomerProfile, String> {
}