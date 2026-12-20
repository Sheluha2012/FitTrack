package com.fittrack.dto.session

import jakarta.validation.constraints.DecimalMin
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotNull
import java.math.BigDecimal

data class CreateExerciseSetRequest(
    @field:NotNull(message = "Exercise ID is required")
    val exerciseId: Long?,

    @field:Min(value = 1, message = "Set number must be at least 1")
    val setNumber: Int,

    @field:Min(value = 0, message = "Reps cannot be negative")
    val reps: Int,

    @field:DecimalMin(value = "0.0", message = "Weight cannot be negative")
    val weightKg: BigDecimal? = null,

    val completed: Boolean = false
)