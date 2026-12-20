
package com.fittrack.service

import com.fittrack.dto.auth.AuthResponse
import com.fittrack.dto.auth.LoginRequest
import com.fittrack.dto.auth.RegisterRequest
import com.fittrack.dto.user.UserResponse
import com.fittrack.entity.User
import com.fittrack.repository.UserRepository
import org.springframework.http.HttpStatus
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException

@Service
class AuthService(
    private val userRepository: UserRepository,
    private val passwordEncoder: PasswordEncoder,
    private val jwtService: JwtService
) {

    @Transactional
    fun register(request: RegisterRequest): UserResponse {

        val normalizedEmail = request.email.trim().lowercase()

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw IllegalArgumentException("User with this email already exists")
        }

        val user = User(
            email = normalizedEmail,
            passwordHash = passwordEncoder.encode(request.password)
                ?: throw IllegalStateException("Password encoding failed"),
            displayName = request.displayName.trim()
        )

        val savedUser = userRepository.save(user)

        return UserResponse(
            id = savedUser.id!!,
            email = savedUser.email,
            displayName = savedUser.displayName
        )
    }

    @Transactional(readOnly = true)
    fun login(request: LoginRequest): AuthResponse {

        val email = request.email.trim().lowercase()

        val user = userRepository.findByEmail(email)
            ?: throw ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid email or password"
            )

        if (!passwordEncoder.matches(request.password, user.passwordHash)) {
            throw ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid email or password"
            )
        }

        val token = jwtService.generateToken(user.email)

        return AuthResponse(
            id = user.id!!,
            email = user.email,
            displayName = user.displayName,
            token = token
        )
    }
}
