package com.samit.marketplaceservice.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("customerProfiles")
public record CustomerProfile(@Id String id, String shippingAddress) {
}