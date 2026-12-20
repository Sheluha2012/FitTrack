package com.fittrack.service

import com.fittrack.dto.exercise.ExerciseRequest
import com.fittrack.dto.exercise.ExerciseResponse
import com.fittrack.entity.Exercise
import com.fittrack.repository.ExerciseRepository
import com.fittrack.repository.UserRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException

@Service
class ExerciseService(
    private val exerciseRepository: ExerciseRepository,
    private val userRepository: UserRepository
) {

    @Transactional(readOnly = true)
    fun getAllExercises(email: String): List<ExerciseResponse> {
        val user = findUser(email)

        return exerciseRepository
            .findByIsPublicTrueOrUserId(user.id!!)
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun getExerciseById(id: Long, email: String): ExerciseResponse {
        val user = findUser(email)
        val exercise = findExercise(id)

        if (!exercise.isPublic && exercise.user?.id != user.id) {
            throw notFound()
        }

        return exercise.toResponse()
    }

    @Transactional
    fun createExercise(
        request: ExerciseRequest,
        email: String
    ): ExerciseResponse {
        val user = findUser(email)

        val exercise = Exercise(
            user = user,
            name = request.name.trim(),
            description = request.description?.trim()?.takeIf { it.isNotEmpty() },
            muscleGroup = request.muscleGroup.trim(),
            equipment = request.equipment?.trim()?.takeIf { it.isNotEmpty() },
            isPublic = false
        )

        return exerciseRepository.save(exercise).toResponse()
    }

    @Transactional
    fun updateExercise(
        id: Long,
        request: ExerciseRequest,
        email: String
    ): ExerciseResponse {
        val user = findUser(email)
        val exercise = findExercise(id)

        if (exercise.user?.id != user.id) {
            throw notFound()
        }

        exercise.name = request.name.trim()
        exercise.description = request.description
            ?.trim()
            ?.takeIf { it.isNotEmpty() }
        exercise.muscleGroup = request.muscleGroup.trim()
        exercise.equipment = request.equipment
            ?.trim()
            ?.takeIf { it.isNotEmpty() }

        return exerciseRepository.save(exercise).toResponse()
    }

    @Transactional
    fun deleteExercise(id: Long, email: String) {
        val user = findUser(email)
        val exercise = findExercise(id)

        if (exercise.user?.id != user.id) {
            throw notFound()
        }

        exerciseRepository.delete(exercise)
    }

    private fun findUser(email: String) =
        userRepository.findByEmail(email)
            ?: throw ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "User not found"
            )

    private fun findExercise(id: Long) =
        exerciseRepository.findById(id).orElseThrow {
            notFound()
        }

    private fun notFound() =
        ResponseStatusException(
            HttpStatus.NOT_FOUND,
            "Exercise not found"
        )

    private fun Exercise.toResponse() = ExerciseResponse(
        id = id!!,
        name = name,
        description = description,
        muscleGroup = muscleGroup,
        equipment = equipment,
        isPublic = isPublic
    )
}
