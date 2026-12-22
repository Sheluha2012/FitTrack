import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Trash2, Dumbbell, X } from 'lucide-react'
import AppLayout from '../components/AppLayout'
import {
  createExercise,
  deleteExercise,
  getExercises,
  type Exercise,
} from '../api/exercises'

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [muscleGroup, setMuscleGroup] = useState('')
  const [equipment, setEquipment] = useState('')

  async function loadExercises() {
    setError('')

    try {
      const data = await getExercises()
      setExercises(data)
    } catch {
      setError('Не удалось загрузить упражнения. Попробуй обновить страницу.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadExercises()
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setIsSubmitting(true)

    try {
      await createExercise({
        name: name.trim(),
        description: description.trim() || undefined,
        muscleGroup: muscleGroup.trim(),
        equipment: equipment.trim() || undefined,
      })

      setName('')
      setDescription('')
      setMuscleGroup('')
      setEquipment('')
      setShowForm(false)
      setSuccess('Упражнение успешно добавлено.')

      await loadExercises()
    } catch {
      setError('Не удалось создать упражнение. Проверь введённые данные.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(exercise: Exercise) {
    const confirmed = window.confirm(
      `Удалить упражнение «${exercise.name}»?`,
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await deleteExercise(exercise.id)
      setExercises((current) =>
        current.filter((item) => item.id !== exercise.id),
      )
      setSuccess('Упражнение удалено.')
    } catch {
      setError('Не удалось удалить упражнение.')
    }
  }

  return (
    <AppLayout title="Exercises">
      <section className="module-toolbar">
        <div>
          <h2>Exercise library</h2>
          <p>Управляй своими упражнениями и просматривай доступные.</p>
        </div>

        <button
          className="primary-button module-add-button"
          onClick={() => setShowForm((value) => !value)}
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}
          {showForm ? 'Закрыть' : 'Добавить упражнение'}
        </button>
      </section>

      {error && <div className="form-error module-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {showForm && (
        <form className="module-form" onSubmit={handleSubmit}>
          <h3>Новое упражнение</h3>

          <label htmlFor="exercise-name">Название</label>
          <input
            id="exercise-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Например, Жим лёжа"
            maxLength={150}
            required
          />

          <label htmlFor="exercise-description">Описание</label>
          <textarea
            id="exercise-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Описание техники выполнения"
            rows={3}
          />

          <label htmlFor="exercise-muscle">Группа мышц</label>
          <input
            id="exercise-muscle"
            value={muscleGroup}
            onChange={(event) => setMuscleGroup(event.target.value)}
            placeholder="Например, грудь, спина, ноги"
            maxLength={50}
            required
          />

          <label htmlFor="exercise-equipment">Оборудование</label>
          <input
            id="exercise-equipment"
            value={equipment}
            onChange={(event) => setEquipment(event.target.value)}
            placeholder="Например, штанга"
          />

          <button
            className="primary-button"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Сохранение...' : 'Сохранить упражнение'}
          </button>
        </form>
      )}

      <section className="dashboard-section">
        <div className="module-list-heading">
          <h2>Все упражнения</h2>
          <span>{exercises.length}</span>
        </div>

        {isLoading ? (
          <div className="module-empty">Загрузка упражнений...</div>
        ) : exercises.length === 0 ? (
          <div className="module-empty">
            <Dumbbell size={35} />
            <h3>Пока нет упражнений</h3>
            <p>Добавь первое упражнение, чтобы начать работу.</p>
          </div>
        ) : (
          <div className="exercise-grid">
            {exercises.map((exercise) => (
              <article className="dashboard-card exercise-card" key={exercise.id}>
                <div className="card-icon purple">
                  <Dumbbell />
                </div>

                <div className="exercise-card-heading">
                  <h3>{exercise.name}</h3>
                  <span className="exercise-visibility">
                    {exercise.isPublic ? 'Публичное' : 'Личное'}
                  </span>
                </div>

                <p>{exercise.description || 'Описание не указано.'}</p>

                <div className="exercise-meta">
                  <span>{exercise.muscleGroup}</span>
                  {exercise.equipment && <span>{exercise.equipment}</span>}
                </div>

                {!exercise.isPublic && (
                  <button
                    className="delete-button"
                    onClick={() => void handleDelete(exercise)}
                    title="Удалить упражнение"
                  >
                    <Trash2 size={16} />
                    Удалить
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </AppLayout>
  )
}