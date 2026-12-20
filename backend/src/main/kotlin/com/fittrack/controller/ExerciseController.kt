package com.fittrack.controller

import com.fittrack.dto.exercise.ExerciseRequest
import com.fittrack.dto.exercise.ExerciseResponse
import com.fittrack.service.ExerciseService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/exercises")
class ExerciseController(
    private val exerciseService: ExerciseService
) {

    @GetMapping
    fun getAllExercises(
        @AuthenticationPrincipal userDetails: UserDetails
    ): List<ExerciseResponse> {
        return exerciseService.getAllExercises(userDetails.username)
    }

    @GetMapping("/{id}")
    fun getExerciseById(
        @PathVariable id: Long,
        @AuthenticationPrincipal userDetails: UserDetails
    ): ExerciseResponse {
        return exerciseService.getExerciseById(
            id,
            userDetails.username
        )
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun createExercise(
        @AuthenticationPrincipal userDetails: UserDetails,
        @Valid @RequestBody request: ExerciseRequest
    ): ExerciseResponse {
        return exerciseService.createExercise(
            request,
            userDetails.username
        )
    }

    @PutMapping("/{id}")
    fun updateExercise(
        @PathVariable id: Long,
        @AuthenticationPrincipal userDetails: UserDetails,
        @Valid @RequestBody request: ExerciseRequest
    ): ExerciseResponse {
        return exerciseService.updateExercise(
            id,
            request,
            userDetails.username
        )
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteExercise(
        @PathVariable id: Long,
        @AuthenticationPrincipal userDetails: UserDetails
    ) {
        exerciseService.deleteExercise(
            id,
            userDetails.username
        )
    }
}