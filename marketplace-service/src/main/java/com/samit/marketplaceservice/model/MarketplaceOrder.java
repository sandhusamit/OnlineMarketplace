package com.samit.marketplaceservice.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("orders")
public record MarketplaceOrder(@Id String id, String customerId, List<Item> items, BigDecimal total,
        String shippingAddress, String status, Instant createdAt) {
    public record Item(String productId, String name, String sellerId, int quantity, BigDecimal unitPrice,
            BigDecimal lineTotal) {
    }
}