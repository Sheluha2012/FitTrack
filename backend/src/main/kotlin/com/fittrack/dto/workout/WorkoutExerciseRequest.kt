package com.fittrack.dto.workout

import jakarta.validation.constraints.DecimalMin
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotNull
import java.math.BigDecimal

data class WorkoutExerciseRequest(

    @field:NotNull(message = "Exercise ID is required")
    val exerciseId: Long?,

    @field:Min(value = 1, message = "Position must be at least 1")
    val position: Int = 1,

    @field:Min(value = 1, message = "Target sets must be at least 1")
    val targetSets: Int = 3,

    @field:Min(value = 1, message = "Minimum reps must be at least 1")
    val targetRepsMin: Int? = null,

    @field:Min(value = 1, message = "Maximum reps must be at least 1")
    val targetRepsMax: Int? = null,

    @field:DecimalMin(value = "0.0", message = "Weight cannot be negative")
    val targetWeightKg: BigDecimal? = null
)