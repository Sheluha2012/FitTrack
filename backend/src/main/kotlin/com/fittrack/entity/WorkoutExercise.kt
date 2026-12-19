package com.fittrack.entity

import jakarta.persistence.*
import java.math.BigDecimal

@Entity
@Table(
    name = "workout_exercises",
    uniqueConstraints = [
        UniqueConstraint(
            name = "uq_workout_exercises_position",
            columnNames = ["workout_id", "position"]
        )
    ]
)
class WorkoutExercise(

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workout_id", nullable = false)
    var workout: Workout? = null,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercise_id", nullable = false)
    var exercise: Exercise? = null,

    @Column(name = "position", nullable = false)
    var position: Int = 0,

    @Column(name = "target_sets", nullable = false)
    var targetSets: Int = 3,

    @Column(name = "target_reps_min", nullable = false)
    var targetRepsMin: Int = 8,

    @Column(name = "target_reps_max", nullable = false)
    var targetRepsMax: Int = 12,

    @Column(name = "target_weight_kg", precision = 7, scale = 2)
    var targetWeightKg: BigDecimal? = null
)