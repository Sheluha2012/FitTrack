package com.fittrack.controller

import com.fittrack.dto.auth.LoginRequest
import com.fittrack.dto.auth.AuthResponse
import com.fittrack.dto.auth.RegisterRequest
import com.fittrack.dto.user.UserResponse
import com.fittrack.service.AuthService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/auth")
class AuthController(
    private val authService: AuthService
) {

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    fun register(
        @Valid @RequestBody request: RegisterRequest
    ): UserResponse {
        return authService.register(request)
    }

    @PostMapping("/login")
    fun login(
        @Valid @RequestBody request: LoginRequest
    ): AuthResponse {
        return authService.login(request)
    }
}
