import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Check,
  CheckCircle2,
  Clock,
  Dumbbell,
  History,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Timer,
  Trash2,
  X,
} from 'lucide-react'

import AppLayout from '../components/AppLayout'
import { getWorkouts } from '../api/workouts'
import type { WorkoutResponse } from '../api/workouts'
import { useConfirm } from '../context/ConfirmContext'

import {
  addExerciseSet,
  deleteExerciseSet,
  finishSession,
  getSessions,
  startSession,
  updateExerciseSet,
} from '../api/sessions'

import type { ExerciseSetResponse, SessionResponse } from '../api/sessions'

interface SetForm {
  exerciseId: number
  setNumber: number
  reps: number
  weightKg: string
  completed: boolean
}

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: { data?: { message?: string; error?: string } }
      }
    ).response

    return (
      response?.data?.message ||
      response?.data?.error ||
      'Не удалось выполнить запрос'
    )
  }

  return 'Произошла непредвиденная ошибка'
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 1,
  }).format(value)
}

function formatElapsedClock(startedAt: string, nowMs: number): string {
  const diffSec = Math.max(
    0,
    Math.floor((nowMs - new Date(startedAt).getTime()) / 1000),
  )
  const hours = Math.floor(diffSec / 3600)
  const mins = Math.floor((diffSec % 3600) / 60)
  const secs = diffSec % 60

  const mm = String(mins).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`
  }
  return `${mm}:${ss}`
}

function formatRestClock(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function formatDuration(startedAt: string, finishedAt: string | null): string {
  if (!finishedAt) return 'Идёт сейчас'
  const diffMs = Math.max(
    0,
    new Date(finishedAt).getTime() - new Date(startedAt).getTime(),
  )
  const totalMinutes = Math.round(diffMs / 60000)
  if (totalMinutes < 1) return '< 1 мин'
  const hours = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60
  if (hours === 0) return `${mins} мин`
  if (mins === 0) return `${hours} ч`
  return `${hours} ч ${mins} мин`
}

function SessionsPage() {
  const [searchParams] = useSearchParams()
  const requestedWorkoutId = searchParams.get('workoutId')

  const [workouts, setWorkouts] = useState<WorkoutResponse[]>([])
  const [sessions, setSessions] = useState<SessionResponse[]>([])
  const [selectedWorkoutId, setSelectedWorkoutId] = useState('')
  const [activeSession, setActiveSession] = useState<SessionResponse | null>(
    null,
  )

  const [selectedExerciseId, setSelectedExerciseId] = useState('')
  const [reps, setReps] = useState('10')
  const [weightKg, setWeightKg] = useState('')
  const [completed, setCompleted] = useState(true)
  const [expandedSessionId, setExpandedSessionId] = useState<number | null>(
    null,
  )

  const [editingSetId, setEditingSetId] = useState<number | null>(null)
  const [editingForm, setEditingForm] = useState<SetForm | null>(null)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [nowMs, setNowMs] = useState(() => Date.now())

  const [restDuration, setRestDuration] = useState(90)
  const [restLeft, setRestLeft] = useState(0)
  const [restRunning, setRestRunning] = useState(false)
  const [restDone, setRestDone] = useState(false)
  const [autoRest, setAutoRest] = useState(true)

  const activeWorkout = useMemo(() => {
    if (activeSession?.workoutId) {
      return workouts.find((w) => w.id === activeSession.workoutId) ?? null
    }
    return (
      workouts.find((workout) => workout.id === Number(selectedWorkoutId)) ??
      null
    )
  }, [workouts, activeSession, selectedWorkoutId])

  const selectedWorkout = useMemo(
    () => workouts.find((workout) => workout.id === Number(selectedWorkoutId)),
    [workouts, selectedWorkoutId],
  )

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [workoutData, sessionData] = await Promise.all([
        getWorkouts(),
        getSessions(),
      ])

      setWorkouts(workoutData)
      setSessions(sessionData)

      const active = sessionData.find((session) => session.finishedAt === null)
      setActiveSession(active ?? null)

      if (active?.workoutId) {
        setSelectedWorkoutId(String(active.workoutId))
      } else if (
        requestedWorkoutId &&
        workoutData.some((workout) => String(workout.id) === requestedWorkoutId)
      ) {
        setSelectedWorkoutId(requestedWorkoutId)
      } else if (workoutData.length > 0) {
        setSelectedWorkoutId(String(workoutData[0].id))
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  useEffect(() => {
    if (
      !activeSession &&
      requestedWorkoutId &&
      workouts.some((workout) => String(workout.id) === requestedWorkoutId)
    ) {
      setSelectedWorkoutId(requestedWorkoutId)
    }
  }, [requestedWorkoutId, workouts, activeSession])

  useEffect(() => {
    if (!activeSession) return
    setNowMs(Date.now())
    const id = window.setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => window.clearInterval(id)
  }, [activeSession])

  useEffect(() => {
    if (!restRunning) return
    const id = window.setInterval(() => {
      setRestLeft((prev) => {
        if (prev <= 1) {
          setRestRunning(false)
          setRestDone(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [restRunning])

  useEffect(() => {
    if (!success) return
    const id = window.setTimeout(() => setSuccess(''), 3200)
    return () => window.clearTimeout(id)
  }, [success])

  function startRestTimer(seconds: number) {
    setRestDuration(seconds)
    setRestLeft(seconds)
    setRestDone(false)
    setRestRunning(true)
  }

  function resetRestTimer() {
    setRestRunning(false)
    setRestLeft(0)
    setRestDone(false)
  }

  function selectExerciseWithDefaults(exerciseIdValue: string) {
    setSelectedExerciseId(exerciseIdValue)
    const ex = activeWorkout?.exercises.find(
      (item) => String(item.exerciseId) === exerciseIdValue,
    )
    if (ex) {
      if (ex.targetRepsMin !== null) {
        setReps(String(ex.targetRepsMin))
      }
      setWeightKg(ex.targetWeightKg !== null ? String(ex.targetWeightKg) : '')
    }
  }

  function syncSessionInList(updated: SessionResponse) {
    setSessions((current) => {
      const exists = current.some((s) => s.id === updated.id)
      if (!exists) return [updated, ...current]
      return current.map((s) => (s.id === updated.id ? updated : s))
    })
  }

  async function handleStartSession() {
    if (!selectedWorkoutId) {
      setError('Сначала выберите план тренировки')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      const session = await startSession({
        workoutId: Number(selectedWorkoutId),
        notes: null,
      })

      setActiveSession(session)
      syncSessionInList(session)
      resetRestTimer()
      setSuccess('Тренировка начата!')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAddSet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!activeSession || !selectedExerciseId) {
      setError('Выберите упражнение')
      return
    }

    const repsValue = Number(reps)
    const weightValue = weightKg.trim() === '' ? null : Number(weightKg)

    if (!Number.isInteger(repsValue) || repsValue < 0) {
      setError('Количество повторений должно быть целым числом не меньше 0')
      return
    }

    if (
      weightValue !== null &&
      (!Number.isFinite(weightValue) || weightValue < 0)
    ) {
      setError('Вес должен быть неотрицательным числом')
      return
    }

    const exerciseSets = activeSession.sets.filter(
      (set) => set.exerciseId === Number(selectedExerciseId),
    )

    const nextSetNumber =
      exerciseSets.length > 0
        ? Math.max(...exerciseSets.map((set) => set.setNumber)) + 1
        : 1

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      const updated = await addExerciseSet(activeSession.id, {
        exerciseId: Number(selectedExerciseId),
        setNumber: nextSetNumber,
        reps: repsValue,
        weightKg: weightValue,
        completed,
      })

      setActiveSession(updated)
      syncSessionInList(updated)
      setSuccess('Подход добавлен')

      if (autoRest && completed) {
        startRestTimer(restDuration)
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggleSetCompleted(set: ExerciseSetResponse) {
    if (!activeSession) return

    const previous = activeSession
    const nextCompleted = !set.completed

    const optimistic: SessionResponse = {
      ...activeSession,
      sets: activeSession.sets.map((item) =>
        item.id === set.id ? { ...item, completed: nextCompleted } : item,
      ),
    }

    setActiveSession(optimistic)
    syncSessionInList(optimistic)
    setError('')

    try {
      const updated = await updateExerciseSet(activeSession.id, set.id, {
        setNumber: set.setNumber,
        reps: set.reps,
        weightKg: set.weightKg,
        completed: nextCompleted,
      })
      setActiveSession(updated)
      syncSessionInList(updated)
    } catch (err) {
      setActiveSession(previous)
      syncSessionInList(previous)
      setError(getErrorMessage(err))
    }
  }

  function beginEdit(
    setId: number,
    set: {
      exerciseId: number
      setNumber: number
      reps: number
      weightKg: number | null
      completed: boolean
    },
  ) {
    setEditingSetId(setId)
    setEditingForm({
      exerciseId: set.exerciseId,
      setNumber: set.setNumber,
      reps: set.reps,
      weightKg: set.weightKg === null ? '' : String(set.weightKg),
      completed: set.completed,
    })
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!activeSession || !editingSetId || !editingForm) return

    if (
      !Number.isInteger(editingForm.setNumber) ||
      editingForm.setNumber < 1 ||
      !Number.isInteger(editingForm.reps) ||
      editingForm.reps < 0
    ) {
      setError('Проверьте номер подхода и количество повторений')
      return
    }

    const weight =
      editingForm.weightKg.trim() === ''
        ? null
        : Number(editingForm.weightKg)

    if (weight !== null && (!Number.isFinite(weight) || weight < 0)) {
      setError('Вес должен быть неотрицательным числом')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const updated = await updateExerciseSet(activeSession.id, editingSetId, {
        setNumber: editingForm.setNumber,
        reps: editingForm.reps,
        weightKg: weight,
        completed: editingForm.completed,
      })

      setActiveSession(updated)
      syncSessionInList(updated)
      setEditingSetId(null)
      setEditingForm(null)
      setSuccess('Подход обновлён')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const confirm = useConfirm()

  async function handleDeleteSet(setId: number) {
    if (!activeSession) return
    const confirmed = await confirm({
      title: 'Удалить подход?',
      message: 'Запись об этом подходе будет удалена из текущей тренировки.',
      confirmText: 'Удалить',
      tone: 'danger',
    })
    if (!confirmed) return

    setSubmitting(true)
    setError('')

    try {
      const updated = await deleteExerciseSet(activeSession.id, setId)
      setActiveSession(updated)
      syncSessionInList(updated)
      setSuccess('Подход удалён')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleFinishSession() {
    if (!activeSession) return

    if (!activeSession) return
    const confirmed = await confirm({
      title: 'Завершить тренировку?',
      message: 'Тренировка будет сохранена в историю и завершена.',
      confirmText: 'Завершить',
      tone: 'teal',
    })
    if (!confirmed) return

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      const finished = await finishSession(activeSession.id)
      setActiveSession(null)
      syncSessionInList(finished)
      resetRestTimer()
      setSuccess('Тренировка завершена и сохранена в истории')
      setEditingSetId(null)
      setEditingForm(null)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const exercises = useMemo(
    () =>
      (activeWorkout?.exercises ?? [])
        .slice()
        .sort((a, b) => a.position - b.position),
    [activeWorkout],
  )

  const groupedSets = activeSession
    ? activeSession.sets.reduce<Record<string, ExerciseSetResponse[]>>(
        (groups, set) => {
          const key = String(set.exerciseId)
          if (!groups[key]) groups[key] = []
          groups[key].push(set)
          return groups
        },
        {},
      )
    : {}

  const totalTargetSets = useMemo(
    () => exercises.reduce((sum, ex) => sum + ex.targetSets, 0),
    [exercises],
  )

  const completedSetsCount = activeSession
    ? activeSession.sets.filter((s) => s.completed).length
    : 0

  const sessionVolume = activeSession
    ? activeSession.sets
        .filter((s) => s.completed)
        .reduce((sum, s) => sum + (s.weightKg ?? 0) * s.reps, 0)
    : 0

  const sessionProgressPct =
    totalTargetSets > 0
      ? Math.min(100, Math.round((completedSetsCount / totalTargetSets) * 100))
      : 0

  const restProgressPct =
    restDuration > 0 && restLeft > 0
      ? Math.round((restLeft / restDuration) * 100)
      : 0

  const finishedSessions = useMemo(
    () =>
      sessions
        .filter((session) => session.finishedAt !== null)
        .sort(
          (a, b) =>
            new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
        ),
    [sessions],
  )

  return (
    <AppLayout title="Активная тренировка">
      <div className="sessions-page">
        <p className="sessions-subtitle">
          Записывайте подходы в реальном времени и отмечайте выполнение в один
          клик.
        </p>

        {error && (
          <div className="sessions-alert sessions-alert-error">
            {error}
            <button type="button" onClick={() => setError('')}>
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="sessions-alert sessions-alert-success">
            {success}
            <button type="button" onClick={() => setSuccess('')}>
              <X size={16} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="sessions-panel">Загрузка...</div>
        ) : (
          <div className="sessions-content-grid">
            {/* левая колонка: активная тренировка */}
            <div className="sessions-main-column">
              {!activeSession ? (
                <section className="sessions-panel">
                  <div className="sessions-section-title">
                    <Play size={18} />
                    <h2>Начать тренировку</h2>
                  </div>

                  {workouts.length === 0 ? (
                    <p className="sessions-empty">
                      У вас пока нет планов тренировок. Сначала создайте план в
                      разделе «Тренировки».
                    </p>
                  ) : (
                    <div className="sessions-start-row">
                      <select
                        value={selectedWorkoutId}
                        onChange={(event) =>
                          setSelectedWorkoutId(event.target.value)
                        }
                      >
                        {workouts.map((workout) => (
                          <option key={workout.id} value={workout.id}>
                            {workout.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className="sessions-primary-button"
                        onClick={handleStartSession}
                        disabled={submitting}
                      >
                        <Play size={16} />
                        Начать
                      </button>
                    </div>
                  )}

                  {selectedWorkout && (
                    <div className="sessions-plan-preview">
                      <h3>{selectedWorkout.name}</h3>
                      {selectedWorkout.exercises.length === 0 ? (
                        <p className="sessions-empty">
                          В этом плане пока нет упражнений.
                        </p>
                      ) : (
                        selectedWorkout.exercises
                          .slice()
                          .sort((a, b) => a.position - b.position)
                          .map((exercise) => (
                            <div
                              className="sessions-preview-exercise"
                              key={exercise.id}
                            >
                              <span>{exercise.exerciseName}</span>
                              <span>
                                {exercise.targetSets} подх.
                                {exercise.targetRepsMin !== null
                                  ? ` · ${exercise.targetRepsMin}`
                                  : ''}
                                {exercise.targetRepsMax !== null &&
                                exercise.targetRepsMax !==
                                  exercise.targetRepsMin
                                  ? `–${exercise.targetRepsMax}`
                                  : ''}
                                {exercise.targetWeightKg !== null &&
                                exercise.targetWeightKg > 0
                                  ? ` · ${exercise.targetWeightKg} кг`
                                  : ''}
                              </span>
                            </div>
                          ))
                      )}
                    </div>
                  )}
                </section>
              ) : (
                <section className="sessions-panel sessions-active-panel">
                  <div className="sessions-active-header">
                    <div>
                      <span className="sessions-live-label">
                        <span /> ИДЁТ ТРЕНИРОВКА
                      </span>
                      <h2>
                        {activeSession.workoutName || 'Свободная тренировка'}
                      </h2>
                      <p>
                        <Clock size={14} />
                        Начата: {formatDate(activeSession.startedAt)}
                      </p>
                    </div>

                    <div className="sessions-header-right">
                      <div
                        className="sessions-live-clock"
                        title="Прошло времени"
                      >
                        <Timer size={16} />
                        <span>
                          {formatElapsedClock(activeSession.startedAt, nowMs)}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="sessions-finish-button"
                        onClick={handleFinishSession}
                        disabled={submitting}
                      >
                        <CheckCircle2 size={16} />
                        Завершить
                      </button>
                    </div>
                  </div>

                  {/* статистика и прогресс-бар тренировки */}
                  <div className="sessions-stats">
                    <div>
                      <strong>
                        {completedSetsCount}
                        {totalTargetSets > 0 ? ` / ${totalTargetSets}` : ''}
                      </strong>
                      <span>Выполнено подходов</span>
                    </div>
                    <div>
                      <strong>{activeSession.sets.length}</strong>
                      <span>Всего записано</span>
                    </div>
                    <div>
                      <strong>{formatNumber(sessionVolume)} кг</strong>
                      <span>Объём сессии</span>
                    </div>
                  </div>

                  {totalTargetSets > 0 && (
                    <div className="sessions-overall-progress">
                      <div className="sessions-overall-progress-top">
                        <span>Прогресс по плану</span>
                        <strong>{sessionProgressPct}%</strong>
                      </div>
                      <div className="sessions-progress-track">
                        <div
                          className="sessions-progress-fill"
                          style={{ width: `${sessionProgressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* таймер отдыха между подходами */}
                  <div
                    className={`sessions-rest-bar${
                      restDone ? ' is-done' : ''
                    }`}
                  >
                    <div className="sessions-rest-top">
                      <div className="sessions-rest-title">
                        <Timer size={16} />
                        <span>
                          {restDone
                            ? 'Отдых окончен — можно к подходу'
                            : restLeft > 0
                              ? 'Таймер отдыха'
                              : 'Отдых между подходами'}
                        </span>
                      </div>

                      <div className="sessions-rest-controls">
                        {restLeft > 0 && (
                          <strong className="sessions-rest-clock">
                            {formatRestClock(restLeft)}
                          </strong>
                        )}

                        {[60, 90, 120].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            className={`sessions-rest-preset${
                              restDuration === sec && restLeft > 0
                                ? ' active'
                                : ''
                            }`}
                            onClick={() => startRestTimer(sec)}
                          >
                            {sec}с
                          </button>
                        ))}

                        {restLeft > 0 && (
                          <>
                            <button
                              type="button"
                              className="sessions-rest-icon-btn"
                              onClick={() => setRestRunning((v) => !v)}
                              title={restRunning ? 'Пауза' : 'Продолжить'}
                            >
                              {restRunning ? (
                                <Pause size={14} />
                              ) : (
                                <Play size={14} />
                              )}
                            </button>
                            <button
                              type="button"
                              className="sessions-rest-icon-btn"
                              onClick={resetRestTimer}
                              title="Сбросить таймер"
                            >
                              <RotateCcw size={14} />
                            </button>
                          </>
                        )}

                        <label className="sessions-autorest-toggle">
                          <input
                            type="checkbox"
                            checked={autoRest}
                            onChange={(e) => setAutoRest(e.target.checked)}
                          />
                          Авто
                        </label>
                      </div>
                    </div>

                    {restLeft > 0 && (
                      <div className="sessions-rest-track">
                        <div
                          className="sessions-rest-fill"
                          style={{ width: `${restProgressPct}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {/* форма добавления подхода */}
                  <form className="sessions-set-form" onSubmit={handleAddSet}>
                    <h3>
                      <Plus size={17} />
                      Добавить подход
                    </h3>

                    <label>
                      Упражнение
                      <select
                        value={selectedExerciseId}
                        onChange={(event) =>
                          selectExerciseWithDefaults(event.target.value)
                        }
                        required
                      >
                        <option value="">Выберите упражнение</option>
                        {exercises.map((exercise) => (
                          <option
                            key={exercise.exerciseId}
                            value={exercise.exerciseId}
                          >
                            {exercise.exerciseName}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Повторения
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={reps}
                        onChange={(event) => setReps(event.target.value)}
                        required
                      />
                    </label>

                    <label>
                      Вес, кг
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Например, 60"
                        value={weightKg}
                        onChange={(event) => setWeightKg(event.target.value)}
                      />
                    </label>

                    <label className="sessions-checkbox-label">
                      <input
                        type="checkbox"
                        checked={completed}
                        onChange={(event) => setCompleted(event.target.checked)}
                      />
                      Выполнен
                    </label>

                    <button
                      type="submit"
                      className="sessions-primary-button"
                      disabled={submitting || exercises.length === 0}
                    >
                      <Plus size={16} />
                      Добавить подход
                    </button>
                  </form>

                  {exercises.length === 0 && (
                    <p className="sessions-empty">
                      В выбранном плане нет упражнений, поэтому добавить подход
                      нельзя.
                    </p>
                  )}

                  <div className="sessions-exercise-list">
                    {exercises.map((exercise) => {
                      const exerciseSets =
                        groupedSets[String(exercise.exerciseId)] ?? []
                      const completedInExercise = exerciseSets.filter(
                        (s) => s.completed,
                      ).length
                      const targetReached =
                        exercise.targetSets > 0 &&
                        completedInExercise >= exercise.targetSets
                      const isSelected =
                        selectedExerciseId === String(exercise.exerciseId)

                      return (
                        <div
                          className={`sessions-exercise-card${
                            isSelected ? ' is-selected' : ''
                          }`}
                          key={exercise.exerciseId}
                        >
                          <div className="sessions-exercise-header">
                            <div>
                              <Dumbbell size={18} />
                              <div>
                                <h3>{exercise.exerciseName}</h3>
                                <span>
                                  {exercise.muscleGroup} · План:{' '}
                                  {exercise.targetSets}
                                  {exercise.targetRepsMin !== null
                                    ? ` × ${exercise.targetRepsMin}`
                                    : ''}
                                  {exercise.targetRepsMax !== null &&
                                  exercise.targetRepsMax !==
                                    exercise.targetRepsMin
                                    ? `–${exercise.targetRepsMax}`
                                    : ''}
                                  {exercise.targetWeightKg !== null &&
                                  exercise.targetWeightKg > 0
                                    ? ` (${exercise.targetWeightKg} кг)`
                                    : ''}
                                </span>
                              </div>
                            </div>

                            <div className="sessions-exercise-right">
                              <span
                                className={`sessions-set-count${
                                  targetReached ? ' done' : ''
                                }`}
                              >
                                {completedInExercise}/{exercise.targetSets} подх.
                              </span>

                              <button
                                type="button"
                                className="sessions-pick-exercise-btn"
                                onClick={() =>
                                  selectExerciseWithDefaults(
                                    String(exercise.exerciseId),
                                  )
                                }
                                title="Выбрать для добавления подхода"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </div>

                          {exerciseSets.length === 0 ? (
                            <p className="sessions-empty">
                              Пока нет записанных подходов.
                            </p>
                          ) : (
                            <div className="sessions-set-list">
                              {exerciseSets.map((set) => (
                                <div
                                  className={`sessions-set-row${
                                    set.completed ? ' is-completed' : ''
                                  }`}
                                  key={set.id}
                                >
                                  {editingSetId === set.id && editingForm ? (
                                    <form
                                      className="sessions-edit-form"
                                      onSubmit={handleSaveEdit}
                                    >
                                      <label>
                                        №
                                        <input
                                          type="number"
                                          min="1"
                                          value={editingForm.setNumber}
                                          onChange={(event) =>
                                            setEditingForm({
                                              ...editingForm,
                                              setNumber: Number(
                                                event.target.value,
                                              ),
                                            })
                                          }
                                        />
                                      </label>

                                      <label>
                                        Повторения
                                        <input
                                          type="number"
                                          min="0"
                                          value={editingForm.reps}
                                          onChange={(event) =>
                                            setEditingForm({
                                              ...editingForm,
                                              reps: Number(event.target.value),
                                            })
                                          }
                                        />
                                      </label>

                                      <label>
                                        Вес, кг
                                        <input
                                          type="number"
                                          min="0"
                                          step="0.01"
                                          value={editingForm.weightKg}
                                          onChange={(event) =>
                                            setEditingForm({
                                              ...editingForm,
                                              weightKg: event.target.value,
                                            })
                                          }
                                        />
                                      </label>

                                      <label className="sessions-checkbox-label">
                                        <input
                                          type="checkbox"
                                          checked={editingForm.completed}
                                          onChange={(event) =>
                                            setEditingForm({
                                              ...editingForm,
                                              completed: event.target.checked,
                                            })
                                          }
                                        />
                                        Выполнен
                                      </label>

                                      <button
                                        type="submit"
                                        title="Сохранить"
                                        disabled={submitting}
                                      >
                                        <Save size={16} />
                                      </button>

                                      <button
                                        type="button"
                                        title="Отмена"
                                        onClick={() => {
                                          setEditingSetId(null)
                                          setEditingForm(null)
                                        }}
                                      >
                                        <X size={16} />
                                      </button>
                                    </form>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        className={`sessions-check-btn${
                                          set.completed ? ' checked' : ''
                                        }`}
                                        onClick={() =>
                                          void handleToggleSetCompleted(set)
                                        }
                                        title={
                                          set.completed
                                            ? 'Отметить как невыполненный'
                                            : 'Отметить как выполненный'
                                        }
                                        aria-label="Переключить выполнение подхода"
                                      >
                                        {set.completed && <Check size={14} />}
                                      </button>

                                      <div className="sessions-set-number">
                                        Подход {set.setNumber}
                                      </div>

                                      <div className="sessions-set-data">
                                        <strong>{set.reps} повт.</strong>
                                        <span>
                                          {set.weightKg === null
                                            ? '0 кг'
                                            : `${set.weightKg} кг`}
                                        </span>
                                      </div>

                                      <button
                                        type="button"
                                        className="sessions-row-action"
                                        title="Редактировать"
                                        onClick={() => beginEdit(set.id, set)}
                                      >
                                        <Pencil size={15} />
                                      </button>

                                      <button
                                        type="button"
                                        className="sessions-row-action"
                                        title="Удалить"
                                        onClick={() => handleDeleteSet(set.id)}
                                      >
                                        <Trash2 size={15} />
                                      </button>
                                    </>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </section>
              )}
            </div>

            {/* правая колонка: история тренировок */}
            <section className="sessions-panel sessions-history-panel">
              <div className="sessions-section-title">
                <History size={18} />
                <h2>История тренировок</h2>
              </div>

              {finishedSessions.length === 0 ? (
                <p className="sessions-empty">
                  Завершённых тренировок пока нет.
                </p>
              ) : (
                <div className="sessions-history-list">
                  {finishedSessions.map((session) => {
                    const completedCount = session.sets.filter(
                      (set) => set.completed,
                    ).length

                    const totalCount = session.sets.length
                    const isExpanded = expandedSessionId === session.id

                    return (
                      <div
                        className={`sessions-history-item${
                          isExpanded ? ' expanded' : ''
                        }`}
                        key={session.id}
                      >
                        <button
                          type="button"
                          className="sessions-history-toggle"
                          onClick={() =>
                            setExpandedSessionId(isExpanded ? null : session.id)
                          }
                          aria-expanded={isExpanded}
                        >
                          <div className="sessions-history-main">
                            <strong>
                              {session.workoutName || 'Свободная тренировка'}
                            </strong>

                            <span>
                              {formatDate(session.startedAt)} ·{' '}
                              {formatDuration(
                                session.startedAt,
                                session.finishedAt,
                              )}
                            </span>

                            <span>
                              Выполнено: {completedCount} из {totalCount}{' '}
                              подходов
                            </span>
                          </div>

                          <div className="sessions-history-status">
                            <span
                              className={
                                completedCount === totalCount && totalCount > 0
                                  ? 'sessions-completed'
                                  : 'sessions-not-completed'
                              }
                            >
                              {completedCount}/{totalCount}
                            </span>

                            <span className="sessions-history-arrow">
                              {isExpanded ? '▲' : '▼'}
                            </span>
                          </div>
                        </button>

                        <div className="sessions-history-collapse">
                          <div>
                            <div className="sessions-history-details">
                              <div className="sessions-history-dates">
                                <p>
                                  <Clock size={14} />
                                  Начало: {formatDate(session.startedAt)}
                                </p>

                                {session.finishedAt && (
                                  <p>
                                    <CheckCircle2 size={14} />
                                    Завершение: {formatDate(session.finishedAt)}
                                  </p>
                                )}
                              </div>

                              {session.sets.length === 0 ? (
                                <p className="sessions-empty">
                                  В этой тренировке нет записанных подходов.
                                </p>
                              ) : (
                                <div className="sessions-history-sets">
                                  {session.sets.map((set) => (
                                    <div
                                      className="sessions-history-set"
                                      key={set.id}
                                    >
                                      <div>
                                        <strong>{set.exerciseName}</strong>
                                        <span>
                                          Подход {set.setNumber} · {set.reps}{' '}
                                          повт. · {set.weightKg ?? 0} кг
                                        </span>
                                      </div>

                                      <span
                                        className={
                                          set.completed
                                            ? 'sessions-completed'
                                            : 'sessions-not-completed'
                                        }
                                      >
                                        {set.completed ? (
                                          <>
                                            <CheckCircle2 size={15} />
                                            Выполнен
                                          </>
                                        ) : (
                                          'Не выполнен'
                                        )}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </AppLayout>
  )
}

export default SessionsPage