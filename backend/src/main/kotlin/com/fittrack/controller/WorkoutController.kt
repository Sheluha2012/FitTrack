package com.fittrack.controller

import com.fittrack.dto.workout.WorkoutRequest
import com.fittrack.dto.workout.WorkoutResponse
import com.fittrack.service.WorkoutService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/workouts")
class WorkoutController(
    private val workoutService: WorkoutService
) {

    @GetMapping
    fun getAllWorkouts(
        @AuthenticationPrincipal userDetails: UserDetails
    ): List<WorkoutResponse> {
        return workoutService.getAllWorkouts(userDetails.username)
    }

    @GetMapping("/{id}")
    fun getWorkoutById(
        @PathVariable id: Long,
        @AuthenticationPrincipal userDetails: UserDetails
    ): WorkoutResponse {
        return workoutService.getWorkoutById(
            id,
            userDetails.username
        )
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun createWorkout(
        @AuthenticationPrincipal userDetails: UserDetails,
        @Valid @RequestBody request: WorkoutRequest
    ): WorkoutResponse {
        return workoutService.createWorkout(
            request,
            userDetails.username
        )
    }

    @PutMapping("/{id}")
    fun updateWorkout(
        @PathVariable id: Long,
        @AuthenticationPrincipal userDetails: UserDetails,
        @Valid @RequestBody request: WorkoutRequest
    ): WorkoutResponse {
        return workoutService.updateWorkout(
            id,
            request,
            userDetails.username
        )
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteWorkout(
        @PathVariable id: Long,
        @AuthenticationPrincipal userDetails: UserDetails
    ) {
        workoutService.deleteWorkout(
            id,
            userDetails.username
        )
    }
}