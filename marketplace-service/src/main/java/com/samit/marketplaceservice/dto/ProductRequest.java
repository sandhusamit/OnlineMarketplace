package com.samit.marketplaceservice.dto;

import java.math.BigDecimal;
import jakarta.validation.constraints.*;

public record ProductRequest(String sellerId, @NotBlank String name, @NotBlank String category,
        @NotBlank String condition, @NotNull @DecimalMin("0.01") @Digits(integer = 12, fraction = 2) BigDecimal price,
        @NotNull @Min(0) Integer quantity, String description, String status, String imageUrl) {
}