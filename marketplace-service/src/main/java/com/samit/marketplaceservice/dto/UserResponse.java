package com.samit.marketplaceservice.dto;

import com.samit.marketplaceservice.model.Role;

public record UserResponse(
        String id,
        String name,
        String email,
        String phone,
        Role role,
        String sellerId
) {}