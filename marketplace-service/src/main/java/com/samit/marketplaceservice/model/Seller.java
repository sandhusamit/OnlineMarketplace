package com.samit.marketplaceservice.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Document(collection = "sellers")
public record Seller(
        @Id String id,
        String userId,
        String storeName,
        String contactName,
        String email,
        String phone,
        String description,
        String location,
        SellerStatus status,
        Instant createdAt
) {
}
