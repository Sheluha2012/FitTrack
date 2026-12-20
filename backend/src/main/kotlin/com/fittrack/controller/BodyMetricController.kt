package com.fittrack.controller

import com.fittrack.dto.bodymetric.BodyMetricRequest
import com.fittrack.dto.bodymetric.BodyMetricResponse
import com.fittrack.service.BodyMetricService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/body-metrics")
class BodyMetricController(
    private val bodyMetricService: BodyMetricService
) {

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun create(
        @AuthenticationPrincipal user: UserDetails,
        @Valid @RequestBody request: BodyMetricRequest
    ): BodyMetricResponse {
        return bodyMetricService.create(user.username, request)
    }

    @GetMapping
    fun getAll(
        @AuthenticationPrincipal user: UserDetails
    ): List<BodyMetricResponse> {
        return bodyMetricService.getAll(user.username)
    }

    @GetMapping("/latest")
    fun getLatest(
        @AuthenticationPrincipal user: UserDetails
    ): BodyMetricResponse {
        return bodyMetricService.getLatest(user.username)
    }

    @GetMapping("/{id}")
    fun getById(
        @AuthenticationPrincipal user: UserDetails,
        @PathVariable id: Long
    ): BodyMetricResponse {
        return bodyMetricService.getById(user.username, id)
    }

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal user: UserDetails,
        @PathVariable id: Long,
        @Valid @RequestBody request: BodyMetricRequest
    ): BodyMetricResponse {
        return bodyMetricService.update(user.username, id, request)
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(
        @AuthenticationPrincipal user: UserDetails,
        @PathVariable id: Long
    ) {
        bodyMetricService.delete(user.username, id)
    }
}