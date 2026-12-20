package com.fittrack.dto.session

import java.math.BigDecimal
import java.time.Instant

data class ExerciseSetResponse(
    val id: Long,
    val exerciseId: Long,
    val exerciseName: String,
    val muscleGroup: String,
    val setNumber: Int,
    val weightKg: BigDecimal?,
    val reps: Int,
    val completed: Boolean,
    val createdAt: Instant
)