package com.fittrack.repository

import com.fittrack.entity.BodyMetric
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface BodyMetricRepository : JpaRepository<BodyMetric, Long> {

    fun findByUserIdOrderByMeasuredAtDesc(userId: Long): List<BodyMetric>

    fun findFirstByUserIdOrderByMeasuredAtDesc(userId: Long): BodyMetric?
}