package com.fittrack.dto.auth

import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class RegisterRequest(

    @field:NotBlank(message = "Email is required")
    @field:Email(message = "Invalid email format")
    val email: String,

    @field:NotBlank(message = "Password is required")
    @field:Size(min = 8, max = 100, message = "Password must contain 8-100 characters")
    val password: String,

    @field:NotBlank(message = "Display name is required")
    @field:Size(max = 100, message = "Display name must not exceed 100 characters")
    val displayName: String
)