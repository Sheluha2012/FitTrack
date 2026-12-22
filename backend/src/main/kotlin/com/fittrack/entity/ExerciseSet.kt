package com.fittrack.entity

import jakarta.persistence.*
import java.math.BigDecimal
import java.time.Instant

@Entity
@Table(name = "exercise_sets")
class ExerciseSet(

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    var session: WorkoutSession? = null,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercise_id", nullable = false)
    var exercise: Exercise? = null,

    @Column(name = "set_number", nullable = false)
    var setNumber: Int = 1,

    @Column(name = "weight_kg", nullable = false, precision = 7, scale = 2)
    var weightKg: BigDecimal = BigDecimal.ZERO,

    @Column(nullable = false)
    var reps: Int = 0,

    @Column(nullable = false)
    var completed: Boolean = false,

    @Column(name = "created_at", nullable = false, updatable = false)
    var createdAt: Instant = Instant.now()
)