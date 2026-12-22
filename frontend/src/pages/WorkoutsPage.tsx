import { useEffect, useState, type FormEvent } from 'react'
import { Activity, Plus, Trash2, Pencil, X } from 'lucide-react'
import AppLayout from '../components/AppLayout'
import {
  createWorkout,
  deleteWorkout,
  getExerciseOptions,
  getWorkouts,
  updateWorkout,
  type ExerciseOption,
  type WorkoutExerciseRequest,
  type WorkoutRequest,
  type WorkoutResponse,
} from '../api/workouts'
import { useConfirm } from '../context/ConfirmContext'

interface ExerciseDraft {
  exerciseId: string
  targetSets: string
  targetRepsMin: string
  targetRepsMax: string
  targetWeightKg: string
}

const emptyExercise = (): ExerciseDraft => ({
  exerciseId: '',
  targetSets: '3',
  targetRepsMin: '8',
  targetRepsMax: '12',
  targetWeightKg: '',
})

function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs >= 11 && abs <= 19) return many
  if (last === 1) return one
  if (last >= 2 && last <= 4) return few
  return many
}

export default function WorkoutsPage() {
  const [workouts, setWorkouts] = useState<WorkoutResponse[]>([])
  const [availableExercises, setAvailableExercises] = useState<ExerciseOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [exerciseDrafts, setExerciseDrafts] = useState<ExerciseDraft[]>([
    emptyExercise(),
  ])

  async function loadData() {
    setError('')
    setIsLoading(true)

    try {
      const [workoutData, exerciseData] = await Promise.all([
        getWorkouts(),
        getExerciseOptions(),
      ])
      setWorkouts(workoutData)
      setAvailableExercises(exerciseData)
    } catch {
      setError('Не удалось загрузить тренировки. Попробуйте обновить страницу.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  useEffect(() => {
    if (!success) return
    const id = window.setTimeout(() => setSuccess(''), 3000)
    return () => window.clearTimeout(id)
  }, [success])

  function resetForm() {
    setName('')
    setDescription('')
    setExerciseDrafts([emptyExercise()])
    setEditingId(null)
    setIsFormOpen(false)
  }

  function openCreateForm() {
    setError('')
    setSuccess('')
    setName('')
    setDescription('')
    setExerciseDrafts([emptyExercise()])
    setEditingId(null)
    setIsFormOpen(true)
  }

  function openEditForm(workout: WorkoutResponse) {
    setError('')
    setSuccess('')
    setName(workout.name)
    setDescription(workout.description ?? '')
    setEditingId(workout.id)
    setExerciseDrafts(
      workout.exercises.length
        ? workout.exercises.map((exercise) => ({
            exerciseId: String(exercise.exerciseId),
            targetSets: String(exercise.targetSets),
            targetRepsMin:
              exercise.targetRepsMin == null
                ? ''
                : String(exercise.targetRepsMin),
            targetRepsMax:
              exercise.targetRepsMax == null
                ? ''
                : String(exercise.targetRepsMax),
            targetWeightKg:
              exercise.targetWeightKg == null
                ? ''
                : String(exercise.targetWeightKg),
          }))
        : [emptyExercise()],
    )
    setIsFormOpen(true)
  }

  function updateDraft(
    index: number,
    field: keyof ExerciseDraft,
    value: string,
  ) {
    setExerciseDrafts((current) =>
      current.map((draft, i) =>
        i === index ? { ...draft, [field]: value } : draft,
      ),
    )
  }

  function toRequest(): WorkoutRequest {
    const exercises: WorkoutExerciseRequest[] = exerciseDrafts
      .filter((draft) => draft.exerciseId !== '')
      .map((draft, index) => ({
        exerciseId: Number(draft.exerciseId),
        position: index + 1,
        targetSets: Number(draft.targetSets),
        targetRepsMin: draft.targetRepsMin
          ? Number(draft.targetRepsMin)
          : null,
        targetRepsMax: draft.targetRepsMax
          ? Number(draft.targetRepsMax)
          : null,
        targetWeightKg: draft.targetWeightKg
          ? Number(draft.targetWeightKg)
          : null,
      }))

    return {
      name: name.trim(),
      description: description.trim() || null,
      exercises,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!name.trim()) {
      setError('Введите название тренировки.')
      return
    }

    const selected = exerciseDrafts.filter((draft) => draft.exerciseId !== '')
    if (selected.length !== exerciseDrafts.length) {
      setError(
        'Выберите упражнение во всех добавленных строках или удалите пустые.',
      )
      return
    }

    const ids = selected.map((draft) => draft.exerciseId)
    if (new Set(ids).size !== ids.length) {
      setError('Одно упражнение нельзя добавить в план дважды.')
      return
    }

    for (const draft of selected) {
      if (Number(draft.targetSets) < 1) {
        setError('Количество подходов должно быть не меньше 1.')
        return
      }
      if (
        draft.targetRepsMin &&
        draft.targetRepsMax &&
        Number(draft.targetRepsMin) > Number(draft.targetRepsMax)
      ) {
        setError('Минимум повторений не может быть больше максимума.')
        return
      }
    }

    setIsSaving(true)

    try {
      const request = toRequest()

      if (editingId === null) {
        await createWorkout(request)
        setSuccess('Тренировка создана.')
      } else {
        await updateWorkout(editingId, request)
        setSuccess('Изменения сохранены.')
      }

      resetForm()
      const updated = await getWorkouts()
      setWorkouts(updated)
    } catch {
      setError(
        'Не удалось сохранить тренировку. Проверьте данные и попробуйте снова.',
      )
    } finally {
      setIsSaving(false)
    }
  }
  
  const confirm = useConfirm()

  async function handleDelete(id: number) {
    const confirmed = await confirm({
      title: 'Удалить тренировку?',
      message: 'План тренировки будет удалён из вашей библиотеки.',
      confirmText: 'Удалить',
      tone: 'danger',
    })
    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await deleteWorkout(id)
      setWorkouts((current) => current.filter((workout) => workout.id !== id))
      setSuccess('Тренировка удалена.')
      if (editingId === id) resetForm()
    } catch {
      setError('Не удалось удалить тренировку.')
    }
  }

  return (
    <AppLayout title="Тренировки">
      <div className="workouts-page">
        <section className="module-toolbar">
          <div className="module-toolbar-info">
            <p>Создавайте планы и настраивайте упражнения.</p>
            <span className="exercises-count-badge">
              {workouts.length}{' '}
              {plural(workouts.length, 'план', 'плана', 'планов')}
            </span>
          </div>

          <button
            type="button"
            className="primary-button module-add-button"
            onClick={openCreateForm}
          >
            <Plus size={18} />
            Новая тренировка
          </button>
        </section>

        {error && <div className="form-error workout-message">{error}</div>}
        {success && <div className="workout-success">{success}</div>}

        {isFormOpen && (
          <section className="workout-form-card">
            <div className="workout-form-heading">
              <h2>
                {editingId === null
                  ? 'Создать тренировку'
                  : 'Редактировать тренировку'}
              </h2>
              <button
                className="icon-button"
                type="button"
                onClick={resetForm}
                aria-label="Закрыть"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="workout-form">
              <label htmlFor="workout-name">Название</label>
              <input
                id="workout-name"
                className="workout-input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={150}
                placeholder="Например, Тренировка A"
                required
              />

              <label htmlFor="workout-description">Описание</label>
              <textarea
                id="workout-description"
                className="workout-input workout-textarea"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Описание плана (необязательно)"
                rows={3}
              />

              <div className="workout-exercises-heading">
                <h3>Упражнения</h3>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    setExerciseDrafts((current) => [
                      ...current,
                      emptyExercise(),
                    ])
                  }
                >
                  <Plus size={16} /> Добавить
                </button>
              </div>

              {exerciseDrafts.map((draft, index) => (
                <div className="workout-exercise-editor" key={index}>
                  <div className="workout-exercise-top">
                    <strong>Упражнение {index + 1}</strong>
                    <button
                      type="button"
                      className="icon-button danger"
                      onClick={() =>
                        setExerciseDrafts((current) =>
                          current.filter((_, i) => i !== index),
                        )
                      }
                      aria-label="Удалить упражнение"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  <label htmlFor={`exercise-${index}`}>Упражнение</label>
                  <select
                    id={`exercise-${index}`}
                    className="workout-input"
                    value={draft.exerciseId}
                    onChange={(event) =>
                      updateDraft(index, 'exerciseId', event.target.value)
                    }
                    required
                  >
                    <option value="">Выберите упражнение</option>
                    {availableExercises.map((exercise) => (
                      <option key={exercise.id} value={exercise.id}>
                        {exercise.name} — {exercise.muscleGroup}
                      </option>
                    ))}
                  </select>

                  <div className="workout-fields-grid">
                    <div>
                      <label htmlFor={`sets-${index}`}>Подходы</label>
                      <input
                        id={`sets-${index}`}
                        className="workout-input"
                        type="number"
                        min="1"
                        value={draft.targetSets}
                        onChange={(event) =>
                          updateDraft(index, 'targetSets', event.target.value)
                        }
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor={`reps-min-${index}`}>
                        Повторения от
                      </label>
                      <input
                        id={`reps-min-${index}`}
                        className="workout-input"
                        type="number"
                        min="1"
                        value={draft.targetRepsMin}
                        onChange={(event) =>
                          updateDraft(
                            index,
                            'targetRepsMin',
                            event.target.value,
                          )
                        }
                      />
                    </div>
                    <div>
                      <label htmlFor={`reps-max-${index}`}>
                        Повторения до
                      </label>
                      <input
                        id={`reps-max-${index}`}
                        className="workout-input"
                        type="number"
                        min="1"
                        value={draft.targetRepsMax}
                        onChange={(event) =>
                          updateDraft(
                            index,
                            'targetRepsMax',
                            event.target.value,
                          )
                        }
                      />
                    </div>
                    <div>
                      <label htmlFor={`weight-${index}`}>Вес, кг</label>
                      <input
                        id={`weight-${index}`}
                        className="workout-input"
                        type="number"
                        min="0"
                        step="0.01"
                        value={draft.targetWeightKg}
                        onChange={(event) =>
                          updateDraft(
                            index,
                            'targetWeightKg',
                            event.target.value,
                          )
                        }
                        placeholder="Без веса"
                      />
                    </div>
                  </div>
                </div>
              ))}

              {availableExercises.length === 0 && (
                <p className="workout-hint">
                  В библиотеке пока нет упражнений. Сначала добавьте их в
                  разделе «Упражнения».
                </p>
              )}

              <div className="workout-form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={resetForm}
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={isSaving || availableExercises.length === 0}
                >
                  {isSaving ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </section>
        )}

        <section>
          {isLoading ? (
            <div className="workout-empty">Загрузка тренировок...</div>
          ) : workouts.length === 0 ? (
            <div className="workout-empty">
              <Activity size={34} />
              <h3>Пока нет тренировок</h3>
              <p>Создайте первый план и добавьте в него упражнения.</p>
              <button
                type="button"
                className="secondary-button"
                onClick={openCreateForm}
              >
                <Plus size={16} /> Создать тренировку
              </button>
            </div>
          ) : (
            <div className="workouts-grid">
              {workouts.map((workout) => (
                <article className="workout-card" key={workout.id}>
                  <div className="workout-card-top">
                    <div className="card-icon green">
                      <Activity />
                    </div>
                    <div className="workout-card-actions">
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => openEditForm(workout)}
                        aria-label="Редактировать"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        className="icon-button danger"
                        onClick={() => void handleDelete(workout.id)}
                        aria-label="Удалить"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>

                  <h3>{workout.name}</h3>
                  {workout.description && <p>{workout.description}</p>}

                  <div className="workout-card-meta">
                    {workout.exercises.length}{' '}
                    {plural(
                      workout.exercises.length,
                      'упражнение',
                      'упражнения',
                      'упражнений',
                    )}
                  </div>

                  {workout.exercises.length > 0 && (
                    <ul className="workout-exercise-list">
                      {workout.exercises
                        .slice()
                        .sort((a, b) => a.position - b.position)
                        .map((exercise) => (
                          <li key={exercise.id}>
                            <span>
                              <strong>{exercise.exerciseName}</strong>
                              <small>{exercise.muscleGroup}</small>
                            </span>
                            <span className="workout-prescription">
                              {exercise.targetSets} ×{' '}
                              {exercise.targetRepsMin ?? '—'}
                              {exercise.targetRepsMax != null &&
                              exercise.targetRepsMax !== exercise.targetRepsMin
                                ? `–${exercise.targetRepsMax}`
                                : ''}
                              {exercise.targetWeightKg != null
                                ? ` · ${exercise.targetWeightKg} кг`
                                : ''}
                            </span>
                          </li>
                        ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  )
}