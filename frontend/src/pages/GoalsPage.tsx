import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Target,
  Plus,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  CalendarDays,
  TrendingUp,
  Save,
} from 'lucide-react'

import AppLayout from '../components/AppLayout'
import {
  createGoal,
  deleteGoal,
  getGoals,
  updateGoal,
} from '../api/goals'
import type { GoalRequest, GoalResponse } from '../api/goals'

interface GoalDraft {
  title: string
  description: string
  targetValue: string
  currentValue: string
  unit: string
  dueDate: string
}

type GoalFilter = 'all' | 'active' | 'completed'

const emptyDraft = (): GoalDraft => ({
  title: '',
  description: '',
  targetValue: '',
  currentValue: '0',
  unit: '',
  dueDate: '',
})

function formatDate(date: string): string {
  const [year, month, day] = date.split('-')
  return `${day}.${month}.${year}`
}

function getProgress(goal: GoalResponse): number {
  if (goal.targetValue <= 0) return 0

  return Math.min(
    100,
    Math.max(0, (goal.currentValue / goal.targetValue) * 100),
  )
}

function getTodayDate(): string {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<GoalResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [draft, setDraft] = useState<GoalDraft>(emptyDraft())
  const [filter, setFilter] = useState<GoalFilter>('all')

  const today = getTodayDate()

  async function loadGoals() {
    setError('')
    setLoading(true)

    try {
      const data = await getGoals()
      setGoals(data)
    } catch {
      setError('Не удалось загрузить цели. Попробуйте обновить страницу.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadGoals()
  }, [])

  const filteredGoals = useMemo(() => {
    if (filter === 'active') {
      return goals.filter((goal) => !goal.completed)
    }

    if (filter === 'completed') {
      return goals.filter((goal) => goal.completed)
    }

    return goals
  }, [goals, filter])

  const activeCount = goals.filter((goal) => !goal.completed).length
  const completedCount = goals.filter((goal) => goal.completed).length

  function updateDraft(field: keyof GoalDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  function openCreateForm() {
    setError('')
    setSuccess('')
    setDraft(emptyDraft())
    setEditingId(null)
    setFormOpen(true)
  }

  function openEditForm(goal: GoalResponse) {
    setError('')
    setSuccess('')
    setDraft({
      title: goal.title,
      description: goal.description ?? '',
      targetValue: String(goal.targetValue),
      currentValue: String(goal.currentValue),
      unit: goal.unit,
      dueDate: goal.dueDate ?? '',
    })
    setEditingId(goal.id)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingId(null)
    setDraft(emptyDraft())
  }

  function toRequest(): GoalRequest {
    return {
      title: draft.title.trim(),
      description: draft.description.trim() || null,
      targetValue: Number(draft.targetValue),
      currentValue: Number(draft.currentValue),
      unit: draft.unit.trim(),
      dueDate: draft.dueDate || null,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const targetValue = Number(draft.targetValue)
    const currentValue = Number(draft.currentValue)

    if (!draft.title.trim()) {
      setError('Введите название цели.')
      return
    }

    if (!draft.unit.trim()) {
      setError('Укажите единицу измерения.')
      return
    }

    if (draft.dueDate && draft.dueDate < today) {
      setError('Срок выполнения не может быть раньше сегодняшнего дня.')
      return
    }

    if (!Number.isFinite(targetValue) || targetValue <= 0) {
      setError('Целевое значение должно быть больше нуля.')
      return
    }

    if (!Number.isFinite(currentValue) || currentValue < 0) {
      setError('Текущий прогресс не может быть отрицательным.')
      return
    }

    if (currentValue > targetValue) {
      setError('Текущий прогресс не может превышать целевое значение.')
      return
    }

    setSaving(true)

    try {
      const request = toRequest()

      if (editingId === null) {
        await createGoal(request)
        setSuccess('Цель создана.')
      } else {
        await updateGoal(editingId, request)
        setSuccess('Цель обновлена.')
      }

      closeForm()
      const updatedGoals = await getGoals()
      setGoals(updatedGoals)
    } catch {
      setError('Не удалось сохранить цель. Проверьте данные и попробуйте снова.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm('Удалить эту цель?')) return

    setError('')
    setSuccess('')

    try {
      await deleteGoal(id)
      setGoals((current) => current.filter((goal) => goal.id !== id))
      setSuccess('Цель удалена.')

      if (editingId === id) {
        closeForm()
      }
    } catch {
      setError('Не удалось удалить цель.')
    }
  }

  return (
    <AppLayout title="Цели">
      <div className="goals-page">
        <div className="goals-page-toolbar">
        <p className="goals-subtitle">
            Ставьте цели и отслеживайте свой прогресс.
        </p>

        <button
            type="button"
            className="primary-button goals-add-button"
            onClick={openCreateForm}
        >
            <Plus size={18} />
            Новая цель
        </button>
        </div>

        {error && (
          <div className="form-error goals-message">
            {error}
            <button type="button" onClick={() => setError('')} aria-label="Закрыть">
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="goals-success">
            {success}
            <button type="button" onClick={() => setSuccess('')} aria-label="Закрыть">
              <X size={16} />
            </button>
          </div>
        )}

        <section className="goals-overview">
          <article className="goals-overview-card">
            <div className="goals-overview-icon">
              <Target size={21} />
            </div>
            <div>
              <strong>{goals.length}</strong>
              <span>Всего целей</span>
            </div>
          </article>

          <article className="goals-overview-card">
            <div className="goals-overview-icon active">
              <TrendingUp size={21} />
            </div>
            <div>
              <strong>{activeCount}</strong>
              <span>В процессе</span>
            </div>
          </article>

          <article className="goals-overview-card">
            <div className="goals-overview-icon completed">
              <CheckCircle2 size={21} />
            </div>
            <div>
              <strong>{completedCount}</strong>
              <span>Достигнуто</span>
            </div>
          </article>
        </section>

        {formOpen && (
          <section className="goal-form-card">
            <div className="goal-form-heading">
              <div>
                <p className="eyebrow">
                  {editingId === null ? 'NEW GOAL' : 'EDIT GOAL'}
                </p>
                <h2>{editingId === null ? 'Создать цель' : 'Редактировать цель'}</h2>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={closeForm}
                aria-label="Закрыть"
              >
                <X size={20} />
              </button>
            </div>

            <form className="goal-form" onSubmit={handleSubmit}>
              <label htmlFor="goal-title">Название цели</label>
              <input
                id="goal-title"
                className="goal-input"
                value={draft.title}
                onChange={(event) => updateDraft('title', event.target.value)}
                maxLength={150}
                placeholder="Например, Сбросить вес"
                required
              />

              <label htmlFor="goal-description">Описание</label>
              <textarea
                id="goal-description"
                className="goal-input goal-textarea"
                value={draft.description}
                onChange={(event) => updateDraft('description', event.target.value)}
                placeholder="Опишите свою цель (необязательно)"
                rows={3}
              />

              <div className="goal-fields-grid">
                <div>
                  <label htmlFor="goal-target">Целевое значение</label>
                  <input
                    id="goal-target"
                    className="goal-input"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={draft.targetValue}
                    onChange={(event) => updateDraft('targetValue', event.target.value)}
                    placeholder="Например, 80"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="goal-current">Текущий прогресс</label>
                  <input
                    id="goal-current"
                    className="goal-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.currentValue}
                    onChange={(event) => updateDraft('currentValue', event.target.value)}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="goal-unit">Единица измерения</label>
                  <input
                    id="goal-unit"
                    className="goal-input"
                    value={draft.unit}
                    onChange={(event) => updateDraft('unit', event.target.value)}
                    maxLength={50}
                    placeholder="кг, км, повторений"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="goal-date">Срок выполнения</label>
                  <input
                    id="goal-date"
                    className="goal-input"
                    type="date"
                    min={today}
                    value={draft.dueDate}
                    onChange={(event) => updateDraft('dueDate', event.target.value)}
                    />
                </div>
              </div>

              <p className="goal-form-hint">
                Для цели «Сбросить вес» укажите, сколько килограммов планируете
                сбросить, а в текущем прогрессе — сколько уже сбросили.
                Например: цель — 10 кг, прогресс — 2 кг. Для тренировочных целей
                можно указывать количество повторений, километров и другие показатели.
              </p>

              <div className="goal-form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeForm}
                >
                  Отмена
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  <Save size={16} />
                  {saving ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="goals-list-section">
          <div className="goals-list-heading">
            <h2>Мои цели</h2>

            <div className="goals-filters">
              <button
                type="button"
                className={filter === 'all' ? 'active' : ''}
                onClick={() => setFilter('all')}
              >
                Все
              </button>
              <button
                type="button"
                className={filter === 'active' ? 'active' : ''}
                onClick={() => setFilter('active')}
              >
                В процессе
              </button>
              <button
                type="button"
                className={filter === 'completed' ? 'active' : ''}
                onClick={() => setFilter('completed')}
              >
                Завершённые
              </button>
            </div>
          </div>

          {loading ? (
            <div className="goals-empty">Загрузка целей...</div>
          ) : filteredGoals.length === 0 ? (
            <div className="goals-empty">
              <Target size={36} />
              <h3>
                {filter === 'completed'
                  ? 'Завершённых целей пока нет'
                  : filter === 'active'
                    ? 'Активных целей пока нет'
                    : 'Пока нет целей'}
              </h3>
              <p>
                {filter === 'all'
                  ? 'Создайте первую цель и начните отслеживать прогресс.'
                  : 'Здесь появятся цели после их создания или изменения статуса.'}
              </p>

              {filter === 'all' && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={openCreateForm}
                >
                  <Plus size={16} />
                  Создать цель
                </button>
              )}
            </div>
          ) : (
            <div className="goals-grid">
              {filteredGoals.map((goal) => {
                const progress = getProgress(goal)

                return (
                  <article className="goal-card" key={goal.id}>
                    <div className="goal-card-top">
                      <div className="goal-card-icon">
                        {goal.completed ? (
                          <CheckCircle2 size={23} />
                        ) : (
                          <Target size={23} />
                        )}
                      </div>

                      <div className="goal-card-actions">
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => openEditForm(goal)}
                          aria-label="Редактировать цель"
                          title="Редактировать"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          className="icon-button danger"
                          onClick={() => void handleDelete(goal.id)}
                          aria-label="Удалить цель"
                          title="Удалить"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>

                    <div className="goal-card-title-row">
                      <h3>{goal.title}</h3>
                      {goal.completed && (
                        <span className="goal-completed-label">
                          <CheckCircle2 size={14} />
                          Выполнена
                        </span>
                      )}
                    </div>

                    {goal.description && (
                      <p className="goal-description">{goal.description}</p>
                    )}

                    <div className="goal-progress-values">
                      <strong>
                        {goal.currentValue} / {goal.targetValue} {goal.unit}
                      </strong>
                      <span>{Math.round(progress)}%</span>
                    </div>

                    <div
                      className="goal-progress-track"
                      role="progressbar"
                      aria-label={`Прогресс цели ${goal.title}`}
                      aria-valuenow={Math.round(progress)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className={`goal-progress-fill${goal.completed ? ' completed' : ''}`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="goal-card-footer">
                      <span>
                        <TrendingUp size={15} />
                        {goal.completed ? 'Цель достигнута' : 'Текущий прогресс'}
                      </span>

                      {goal.dueDate && (
                        <span>
                          <CalendarDays size={15} />
                          До {formatDate(goal.dueDate)}
                        </span>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  )
}