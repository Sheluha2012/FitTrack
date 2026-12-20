package com.fittrack.repository

import com.fittrack.entity.Goal
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface GoalRepository : JpaRepository<Goal, Long> {

    fun findByUserId(userId: Long): List<Goal>

    fun findByUserIdAndCompleted(userId: Long, completed: Boolean): List<Goal>

    fun findByUserIdOrderByCreatedAtDesc(userId: Long): List<Goal>
}