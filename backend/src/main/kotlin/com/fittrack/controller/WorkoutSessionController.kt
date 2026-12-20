package com.fittrack.controller

import com.fittrack.dto.session.CreateExerciseSetRequest
import com.fittrack.dto.session.ExerciseSetResponse
import com.fittrack.dto.session.SessionResponse
import com.fittrack.dto.session.StartSessionRequest
import com.fittrack.dto.session.UpdateExerciseSetRequest
import com.fittrack.service.WorkoutSessionService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/sessions")
class WorkoutSessionController(
    private val workoutSessionService: WorkoutSessionService
) {

    @PostMapping
    fun startSession(
        @Valid @RequestBody request: StartSessionRequest,
        @AuthenticationPrincipal userDetails: UserDetails
    ): ResponseEntity<SessionResponse> {
        val response = workoutSessionService.startSession(
            request,
            userDetails.username
        )

        return ResponseEntity.status(HttpStatus.CREATED).body(response)
    }

    @GetMapping
    fun getAllSessions(
        @AuthenticationPrincipal userDetails: UserDetails
    ): ResponseEntity<List<SessionResponse>> {
        return ResponseEntity.ok(
            workoutSessionService.getAllSessions(userDetails.username)
        )
    }

    @GetMapping("/{sessionId}")
    fun getSessionById(
        @PathVariable sessionId: Long,
        @AuthenticationPrincipal userDetails: UserDetails
    ): ResponseEntity<SessionResponse> {
        return ResponseEntity.ok(
            workoutSessionService.getSessionById(
                sessionId,
                userDetails.username
            )
        )
    }

    @PostMapping("/{sessionId}/sets")
    fun addSet(
        @PathVariable sessionId: Long,
        @Valid @RequestBody request: CreateExerciseSetRequest,
        @AuthenticationPrincipal userDetails: UserDetails
    ): ResponseEntity<ExerciseSetResponse> {
        val response = workoutSessionService.addSet(
            sessionId,
            request,
            userDetails.username
        )

        return ResponseEntity.status(HttpStatus.CREATED).body(response)
    }

    @PutMapping("/{sessionId}/sets/{setId}")
    fun updateSet(
        @PathVariable sessionId: Long,
        @PathVariable setId: Long,
        @Valid @RequestBody request: UpdateExerciseSetRequest,
        @AuthenticationPrincipal userDetails: UserDetails
    ): ResponseEntity<ExerciseSetResponse> {
        return ResponseEntity.ok(
            workoutSessionService.updateSet(
                sessionId,
                setId,
                request,
                userDetails.username
            )
        )
    }

    @DeleteMapping("/{sessionId}/sets/{setId}")
    fun deleteSet(
        @PathVariable sessionId: Long,
        @PathVariable setId: Long,
        @AuthenticationPrincipal userDetails: UserDetails
    ): ResponseEntity<Void> {
        workoutSessionService.deleteSet(
            sessionId,
            setId,
            userDetails.username
        )

        return ResponseEntity.noContent().build()
    }

    @PutMapping("/{sessionId}/finish")
    fun finishSession(
        @PathVariable sessionId: Long,
        @AuthenticationPrincipal userDetails: UserDetails
    ): ResponseEntity<SessionResponse> {
        return ResponseEntity.ok(
            workoutSessionService.finishSession(
                sessionId,
                userDetails.username
            )
        )
    }
}