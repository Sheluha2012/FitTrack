package com.fittrack.service

import com.fittrack.dto.workout.WorkoutExerciseRequest
import com.fittrack.dto.workout.WorkoutExerciseResponse
import com.fittrack.dto.workout.WorkoutRequest
import com.fittrack.dto.workout.WorkoutResponse
import com.fittrack.entity.Workout
import com.fittrack.entity.WorkoutExercise
import com.fittrack.repository.ExerciseRepository
import com.fittrack.repository.UserRepository
import com.fittrack.repository.WorkoutExerciseRepository
import com.fittrack.repository.WorkoutRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException

@Service
class WorkoutService(
    private val workoutRepository: WorkoutRepository,
    private val workoutExerciseRepository: WorkoutExerciseRepository,
    private val exerciseRepository: ExerciseRepository,
    private val userRepository: UserRepository
) {

    @Transactional(readOnly = true)
    fun getAllWorkouts(email: String): List<WorkoutResponse> {
        val user = findUser(email)

        return workoutRepository.findByUserId(user.id!!)
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun getWorkoutById(id: Long, email: String): WorkoutResponse {
        val user = findUser(email)
        val workout = findWorkout(id)

        if (workout.user?.id != user.id) {
            throw notFound()
        }

        return workout.toResponse()
    }

    @Transactional
    fun createWorkout(
        request: WorkoutRequest,
        email: String
    ): WorkoutResponse {
        val user = findUser(email)

        validateExercises(request.exercises)

        val workout = workoutRepository.save(
            Workout(
                user = user,
                name = request.name.trim(),
                description = cleanDescription(request.description)
            )
        )

        val workoutExercises = request.exercises.map { item ->
            createWorkoutExercise(workout, item, user.id!!)
        }

        workoutExerciseRepository.saveAll(workoutExercises)

        return workout.toResponse()
    }

    @Transactional
    fun updateWorkout(
        id: Long,
        request: WorkoutRequest,
        email: String
    ): WorkoutResponse {
        val user = findUser(email)
        val workout = findWorkout(id)

        if (workout.user?.id != user.id) {
            throw notFound()
        }

        validateExercises(request.exercises)

        workout.name = request.name.trim()
        workout.description = cleanDescription(request.description)

        workoutRepository.save(workout)

        workoutExerciseRepository.deleteByWorkoutId(id)

        val workoutExercises = request.exercises.map { item ->
            createWorkoutExercise(workout, item, user.id!!)
        }

        workoutExerciseRepository.saveAll(workoutExercises)

        return workout.toResponse()
    }

    @Transactional
    fun deleteWorkout(id: Long, email: String) {
        val user = findUser(email)
        val workout = findWorkout(id)

        if (workout.user?.id != user.id) {
            throw notFound()
        }

        workoutExerciseRepository.deleteByWorkoutId(id)
        workoutRepository.delete(workout)
    }

    private fun validateExercises(
        exercises: List<WorkoutExerciseRequest>
    ) {
        val positions = exercises.map { it.position }

        if (positions.distinct().size != positions.size) {
            throw ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Exercise positions must be unique"
            )
        }

        exercises.forEach { item ->
            if (
                item.targetRepsMin != null &&
                item.targetRepsMax != null &&
                item.targetRepsMin > item.targetRepsMax
            ) {
                throw ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Minimum reps cannot exceed maximum reps"
                )
            }
        }
    }

    private fun createWorkoutExercise(
        workout: Workout,
        item: WorkoutExerciseRequest,
        userId: Long
    ): WorkoutExercise {
        val exerciseId = item.exerciseId
            ?: throw ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Exercise ID is required"
            )

        val exercise = exerciseRepository.findById(exerciseId)
            .orElseThrow { notFound() }

        if (!exercise.isPublic && exercise.user?.id != userId) {
            throw notFound()
        }

        return WorkoutExercise(
            workout = workout,
            exercise = exercise,
            position = item.position,
            targetSets = item.targetSets,
            targetRepsMin = item.targetRepsMin,
            targetRepsMax = item.targetRepsMax,
            targetWeightKg = item.targetWeightKg
        )
    }

    private fun findUser(email: String) =
        userRepository.findByEmail(email)
            ?: throw ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "User not found"
            )

    private fun findWorkout(id: Long) =
        workoutRepository.findById(id).orElseThrow {
            notFound()
        }

    private fun notFound() =
        ResponseStatusException(
            HttpStatus.NOT_FOUND,
            "Workout or exercise not found"
        )

    private fun cleanDescription(description: String?) =
        description?.trim()?.takeIf { it.isNotEmpty() }

    private fun Workout.toResponse(): WorkoutResponse {
        val items = workoutExerciseRepository
            .findByWorkoutIdOrderByPositionAsc(id!!)

        return WorkoutResponse(
            id = id!!,
            name = name,
            description = description,
            createdAt = createdAt,
            updatedAt = updatedAt,
            exercises = items.map { item ->
                val exercise = item.exercise!!

                WorkoutExerciseResponse(
                    id = item.id!!,
                    exerciseId = exercise.id!!,
                    exerciseName = exercise.name,
                    muscleGroup = exercise.muscleGroup,
                    position = item.position,
                    targetSets = item.targetSets,
                    targetRepsMin = item.targetRepsMin,
                    targetRepsMax = item.targetRepsMax,
                    targetWeightKg = item.targetWeightKg
                )
            }
        )
    }
}