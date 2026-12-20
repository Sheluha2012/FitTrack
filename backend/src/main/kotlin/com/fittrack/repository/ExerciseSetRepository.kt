package com.fittrack.repository

import com.fittrack.entity.ExerciseSet
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface ExerciseSetRepository : JpaRepository<ExerciseSet, Long> {

    fun findBySessionIdOrderBySetNumberAsc(sessionId: Long): List<ExerciseSet>

    fun findByExerciseId(exerciseId: Long): List<ExerciseSet>
}