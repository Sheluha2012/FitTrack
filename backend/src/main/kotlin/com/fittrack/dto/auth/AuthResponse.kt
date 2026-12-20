package com.fittrack.dto.auth

data class AuthResponse(
    val id: Long,
    val email: String,
    val displayName: String,
    val token: String
)