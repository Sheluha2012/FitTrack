package com.fittrack.controller

import com.fittrack.dto.goal.GoalRequest
import com.fittrack.dto.goal.GoalResponse
import com.fittrack.dto.goal.UpdateGoalRequest
import com.fittrack.service.GoalService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/goals")
class GoalController(
    private val goalService: GoalService
) {

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun createGoal(
        @Valid @RequestBody request: GoalRequest,
        @AuthenticationPrincipal userDetails: UserDetails
    ): GoalResponse {
        return goalService.createGoal(request, userDetails.username)
    }

    @GetMapping
    fun getAllGoals(
        @AuthenticationPrincipal userDetails: UserDetails
    ): List<GoalResponse> {
        return goalService.getAllGoals(userDetails.username)
    }

    @GetMapping("/{id}")
    fun getGoalById(
        @PathVariable id: Long,
        @AuthenticationPrincipal userDetails: UserDetails
    ): GoalResponse {
        return goalService.getGoalById(id, userDetails.username)
    }

    @PutMapping("/{id}")
    fun updateGoal(
        @PathVariable id: Long,
        @Valid @RequestBody request: UpdateGoalRequest,
        @AuthenticationPrincipal userDetails: UserDetails
    ): GoalResponse {
        return goalService.updateGoal(id, request, userDetails.username)
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteGoal(
        @PathVariable id: Long,
        @AuthenticationPrincipal userDetails: UserDetails
    ) {
        goalService.deleteGoal(id, userDetails.username)
    }
}