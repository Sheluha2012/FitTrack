package com.fittrack.dto.user

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class UpdateProfileRequest(

    @field:NotBlank(message = "Display name is required")
    @field:Size(max = 100, message = "Display name must not exceed 100 characters")
    val displayName: String
)
