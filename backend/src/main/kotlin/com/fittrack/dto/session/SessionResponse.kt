package com.fittrack.dto.session

import java.time.Instant

data class SessionResponse(
    val id: Long,
    val workoutId: Long?,
    val workoutName: String?,
    val startedAt: Instant,
    val finishedAt: Instant?,
    val notes: String?,
    val sets: List<ExerciseSetResponse>
)