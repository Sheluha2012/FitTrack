import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Activity,
  CheckCircle2,
  Clock,
  Dumbbell,
  History,
  Pencil,
  Play,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react'

import AppLayout from '../components/AppLayout'
import { getWorkouts } from '../api/workouts'
import type { WorkoutResponse } from '../api/workouts'

import {
  addExerciseSet,
  deleteExerciseSet,
  finishSession,
  getSessions,
  startSession,
  updateExerciseSet,
} from '../api/sessions'

import type { SessionResponse } from '../api/sessions' 

interface SetForm {
  exerciseId: number
  setNumber: number
  reps: number
  weightKg: string
  completed: boolean
}

function getErrorMessage(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error
  ) {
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

function SessionsPage() {
  const [workouts, setWorkouts] = useState<WorkoutResponse[]>([])
  const [sessions, setSessions] = useState<SessionResponse[]>([])
  const [selectedWorkoutId, setSelectedWorkoutId] = useState('')
  const [activeSession, setActiveSession] = useState<SessionResponse | null>(null)

  const [selectedExerciseId, setSelectedExerciseId] = useState('')
  const [reps, setReps] = useState('10')
  const [weightKg, setWeightKg] = useState('')
  const [completed, setCompleted] = useState(false)
  const [expandedSessionId, setExpandedSessionId] = useState<number | null>(null)

  const [editingSetId, setEditingSetId] = useState<number | null>(null)
  const [editingForm, setEditingForm] = useState<SetForm | null>(null)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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

  async function handleStartSession() {
    if (!selectedWorkoutId) {
      setError('Сначала выбери план тренировки')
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
      setSuccess('Тренировка начата!')
      await loadHistory()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function loadHistory() {
    try {
      setSessions(await getSessions())
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  async function handleAddSet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!activeSession || !selectedExerciseId) {
      setError('Выбери упражнение')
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
    setReps('10')
    setWeightKg('')
    setCompleted(false)
    setSuccess('Подход добавлен')
    await loadHistory()

    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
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
      setError('Проверь номер подхода и количество повторений')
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
      const updated = await updateExerciseSet(
        activeSession.id,
        editingSetId,
        {
          setNumber: editingForm.setNumber,
          reps: editingForm.reps,
          weightKg: weight,
          completed: editingForm.completed,
        },
      )

      setActiveSession(updated)
      setEditingSetId(null)
      setEditingForm(null)
      setSuccess('Подход обновлён')
      await loadHistory()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDeleteSet(setId: number) {
    if (!activeSession || !window.confirm('Удалить этот подход?')) return

    setSubmitting(true)
    setError('')

    try {
      const updated = await deleteExerciseSet(activeSession.id, setId)
      setActiveSession(updated)
      setSuccess('Подход удалён')
      await loadHistory()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleFinishSession() {
    if (!activeSession) return

    if (!window.confirm('Завершить текущую тренировку?')) return

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      const finished = await finishSession(activeSession.id)
      setActiveSession(null)
      setSessions((current) => [
        finished,
        ...current.filter((session) => session.id !== finished.id),
      ])
      setSuccess('Тренировка завершена и сохранена в истории')
      setEditingSetId(null)
      setEditingForm(null)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const exercises = selectedWorkout?.exercises ?? []

  const groupedSets = activeSession
    ? activeSession.sets.reduce<Record<string, typeof activeSession.sets>>(
        (groups, set) => {
          const key = String(set.exerciseId)
          if (!groups[key]) groups[key] = []
          groups[key].push(set)
          return groups
        },
        {},
      )
    : {}


  return (
    <AppLayout title="Активная тренировка">
      <div className="sessions-page">
        <div className="sessions-heading">
          <div>
            <span className="sessions-eyebrow">FITTRACK / TRAINING</span>
            <h1>Тренировочная сессия</h1>
            <p>Записывай подходы и отслеживай прогресс.</p>
          </div>
          <div className="sessions-heading-icon">
            <Activity size={26} />
          </div>
        </div>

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
            {/* Левая колонка: активная тренировка */}
            <div className="sessions-main-column">
              {!activeSession ? (
                <section className="sessions-panel">
                  <div className="sessions-section-title">
                    <Play size={20} />
                    <h2>Начать тренировку</h2>
                  </div>

                  {workouts.length === 0 ? (
                    <p>
                      У тебя пока нет планов тренировок. Сначала создай план в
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
                        <Play size={17} />
                        Начать
                      </button>
                    </div>
                  )}

                  {selectedWorkout && (
                    <div className="sessions-plan-preview">
                      <h3>{selectedWorkout.name}</h3>
                      {selectedWorkout.exercises.length === 0 ? (
                        <p>В этом плане пока нет упражнений.</p>
                      ) : (
                        selectedWorkout.exercises.map((exercise) => (
                          <div
                            className="sessions-preview-exercise"
                            key={exercise.id}
                          >
                            <span>{exercise.exerciseName}</span>
                            <span>
                              {exercise.targetSets} подхода
                              {exercise.targetRepsMin !== null
                                ? ` · ${exercise.targetRepsMin}`
                                : ''}
                              {exercise.targetRepsMax !== null
                                ? `–${exercise.targetRepsMax} повторений`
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
                        <span /> ТРЕНИРОВКА ИДЁТ
                      </span>
                      <h2>
                        {activeSession.workoutName || 'Свободная тренировка'}
                      </h2>
                      <p>
                        <Clock size={14} />
                        Начата: {formatDate(activeSession.startedAt)}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="sessions-finish-button"
                      onClick={handleFinishSession}
                      disabled={submitting}
                    >
                      <CheckCircle2 size={17} />
                      Завершить
                    </button>
                  </div>

                  <div className="sessions-stats">
                    <div>
                      <strong>{activeSession.sets.length}</strong>
                      <span>Всего подходов</span>
                    </div>
                    <div>
                      <strong>
                        {activeSession.sets.filter((set) => set.completed).length}
                      </strong>
                      <span>Выполнено</span>
                    </div>
                  </div>

                  <form className="sessions-set-form" onSubmit={handleAddSet}>
                    <h3>
                      <Plus size={18} />
                      Добавить подход
                    </h3>

                    <label>
                      Упражнение
                      <select
                        value={selectedExerciseId}
                        onChange={(event) =>
                          setSelectedExerciseId(event.target.value)
                        }
                        required
                      >
                        <option value="">Выбери упражнение</option>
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
                      Подход уже выполнен
                    </label>

                    <button
                      type="submit"
                      className="sessions-primary-button"
                      disabled={submitting || exercises.length === 0}
                    >
                      <Plus size={17} />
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

                      return (
                        <div
                          className="sessions-exercise-card"
                          key={exercise.exerciseId}
                        >
                          <div className="sessions-exercise-header">
                            <div>
                              <Dumbbell size={18} />
                              <div>
                                <h3>{exercise.exerciseName}</h3>
                                <span>{exercise.muscleGroup}</span>
                              </div>
                            </div>

                            <span className="sessions-set-count">
                              {exerciseSets.length} подходов
                            </span>
                          </div>

                          {exerciseSets.length === 0 ? (
                            <p className="sessions-empty">
                              Пока нет записанных подходов.
                            </p>
                          ) : (
                            <div className="sessions-set-list">
                              {exerciseSets.map((set) => (
                                <div className="sessions-set-row" key={set.id}>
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
                                              setNumber: Number(event.target.value),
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
                                        <Save size={17} />
                                      </button>

                                      <button
                                        type="button"
                                        title="Отмена"
                                        onClick={() => {
                                          setEditingSetId(null)
                                          setEditingForm(null)
                                        }}
                                      >
                                        <X size={17} />
                                      </button>
                                    </form>
                                  ) : (
                                    <>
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

                                      <span
                                        className={
                                          set.completed
                                            ? 'sessions-completed'
                                            : 'sessions-not-completed'
                                        }
                                      >
                                        {set.completed ? (
                                          <CheckCircle2 size={17} />
                                        ) : (
                                          'Не выполнен'
                                        )}
                                      </span>

                                      <button
                                        type="button"
                                        title="Редактировать"
                                        onClick={() => beginEdit(set.id, set)}
                                      >
                                        <Pencil size={16} />
                                      </button>

                                      <button
                                        type="button"
                                        title="Удалить"
                                        onClick={() => handleDeleteSet(set.id)}
                                      >
                                        <Trash2 size={16} />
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

            {/* Правая колонка: история тренировок */}
            <section className="sessions-panel sessions-history-panel">
              <div className="sessions-section-title">
                <History size={20} />
                <h2>История тренировок</h2>
              </div>

              {sessions.filter((session) => session.finishedAt !== null).length ===
              0 ? (
                <p className="sessions-empty">
                  Завершённых тренировок пока нет.
                </p>
              ) : (
                <div className="sessions-history-list">
                  {sessions
                    .filter((session) => session.finishedAt !== null)
                    .map((session) => {
                      const completedCount = session.sets.filter(
                        (set) => set.completed,
                      ).length

                      const totalCount = session.sets.length
                      const isExpanded = expandedSessionId === session.id

                      return (
                        <div className="sessions-history-item" key={session.id}>
                          <button
                            type="button"
                            className="sessions-history-toggle"
                            onClick={() =>
                              setExpandedSessionId(
                                isExpanded ? null : session.id,
                              )
                            }
                            aria-expanded={isExpanded}
                          >
                            <div className="sessions-history-main">
                              <strong>
                                {session.workoutName || 'Свободная тренировка'}
                              </strong>

                              <span>{formatDate(session.startedAt)}</span>

                              <span>
                                Выполнено: {completedCount} из {totalCount} подходов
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

                          {isExpanded && (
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
                                          повторений · {set.weightKg ?? 0} кг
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
                                            <CheckCircle2 size={16} />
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
                          )}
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