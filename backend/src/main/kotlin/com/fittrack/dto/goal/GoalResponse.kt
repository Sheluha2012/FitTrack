package com.fittrack.dto.goal

import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate

data class GoalResponse(
    val id: Long,
    val title: String,
    val description: String?,
    val targetValue: BigDecimal,
    val currentValue: BigDecimal,
    val unit: String,
    val dueDate: LocalDate?,
    val completed: Boolean,
    val createdAt: Instant
)