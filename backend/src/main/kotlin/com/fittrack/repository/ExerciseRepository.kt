
package com.fittrack.repository

import com.fittrack.entity.Exercise
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface ExerciseRepository : JpaRepository<Exercise, Long> {

    fun findByNameContainingIgnoreCase(name: String): List<Exercise>

    fun findByMuscleGroupIgnoreCase(muscleGroup: String): List<Exercise>

    fun findByUserId(userId: Long): List<Exercise>

    fun findByIsPublicTrue(): List<Exercise>

    fun findByIsPublicTrueOrUserId(userId: Long): List<Exercise>
}
