package com.fittrack.repository

import com.fittrack.entity.WorkoutExercise
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository

@Repository
interface WorkoutExerciseRepository : JpaRepository<WorkoutExercise, Long> {

    fun findByWorkoutIdOrderByPositionAsc(
        workoutId: Long
    ): List<WorkoutExercise>

    @Modifying
    @Query("DELETE FROM WorkoutExercise we WHERE we.workout.id = :workoutId")
    fun deleteByWorkoutId(@Param("workoutId") workoutId: Long)
}