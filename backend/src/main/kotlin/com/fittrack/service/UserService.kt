package com.fittrack.service

import com.fittrack.dto.user.UpdateProfileRequest
import com.fittrack.dto.user.UserResponse
import com.fittrack.repository.UserRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException

@Service
class UserService(
    private val userRepository: UserRepository
) {

    @Transactional(readOnly = true)
    fun getCurrentUser(email: String): UserResponse {
        val user = userRepository.findByEmail(email)
            ?: throw ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "User not found"
            )

        return UserResponse(
            id = user.id!!,
            email = user.email,
            displayName = user.displayName
        )
    }

    @Transactional
    fun updateCurrentUser(
        email: String,
        request: UpdateProfileRequest
    ): UserResponse {
        val user = userRepository.findByEmail(email)
            ?: throw ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "User not found"
            )

        user.displayName = request.displayName.trim()

        val updatedUser = userRepository.save(user)

        return UserResponse(
            id = updatedUser.id!!,
            email = updatedUser.email,
            displayName = updatedUser.displayName
        )
    }
}
