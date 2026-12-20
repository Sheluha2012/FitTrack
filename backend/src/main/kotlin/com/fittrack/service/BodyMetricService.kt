package com.fittrack.service

import com.fittrack.dto.bodymetric.BodyMetricRequest
import com.fittrack.dto.bodymetric.BodyMetricResponse
import com.fittrack.entity.BodyMetric
import com.fittrack.repository.BodyMetricRepository
import com.fittrack.repository.UserRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import java.time.Instant

@Service
@Transactional
class BodyMetricService(
    private val bodyMetricRepository: BodyMetricRepository,
    private val userRepository: UserRepository
) {

    fun create(email: String, request: BodyMetricRequest): BodyMetricResponse {
        validateRequest(request)

        val user = userRepository.findByEmail(email)
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "User not found")

        val metric = BodyMetric(
            user = user,
            weightKg = request.weightKg,
            heightCm = request.heightCm,
            measuredAt = Instant.now()
        )

        return bodyMetricRepository.save(metric).toResponse()
    }

    @Transactional(readOnly = true)
    fun getAll(email: String): List<BodyMetricResponse> {
        val user = getUserId(email)

        return bodyMetricRepository
            .findByUserIdOrderByMeasuredAtDesc(user)
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun getLatest(email: String): BodyMetricResponse {
        val user = getUserId(email)

        val metric = bodyMetricRepository
            .findFirstByUserIdOrderByMeasuredAtDesc(user)
            ?: throw ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "No body measurements found"
            )

        return metric.toResponse()
    }

    @Transactional(readOnly = true)
    fun getById(email: String, id: Long): BodyMetricResponse {
        return getOwnedMetric(email, id).toResponse()
    }

    fun update(
        email: String,
        id: Long,
        request: BodyMetricRequest
    ): BodyMetricResponse {
        validateRequest(request)

        val metric = getOwnedMetric(email, id)

        metric.weightKg = request.weightKg
        metric.heightCm = request.heightCm

        return bodyMetricRepository.save(metric).toResponse()
    }

    fun delete(email: String, id: Long) {
        val metric = getOwnedMetric(email, id)
        bodyMetricRepository.delete(metric)
    }

    private fun validateRequest(request: BodyMetricRequest) {
        if (request.weightKg == null && request.heightCm == null) {
            throw ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "At least one measurement must be provided"
            )
        }
    }

    private fun getUserId(email: String): Long {
        return userRepository.findByEmail(email)?.id
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "User not found")
    }

    private fun getOwnedMetric(email: String, id: Long): BodyMetric {
        val metric = bodyMetricRepository.findById(id)
            .orElseThrow {
                ResponseStatusException(HttpStatus.NOT_FOUND, "Body measurement not found")
            }

        if (metric.user?.email != email) {
            throw ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Body measurement not found"
            )
        }

        return metric
    }

    private fun BodyMetric.toResponse() = BodyMetricResponse(
        id = id!!,
        weightKg = weightKg,
        heightCm = heightCm,
        measuredAt = measuredAt
    )
}