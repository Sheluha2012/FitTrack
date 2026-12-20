package com.fittrack.repository

import com.fittrack.entity.Workout
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface WorkoutRepository : JpaRepository<Workout, Long> {

    fun findByUserId(userId: Long): List<Workout>

    fun findByUserIdAndNameContainingIgnoreCase(
        userId: Long,
        name: String
    ): List<Workout>
}