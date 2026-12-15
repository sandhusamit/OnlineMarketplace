package com.samit.marketplaceservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateSellerRequest(
        @NotBlank
        @Size(max = 80)
        String storeName,

        @NotBlank
        String contactName,

        String phone,

        @Size(max = 1000)
        String description,

        String location
) {
}
