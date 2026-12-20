package com.fittrack.dto.exercise

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class ExerciseRequest(

    @field:NotBlank(message = "Exercise name is required")
    @field:Size(max = 150, message = "Name must not exceed 150 characters")
    val name: String,

    val description: String? = null,

    @field:NotBlank(message = "Muscle group is required")
    @field:Size(max = 50, message = "Muscle group must not exceed 50 characters")
    val muscleGroup: String,

    @field:Size(max = 50, message = "Equipment must not exceed 50 characters")
    val equipment: String? = null
)