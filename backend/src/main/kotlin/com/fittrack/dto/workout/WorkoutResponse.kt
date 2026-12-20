package com.fittrack.dto.workout

import java.math.BigDecimal
import java.time.Instant

data class WorkoutResponse(
    val id: Long,
    val name: String,
    val description: String?,
    val createdAt: Instant,
    val updatedAt: Instant,
    val exercises: List<WorkoutExerciseResponse>
)

data class WorkoutExerciseResponse(
    val id: Long,
    val exerciseId: Long,
    val exerciseName: String,
    val muscleGroup: String,
    val position: Int,
    val targetSets: Int,
    val targetRepsMin: Int?,
    val targetRepsMax: Int?,
    val targetWeightKg: BigDecimal?
)
