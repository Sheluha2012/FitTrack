package com.fittrack.service

import com.fittrack.dto.goal.GoalRequest
import com.fittrack.dto.goal.GoalResponse
import com.fittrack.dto.goal.UpdateGoalRequest
import com.fittrack.entity.Goal
import com.fittrack.repository.GoalRepository
import com.fittrack.repository.UserRepository
import jakarta.transaction.Transactional
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.web.server.ResponseStatusException

@Service
@Transactional
class GoalService(
    private val goalRepository: GoalRepository,
    private val userRepository: UserRepository
) {

    fun createGoal(request: GoalRequest, email: String): GoalResponse {
        val user = userRepository.findByEmail(email)
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "User not found")

        validateProgress(request.currentValue, request.targetValue)

        val goal = Goal(
            user = user,
            title = request.title,
            description = request.description,
            targetValue = request.targetValue,
            currentValue = request.currentValue,
            unit = request.unit,
            dueDate = request.dueDate,
            completed = request.currentValue >= request.targetValue
        )

        return goalRepository.save(goal).toResponse()
    }

    fun getAllGoals(email: String): List<GoalResponse> {
        val user = getUser(email)

        return goalRepository.findByUserIdOrderByCreatedAtDesc(user.id!!)
            .map { it.toResponse() }
    }

    fun getGoalById(goalId: Long, email: String): GoalResponse {
        return findGoal(goalId, email).toResponse()
    }

    fun updateGoal(
        goalId: Long,
        request: UpdateGoalRequest,
        email: String
    ): GoalResponse {
        val goal = findGoal(goalId, email)

        validateProgress(request.currentValue, request.targetValue)

        goal.title = request.title
        goal.description = request.description
        goal.targetValue = request.targetValue
        goal.currentValue = request.currentValue
        goal.unit = request.unit
        goal.dueDate = request.dueDate
        goal.completed = request.currentValue >= request.targetValue

        return goalRepository.save(goal).toResponse()
    }

    fun deleteGoal(goalId: Long, email: String) {
        val goal = findGoal(goalId, email)
        goalRepository.delete(goal)
    }

    private fun getUser(email: String) =
        userRepository.findByEmail(email)
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "User not found")

    private fun findGoal(goalId: Long, email: String): Goal {
        val goal = goalRepository.findById(goalId)
            .orElseThrow {
                ResponseStatusException(HttpStatus.NOT_FOUND, "Goal not found")
            }

        if (goal.user?.email != email) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Goal not found")
        }

        return goal
    }

    private fun validateProgress(current: java.math.BigDecimal, target: java.math.BigDecimal) {
        if (current > target) {
            throw ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Current value cannot exceed target value"
            )
        }
    }

    private fun Goal.toResponse() = GoalResponse(
        id = id!!,
        title = title,
        description = description,
        targetValue = targetValue,
        currentValue = currentValue,
        unit = unit,
        dueDate = dueDate,
        completed = completed,
        createdAt = createdAt
    )
}