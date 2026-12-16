package com.samit.marketplaceservice.dto;

public record AuthResponse(
        String token,
        UserResponse user
) {}