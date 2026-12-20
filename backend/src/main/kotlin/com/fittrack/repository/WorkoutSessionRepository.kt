package com.fittrack.repository

import com.fittrack.entity.WorkoutSession
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface WorkoutSessionRepository : JpaRepository<WorkoutSession, Long> {

    fun findByUserIdOrderByStartedAtDesc(userId: Long): List<WorkoutSession>

    fun findByUserIdAndFinishedAtIsNull(userId: Long): WorkoutSession?
}