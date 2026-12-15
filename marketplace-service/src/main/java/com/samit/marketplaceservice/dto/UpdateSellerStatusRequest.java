package com.samit.marketplaceservice.dto;

import com.samit.marketplaceservice.model.SellerStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateSellerStatusRequest(
        @NotNull SellerStatus status
) {
}
