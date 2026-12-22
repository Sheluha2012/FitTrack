package com.fittrack.service

import com.fittrack.dto.session.CreateExerciseSetRequest
import com.fittrack.dto.session.ExerciseSetResponse
import com.fittrack.dto.session.SessionResponse
import com.fittrack.dto.session.StartSessionRequest
import com.fittrack.dto.session.UpdateExerciseSetRequest
import com.fittrack.entity.ExerciseSet
import com.fittrack.entity.WorkoutSession
import com.fittrack.repository.ExerciseRepository
import com.fittrack.repository.ExerciseSetRepository
import com.fittrack.repository.UserRepository
import com.fittrack.repository.WorkoutExerciseRepository
import com.fittrack.repository.WorkoutRepository
import com.fittrack.repository.WorkoutSessionRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import java.math.BigDecimal
import java.time.Instant

@Service
class WorkoutSessionService(
    private val workoutSessionRepository: WorkoutSessionRepository,
    private val exerciseSetRepository: ExerciseSetRepository,
    private val userRepository: UserRepository,
    private val workoutRepository: WorkoutRepository,
    private val exerciseRepository: ExerciseRepository,
    private val workoutExerciseRepository: WorkoutExerciseRepository
) {

    @Transactional
    fun startSession(
        request: StartSessionRequest,
        email: String
    ): SessionResponse {
        val user = userRepository.findByEmail(email)
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "User not found")

        if (workoutSessionRepository.findByUserIdAndFinishedAtIsNull(user.id!!) != null) {
            throw ResponseStatusException(
                HttpStatus.CONFLICT,
                "You already have an active workout session"
            )
        }

        val workout = request.workoutId?.let { workoutId ->
            val foundWorkout = workoutRepository.findById(workoutId)
                .orElseThrow {
                    ResponseStatusException(HttpStatus.NOT_FOUND, "Workout not found")
                }

            if (foundWorkout.user?.id != user.id) {
                throw ResponseStatusException(HttpStatus.NOT_FOUND, "Workout not found")
            }

            foundWorkout
        }

        val session = WorkoutSession(
            user = user,
            workout = workout,
            startedAt = Instant.now(),
            notes = request.notes?.trim()?.takeIf { it.isNotEmpty() }
        )

        return workoutSessionRepository.save(session).toResponse()
    }

    @Transactional(readOnly = true)
    fun getAllSessions(email: String): List<SessionResponse> {
        val user = userRepository.findByEmail(email)
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "User not found")

        return workoutSessionRepository
            .findByUserIdOrderByStartedAtDesc(user.id!!)
            .map { it.toResponse() }
    }

    @Transactional(readOnly = true)
    fun getSessionById(sessionId: Long, email: String): SessionResponse {
        return findSession(sessionId, email).toResponse()
    }

    @Transactional
    fun addSet(
        sessionId: Long,
        request: CreateExerciseSetRequest,
        email: String
    ): ExerciseSetResponse {
        val session = findSession(sessionId, email)
        ensureSessionActive(session)

        val exerciseId = request.exerciseId
            ?: throw ResponseStatusException(HttpStatus.BAD_REQUEST, "Exercise ID is required")

        val exercise = exerciseRepository.findById(exerciseId)
            .orElseThrow {
                ResponseStatusException(HttpStatus.NOT_FOUND, "Exercise not found")
            }

        val userId = session.user!!.id!!

        if (exercise.user?.id != userId && !exercise.isPublic) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Exercise not found")
        }

        // Если сессия создана по плану, разрешаем только упражнения из этого плана.
        session.workout?.let { workout ->
            val workoutExercises =
                workoutExerciseRepository.findByWorkoutIdOrderByPositionAsc(workout.id!!)

            val exerciseBelongsToWorkout =
                workoutExercises.any { it.exercise?.id == exercise.id }

            if (!exerciseBelongsToWorkout) {
                throw ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Exercise does not belong to this workout"
                )
            }
        }

        val existingSets = exerciseSetRepository.findBySessionIdOrderBySetNumberAsc(sessionId)

        if (existingSets.any {
                it.exercise?.id == exerciseId && it.setNumber == request.setNumber
            }) {
            throw ResponseStatusException(
                HttpStatus.CONFLICT,
                "This set number already exists for the exercise"
            )
        }

        val set = ExerciseSet(
            session = session,
            exercise = exercise,
            setNumber = request.setNumber,
            reps = request.reps,
            weightKg = request.weightKg ?: BigDecimal.ZERO,
            completed = request.completed
        )

        return exerciseSetRepository.save(set).toResponse()
    }

    @Transactional
    fun updateSet(
        sessionId: Long,
        setId: Long,
        request: UpdateExerciseSetRequest,
        email: String
    ): ExerciseSetResponse {
        val session = findSession(sessionId, email)
        ensureSessionActive(session)

        val set = exerciseSetRepository.findById(setId)
            .orElseThrow {
                ResponseStatusException(HttpStatus.NOT_FOUND, "Exercise set not found")
            }

        if (set.session?.id != session.id) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Exercise set not found")
        }

        val exerciseId = set.exercise!!.id!!

        val existingSets = exerciseSetRepository.findBySessionIdOrderBySetNumberAsc(sessionId)

        if (existingSets.any {
                it.id != setId &&
                        it.exercise?.id == exerciseId &&
                        it.setNumber == request.setNumber
            }) {
            throw ResponseStatusException(
                HttpStatus.CONFLICT,
                "This set number already exists for the exercise"
            )
        }

        set.setNumber = request.setNumber
        set.reps = request.reps
        set.weightKg = request.weightKg ?: BigDecimal.ZERO
        set.completed = request.completed

        return exerciseSetRepository.save(set).toResponse()
    }

    @Transactional
    fun deleteSet(
        sessionId: Long,
        setId: Long,
        email: String
    ) {
        val session = findSession(sessionId, email)
        ensureSessionActive(session)

        val set = exerciseSetRepository.findById(setId)
            .orElseThrow {
                ResponseStatusException(HttpStatus.NOT_FOUND, "Exercise set not found")
            }

        if (set.session?.id != session.id) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Exercise set not found")
        }

        exerciseSetRepository.delete(set)
    }

    @Transactional
    fun finishSession(sessionId: Long, email: String): SessionResponse {
        val session = findSession(sessionId, email)
        ensureSessionActive(session)

        session.finishedAt = Instant.now()

        return workoutSessionRepository.save(session).toResponse()
    }

    private fun findSession(sessionId: Long, email: String): WorkoutSession {
        val session = workoutSessionRepository.findById(sessionId)
            .orElseThrow {
                ResponseStatusException(HttpStatus.NOT_FOUND, "Workout session not found")
            }

        if (session.user?.email != email) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Workout session not found")
        }

        return session
    }

    private fun ensureSessionActive(session: WorkoutSession) {
        if (session.finishedAt != null) {
            throw ResponseStatusException(
                HttpStatus.CONFLICT,
                "Workout session is already finished"
            )
        }
    }

    private fun WorkoutSession.toResponse(): SessionResponse {
        val sessionSets = exerciseSetRepository
            .findBySessionIdOrderBySetNumberAsc(id!!)

        return SessionResponse(
            id = id!!,
            workoutId = workout?.id,
            workoutName = workout?.name,
            startedAt = startedAt,
            finishedAt = finishedAt,
            notes = notes,
            sets = sessionSets.map { it.toResponse() }
        )
    }

    private fun ExerciseSet.toResponse(): ExerciseSetResponse {
        val exerciseEntity = exercise!!

        return ExerciseSetResponse(
            id = id!!,
            exerciseId = exerciseEntity.id!!,
            exerciseName = exerciseEntity.name,
            muscleGroup = exerciseEntity.muscleGroup,
            setNumber = setNumber,
            weightKg = weightKg,
            reps = reps,
            completed = completed,
            createdAt = createdAt
        )
    }
}