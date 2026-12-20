package com.fittrack.controller

import com.fittrack.dto.user.UpdateProfileRequest
import com.fittrack.dto.user.UserResponse
import com.fittrack.service.UserService
import jakarta.validation.Valid
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/users")
class UserController(
    private val userService: UserService
) {

    @GetMapping("/me")
    fun getCurrentUser(
        @AuthenticationPrincipal userDetails: UserDetails
    ): UserResponse {
        return userService.getCurrentUser(userDetails.username)
    }

    @PutMapping("/me")
    fun updateCurrentUser(
        @AuthenticationPrincipal userDetails: UserDetails,
        @Valid @RequestBody request: UpdateProfileRequest
    ): UserResponse {
        return userService.updateCurrentUser(
            userDetails.username,
            request
        )
    }
}