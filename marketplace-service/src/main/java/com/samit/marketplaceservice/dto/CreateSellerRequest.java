package com.samit.marketplaceservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateSellerRequest(
        String userId,

        @NotBlank
        @Size(max = 80)
        String storeName,

        @NotBlank
        String contactName,

        @NotBlank
        @Email
        String email,

        String phone,

        @Size(max = 1000)
        String description,

        String location
) {
}
