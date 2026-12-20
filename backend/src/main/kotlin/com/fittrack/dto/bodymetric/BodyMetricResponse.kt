package com.fittrack.dto.bodymetric

import java.math.BigDecimal
import java.time.Instant

data class BodyMetricResponse(
    val id: Long,
    val weightKg: BigDecimal?,
    val heightCm: BigDecimal?,
    val measuredAt: Instant
)