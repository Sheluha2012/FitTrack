package com.fittrack.dto.session

data class StartSessionRequest(
    val workoutId: Long? = null,
    val notes: String? = null
)