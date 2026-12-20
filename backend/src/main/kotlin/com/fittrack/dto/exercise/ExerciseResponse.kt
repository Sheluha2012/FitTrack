package com.fittrack.dto.exercise

data class ExerciseResponse(
    val id: Long,
    val name: String,
    val description: String?,
    val muscleGroup: String,
    val equipment: String?,
    val isPublic: Boolean
)
