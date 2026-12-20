package com.fittrack.dto.bodymetric

import jakarta.validation.constraints.DecimalMax
import jakarta.validation.constraints.DecimalMin
import java.math.BigDecimal

data class BodyMetricRequest(

    @field:DecimalMin(value = "0.1", message = "Weight must be greater than zero")
    @field:DecimalMax(value = "500.0", message = "Weight must not exceed 500 kg")
    val weightKg: BigDecimal? = null,

    @field:DecimalMin(value = "30.0", message = "Height must be at least 30 cm")
    @field:DecimalMax(value = "300.0", message = "Height must not exceed 300 cm")
    val heightCm: BigDecimal? = null
)