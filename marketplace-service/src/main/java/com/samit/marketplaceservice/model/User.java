package com.samit.marketplaceservice.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;

@Document(collection = "users")
public record User(
        @Id String id,
        String name,
        @Indexed(unique = true) String email,
        String passwordHash,
        String phone,
        Role role
) {}