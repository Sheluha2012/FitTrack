package com.fittrack.dto.goal

import jakarta.validation.constraints.DecimalMin
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.math.BigDecimal
import java.time.LocalDate

data class GoalRequest(
    @field:NotBlank(message = "Title is required")
    @field:Size(max = 150)
    val title: String,

    val description: String? = null,

    @field:DecimalMin(value = "0.01", message = "Target value must be greater than zero")
    val targetValue: BigDecimal,

    @field:DecimalMin(value = "0.0", message = "Current value cannot be negative")
    val currentValue: BigDecimal = BigDecimal.ZERO,

    @field:NotBlank(message = "Unit is required")
    @field:Size(max = 50)
    val unit: String,

    val dueDate: LocalDate? = null
)