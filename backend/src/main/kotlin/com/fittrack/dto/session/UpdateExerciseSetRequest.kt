package com.fittrack.dto.session

import jakarta.validation.constraints.DecimalMin
import jakarta.validation.constraints.Min
import java.math.BigDecimal

data class UpdateExerciseSetRequest(
    @field:Min(value = 1, message = "Set number must be at least 1")
    val setNumber: Int,

    @field:Min(value = 0, message = "Reps cannot be negative")
    val reps: Int,

    @field:DecimalMin(value = "0.0", message = "Weight cannot be negative")
    val weightKg: BigDecimal? = null,

    val completed: Boolean
)