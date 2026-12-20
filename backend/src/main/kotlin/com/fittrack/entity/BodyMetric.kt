package com.fittrack.entity

import jakarta.persistence.*
import java.math.BigDecimal
import java.time.Instant

@Entity
@Table(name = "body_metrics")
class BodyMetric(

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    var user: User? = null,

    @Column(name = "weight_kg", precision = 7, scale = 2)
    var weightKg: BigDecimal? = null,

    @Column(name = "height_cm", precision = 6, scale = 2)
    var heightCm: BigDecimal? = null,

    @Column(name = "measured_at", nullable = false)
    var measuredAt: Instant = Instant.now()
)