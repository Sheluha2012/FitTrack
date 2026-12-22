import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { Dumbbell, Plus, Search, Trash2, X } from 'lucide-react'
import AppLayout from '../components/AppLayout'
import {
  createExercise,
  deleteExercise,
  getExercises,
  type Exercise,
} from '../api/exercises'
import { useConfirm } from '../context/ConfirmContext'

function formatGroupLabel(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [selectedGroup, setSelectedGroup] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [muscleGroup, setMuscleGroup] = useState('')
  const [equipment, setEquipment] = useState('')

  const cardRefs = useRef<Map<number, HTMLElement>>(new Map())
  const prevRectsRef = useRef<Map<number, DOMRect>>(new Map())

  function capturePositions() {
    const rects = new Map<number, DOMRect>()
    cardRefs.current.forEach((el, id) => {
      rects.set(id, el.getBoundingClientRect())
    })
    prevRectsRef.current = rects
  }

  async function loadExercises(withFlip = false) {
    setError('')

    try {
      const data = await getExercises()
      if (withFlip) {
        capturePositions()
      }
      setExercises(data)
    } catch {
      setError('Не удалось загрузить упражнения. Попробуйте обновить страницу.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadExercises()
  }, [])

  useEffect(() => {
    if (!success) return
    const id = window.setTimeout(() => setSuccess(''), 3000)
    return () => window.clearTimeout(id)
  }, [success])

  const muscleGroups = useMemo(() => {
    const map = new Map<string, string>()
    for (const ex of exercises) {
      const key = ex.muscleGroup.trim().toLowerCase()
      if (key && !map.has(key)) {
        map.set(key, formatGroupLabel(ex.muscleGroup))
      }
    }
    return Array.from(map.entries())
      .map(([key, label]) => ({ key, label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'ru'))
  }, [exercises])

  const confirm = useConfirm()

  const filteredExercises = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return exercises.filter((ex) => {
      const groupMatch =
        selectedGroup === 'all' ||
        ex.muscleGroup.trim().toLowerCase() === selectedGroup

      if (!groupMatch) return false
      if (!query) return true

      return (
        ex.name.toLowerCase().includes(query) ||
        ex.muscleGroup.toLowerCase().includes(query) ||
        (ex.equipment?.toLowerCase().includes(query) ?? false) ||
        (ex.description?.toLowerCase().includes(query) ?? false)
      )
    })
  }, [exercises, selectedGroup, searchQuery])

  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current
    if (prevRects.size === 0) return

    const flipElements: HTMLElement[] = []
    const enterElements: HTMLElement[] = []

    for (const ex of filteredExercises) {
      const el = cardRefs.current.get(ex.id)
      if (!el) continue

      const lastRect = el.getBoundingClientRect()
      const firstRect = prevRects.get(ex.id)

      if (firstRect) {
        const dx = firstRect.left - lastRect.left
        const dy = firstRect.top - lastRect.top

        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          el.style.transition = 'none'
          el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`
          flipElements.push(el)
        }
      } else {
        el.style.transition = 'none'
        el.style.opacity = '0'
        el.style.transform = 'scale(0.95) translateY(8px)'
        enterElements.push(el)
      }
    }

    if (flipElements.length > 0 || enterElements.length > 0) {
      void document.body.offsetHeight

      for (const el of flipElements) {
        el.style.transition = 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)'
        el.style.transform = 'translate3d(0, 0, 0)'
        const cleanup = (event: TransitionEvent) => {
          if (event.target === el && event.propertyName === 'transform') {
            el.style.transition = ''
            el.style.transform = ''
            el.removeEventListener('transitionend', cleanup)
          }
        }
        el.addEventListener('transitionend', cleanup)
      }

      for (const el of enterElements) {
        el.style.transition =
          'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease'
        el.style.opacity = '1'
        el.style.transform = 'scale(1) translateY(0)'
        const cleanup = (event: TransitionEvent) => {
          if (event.target === el && event.propertyName === 'transform') {
            el.style.transition = ''
            el.style.transform = ''
            el.style.opacity = ''
            el.removeEventListener('transitionend', cleanup)
          }
        }
        el.addEventListener('transitionend', cleanup)
      }
    }

    prevRectsRef.current = new Map()
  }, [filteredExercises])

  function handleSelectGroup(groupKey: string) {
    if (groupKey === selectedGroup) return
    capturePositions()
    setSelectedGroup(groupKey)
  }

  function handleSearchChange(value: string) {
    capturePositions()
    setSearchQuery(value)
  }

  function toggleForm() {
    setError('')
    setSuccess('')
    setShowForm((value) => !value)
  }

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
      setSelectedGroup('all')
      setSearchQuery('')
      setSuccess('Упражнение успешно добавлено.')

      await loadExercises(true)
    } catch {
      setError('Не удалось создать упражнение. Проверьте введённые данные.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(exercise: Exercise) {
    const confirmed = await confirm({
      title: 'Удалить упражнение?',
      message: `Упражнение «${exercise.name}» будет удалено без возможности восстановления.`,
      confirmText: 'Удалить',
      tone: 'danger',
    })

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await deleteExercise(exercise.id)
      capturePositions()
      setExercises((current) =>
        current.filter((item) => item.id !== exercise.id),
      )
      setSuccess('Упражнение удалено.')
    } catch {
      setError('Не удалось удалить упражнение.')
    }
  }

  return (
    <AppLayout title="Упражнения">
      <div className="exercises-page">
        <section className="module-toolbar">
          <div className="module-toolbar-info">
            <p>Управляйте своими упражнениями и просматривайте доступные.</p>
            <span className="exercises-count-badge">
              {filteredExercises.length === exercises.length
                ? `Всего: ${exercises.length}`
                : `Показано: ${filteredExercises.length} из ${exercises.length}`}
            </span>
          </div>

          <button
            type="button"
            className="primary-button module-add-button"
            onClick={toggleForm}
          >
            {showForm ? <X size={18} /> : <Plus size={18} />}
            {showForm ? 'Закрыть' : 'Добавить упражнение'}
          </button>
        </section>

        {error && <div className="form-error module-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <div className={`module-form-collapse${showForm ? ' is-open' : ''}`}>
          <div className="module-form-inner">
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

              <div className="module-form-grid">
                <div>
                  <label htmlFor="exercise-muscle">Группа мышц</label>
                  <input
                    id="exercise-muscle"
                    value={muscleGroup}
                    onChange={(event) => setMuscleGroup(event.target.value)}
                    placeholder="Например, грудь, спина, ноги"
                    maxLength={50}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="exercise-equipment">Оборудование</label>
                  <input
                    id="exercise-equipment"
                    value={equipment}
                    onChange={(event) => setEquipment(event.target.value)}
                    placeholder="Например, штанга"
                  />
                </div>
              </div>

              <div className="module-form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={toggleForm}
                >
                  Отмена
                </button>
                <button
                  className="primary-button"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Сохранение...' : 'Сохранить упражнение'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <section className="exercises-controls">
          <div className="exercises-search">
            <Search size={16} />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Поиск по названию, мышце или оборудованию..."
            />
            {searchQuery && (
              <button
                type="button"
                className="exercises-search-clear"
                onClick={() => handleSearchChange('')}
                aria-label="Очистить поиск"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {muscleGroups.length > 0 && (
            <div className="exercises-filter-chips">
              <button
                type="button"
                className={`exercise-filter-chip${
                  selectedGroup === 'all' ? ' active' : ''
                }`}
                onClick={() => handleSelectGroup('all')}
              >
                Все
              </button>
              {muscleGroups.map((group) => (
                <button
                  key={group.key}
                  type="button"
                  className={`exercise-filter-chip${
                    selectedGroup === group.key ? ' active' : ''
                  }`}
                  onClick={() => handleSelectGroup(group.key)}
                >
                  {group.label}
                </button>
              ))}
            </div>
          )}
        </section>

        {isLoading ? (
          <div className="module-empty">Загрузка упражнений...</div>
        ) : exercises.length === 0 ? (
          <div className="module-empty">
            <Dumbbell size={35} />
            <h3>Пока нет упражнений</h3>
            <p>Добавьте первое упражнение, чтобы начать работу.</p>
          </div>
        ) : filteredExercises.length === 0 ? (
          <div className="module-empty">
            <Dumbbell size={35} />
            <h3>Ничего не найдено</h3>
            <p>Попробуйте сбросить фильтр или изменить поисковый запрос.</p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                capturePositions()
                setSelectedGroup('all')
                setSearchQuery('')
              }}
            >
              Сбросить фильтры
            </button>
          </div>
        ) : (
          <div className="exercise-grid">
            {filteredExercises.map((exercise) => (
              <article
                className="exercise-card"
                key={exercise.id}
                ref={(el) => {
                  if (el) {
                    cardRefs.current.set(exercise.id, el)
                  } else {
                    cardRefs.current.delete(exercise.id)
                  }
                }}
              >
                <div className="exercise-card-top">
                  <div className="card-icon purple">
                    <Dumbbell size={19} />
                  </div>

                  <div className="exercise-card-actions">
                    <span
                      className={`exercise-visibility${
                        exercise.isPublic ? ' public' : ''
                      }`}
                    >
                      {exercise.isPublic ? 'Публичное' : 'Личное'}
                    </span>

                    {!exercise.isPublic && (
                      <button
                        type="button"
                        className="icon-button danger"
                        onClick={() => void handleDelete(exercise)}
                        title="Удалить упражнение"
                        aria-label="Удалить упражнение"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="exercise-card-title">{exercise.name}</h3>
                <p className="exercise-card-desc">
                  {exercise.description || 'Описание не указано.'}
                </p>

                <div className="exercise-meta">
                  <span>{exercise.muscleGroup}</span>
                  {exercise.equipment && <span>{exercise.equipment}</span>}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  )
}