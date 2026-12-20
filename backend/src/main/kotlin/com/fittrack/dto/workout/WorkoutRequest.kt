package com.fittrack.dto.workout

import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class WorkoutRequest(

    @field:NotBlank(message = "Workout name is required")
    @field:Size(max = 150, message = "Name must not exceed 150 characters")
    val name: String,

    val description: String? = null,

    @field:Valid
    val exercises: List<WorkoutExerciseRequest> = emptyList()
)