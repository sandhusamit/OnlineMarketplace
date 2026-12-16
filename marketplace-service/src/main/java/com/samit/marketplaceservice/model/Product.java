package com.samit.marketplaceservice.model;

import java.math.BigDecimal;
import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

@Document("products")
public record Product(@Id String id, String sellerId, String name, String category,
        String condition, @Field(targetType = FieldType.DECIMAL128) BigDecimal price, int quantity,
        String description, String status, String imageUrl, Instant createdAt, Instant updatedAt) {
    public boolean available() {
        return quantity > 0 && "ACTIVE".equals(status);
    }
}