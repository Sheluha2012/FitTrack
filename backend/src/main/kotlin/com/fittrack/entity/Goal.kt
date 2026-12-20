package com.fittrack.entity

import jakarta.persistence.*
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate

@Entity
@Table(name = "goals")
class Goal(

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    var user: User? = null,

    @Column(nullable = false, length = 150)
    var title: String = "",

    @Column(columnDefinition = "TEXT")
    var description: String? = null,

    @Column(name = "target_value", nullable = false, precision = 10, scale = 2)
    var targetValue: BigDecimal = BigDecimal.ZERO,

    @Column(name = "current_value", nullable = false, precision = 10, scale = 2)
    var currentValue: BigDecimal = BigDecimal.ZERO,

    @Column(nullable = false, length = 50)
    var unit: String = "",

    @Column(name = "due_date")
    var dueDate: LocalDate? = null,

    @Column(nullable = false)
    var completed: Boolean = false,

    @Column(name = "created_at", nullable = false, updatable = false)
    var createdAt: Instant = Instant.now()
)