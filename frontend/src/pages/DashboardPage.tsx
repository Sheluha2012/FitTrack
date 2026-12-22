import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Clock, Dumbbell, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import { getWorkouts, type WorkoutResponse } from '../api/workouts'
import { getSessions, type SessionResponse } from '../api/sessions'
import { getGoals, type GoalResponse } from '../api/goals'
import { getBodyMetrics, type BodyMetric } from '../api/bodyMetrics'

interface ChartPoint {
  x: number
  y: number
}

function useInView<T extends HTMLElement = HTMLDivElement>(threshold = 0.2) {
  const [node, setNode] = useState<T | null>(null)
  const [inView, setInView] = useState(false)

  const ref = useCallback((element: T | null) => {
    setNode(element)
  }, [])

  useEffect(() => {
    if (!node || inView) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      {
        threshold,
        rootMargin: '0px 0px -30px 0px',
      },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [node, inView, threshold])

  return { ref, inView }
}

function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs >= 11 && abs <= 19) return many
  if (last === 1) return one
  if (last >= 2 && last <= 4) return few
  return many
}

function toLocalDateKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseLocalDateOnly(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatDayMonth(value: string | Date) {
  const d = typeof value === 'string' ? new Date(value) : value
  return d.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
  })
}

function formatShortDayMonth(value: string | Date) {
  const d = typeof value === 'string' ? new Date(value) : value
  return d.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  })
}

function formatShortDate(value: string) {
  return new Date(value).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
  })
}

function formatWeekdayDay(date: Date) {
  const weekday = date
    .toLocaleDateString('ru-RU', { weekday: 'short' })
    .replace('.', '')
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1)
  return `${capitalized} ${date.getDate()}`
}

function formatNumber(value: number, maxDigits = 1) {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: maxDigits,
  }).format(value)
}

function formatGoalValue(value: number) {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 2,
  }).format(value)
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

function formatRemainingDays(dueDate: string | null): string | null {
  if (!dueDate) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = parseLocalDateOnly(dueDate)
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  )

  if (diffDays > 0) {
    return `осталось ${diffDays} ${plural(diffDays, 'день', 'дня', 'дней')}`
  }
  if (diffDays === 0) return 'срок сегодня'
  const overdue = Math.abs(diffDays)
  return `просрочено на ${overdue} ${plural(overdue, 'день', 'дня', 'дней')}`
}

function computeNiceTicks(values: number[]): {
  min: number
  max: number
  ticks: number[]
} {
  if (values.length === 0) {
    return { min: 60, max: 90, ticks: [60, 70, 80, 90] }
  }

  let dataMin = Math.min(...values)
  let dataMax = Math.max(...values)

  if (dataMin === dataMax) {
    dataMin -= 2
    dataMax += 2
  }

  const rawRange = dataMax - dataMin
  const roughStep = rawRange / 4
  const niceSteps = [0.5, 1, 2, 5, 10, 20, 25, 50]
  const step =
    niceSteps.find((s) => s >= roughStep) ?? Math.ceil(roughStep / 10) * 10

  const niceMin = Math.floor(dataMin / step) * step
  let niceMax = Math.ceil(dataMax / step) * step
  if (niceMax === niceMin) niceMax += step

  const ticks: number[] = []
  for (let v = niceMin; v <= niceMax + step * 0.001; v += step) {
    ticks.push(Math.round(v * 100) / 100)
  }

  return { min: niceMin, max: niceMax, ticks }
}

function buildPolylinePath(points: ChartPoint[]): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  return points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ')
}

function AnimatedNumber({
  value,
  decimals,
  suffix = '',
  start = true,
}: {
  value: number
  decimals?: number
  suffix?: string
  start?: boolean
}) {
  const [display, setDisplay] = useState(0)
  const effectiveDecimals = decimals ?? (Number.isInteger(value) ? 0 : 2)

  useEffect(() => {
    if (!start) return

    if (!Number.isFinite(value) || value === 0) {
      setDisplay(0)
      return
    }

    let frameId = 0
    const duration = 800
    const startedAt = performance.now()

    const tick = (now: number) => {
      const elapsed = now - startedAt
      const progress = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(value * eased)

      if (progress < 1) {
        frameId = requestAnimationFrame(tick)
      }
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [value, start])

  return (
    <>
      {formatNumber(display, effectiveDecimals)}
      {suffix}
    </>
  )
}

export default function DashboardPage() {
  const [workouts, setWorkouts] = useState<WorkoutResponse[]>([])
  const [sessions, setSessions] = useState<SessionResponse[]>([])
  const [goals, setGoals] = useState<GoalResponse[]>([])
  const [metrics, setMetrics] = useState<BodyMetric[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null)
  const [hoveredWeightIdx, setHoveredWeightIdx] = useState<number | null>(null)

  const statsReveal = useInView<HTMLElement>(0.1)
  const volumeReveal = useInView<HTMLDivElement>(0.2)
  const heatmapReveal = useInView<HTMLDivElement>(0.2)
  const weightReveal = useInView<HTMLDivElement>(0.2)
  const muscleReveal = useInView<HTMLDivElement>(0.2)
  const goalsReveal = useInView<HTMLDivElement>(0.2)

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true)
        setError('')

        const [workoutsData, sessionsData, goalsData, metricsData] =
          await Promise.all([
            getWorkouts(),
            getSessions(),
            getGoals(),
            getBodyMetrics(),
          ])

        setWorkouts(workoutsData)
        setSessions(sessionsData)
        setGoals(goalsData)
        setMetrics(metricsData)
      } catch {
        setError(
          'Не удалось загрузить статистику. Попробуйте обновить страницу.',
        )
      } finally {
        setLoading(false)
      }
    }

    void loadDashboard()
  }, [])

  const activeSession = useMemo(
    () => sessions.find((session) => session.finishedAt === null) ?? null,
    [sessions],
  )

  const nextWorkout = useMemo(() => {
    if (workouts.length === 0) return null

    const orderedWorkouts = [...workouts].sort((a, b) => a.id - b.id)

    if (activeSession?.workoutId) {
      const current = orderedWorkouts.find(
        (w) => w.id === activeSession.workoutId,
      )
      if (current) return current
    }

    const sortedSessionsDesc = [...sessions].sort(
      (a, b) =>
        new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
    )

    const lastPlannedSession = sortedSessionsDesc.find(
      (s) =>
        s.workoutId !== null &&
        orderedWorkouts.some((w) => w.id === s.workoutId),
    )

    if (!lastPlannedSession) {
      return orderedWorkouts[0]
    }

    const lastIndex = orderedWorkouts.findIndex(
      (w) => w.id === lastPlannedSession.workoutId,
    )
    return orderedWorkouts[(lastIndex + 1) % orderedWorkouts.length]
  }, [workouts, sessions, activeSession])

  const weekStart = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - 6)
    return d
  }, [])

  const weekSessions = useMemo(
    () =>
      sessions.filter(
        (session) =>
          new Date(session.startedAt).getTime() >= weekStart.getTime(),
      ),
    [sessions, weekStart],
  )

  const weekCompletedSessions = useMemo(
    () => weekSessions.filter((session) => session.finishedAt !== null),
    [weekSessions],
  )

  const weekCompletedSets = useMemo(
    () =>
      weekSessions.flatMap((session) =>
        session.sets.filter((set) => set.completed),
      ),
    [weekSessions],
  )

  const sortedMetricsDesc = useMemo(
    () =>
      [...metrics]
        .filter((metric) => metric.weightKg !== null)
        .sort(
          (a, b) =>
            new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime(),
        ),
    [metrics],
  )

  const sortedMetricsAsc = useMemo(
    () => [...sortedMetricsDesc].reverse(),
    [sortedMetricsDesc],
  )

  const latestMetric = sortedMetricsDesc[0] ?? null
  const previousMetric = sortedMetricsDesc[1] ?? null

  const weightToPreviousDiff = useMemo(() => {
    if (!latestMetric?.weightKg || !previousMetric?.weightKg) return null
    return latestMetric.weightKg - previousMetric.weightKg
  }, [latestMetric, previousMetric])

  const primaryActiveGoal = useMemo(
    () => goals.find((goal) => !goal.completed) ?? null,
    [goals],
  )

  const dailyVolumeSeries = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayKey = toLocalDateKey(today)

    const volumeByDay = new Map<
      string,
      { volume: number; setsCount: number; sessionsCount: number }
    >()

    for (const session of weekSessions) {
      const key = toLocalDateKey(session.startedAt)
      const prev = volumeByDay.get(key) ?? {
        volume: 0,
        setsCount: 0,
        sessionsCount: 0,
      }
      const completed = session.sets.filter((s) => s.completed)
      const sessionVolume = completed.reduce(
        (sum, s) => sum + (s.weightKg ?? 0) * s.reps,
        0,
      )

      volumeByDay.set(key, {
        volume: prev.volume + sessionVolume,
        setsCount: prev.setsCount + completed.length,
        sessionsCount: prev.sessionsCount + 1,
      })
    }

    const days: {
      key: string
      label: string
      fullDate: string
      volume: number
      setsCount: number
      sessionsCount: number
      isToday: boolean
    }[] = []

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      const key = toLocalDateKey(d)
      const data = volumeByDay.get(key) ?? {
        volume: 0,
        setsCount: 0,
        sessionsCount: 0,
      }
      days.push({
        key,
        label: formatWeekdayDay(d),
        fullDate: formatDayMonth(d),
        volume: data.volume,
        setsCount: data.setsCount,
        sessionsCount: data.sessionsCount,
        isToday: key === todayKey,
      })
    }

    const firstNonZero = days.findIndex(
      (d) => d.volume > 0 || d.sessionsCount > 0,
    )
    if (firstNonZero > 0) {
      const startIndex = Math.min(firstNonZero, days.length - 4)
      return days.slice(Math.max(0, startIndex))
    }

    return days.slice(-4)
  }, [weekSessions])

  const dailyVolumeTotal = useMemo(
    () => dailyVolumeSeries.reduce((sum, d) => sum + d.volume, 0),
    [dailyVolumeSeries],
  )

  const maxDailyVolume = useMemo(
    () => Math.max(...dailyVolumeSeries.map((d) => d.volume), 10),
    [dailyVolumeSeries],
  )

  const calendar4Weeks = useMemo(() => {
    const counts = new Map<string, number>()
    for (const session of sessions) {
      const key = toLocalDateKey(session.startedAt)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayTime = today.getTime()

    const dow = (today.getDay() + 6) % 7
    const weekEnd = new Date(today)
    weekEnd.setDate(today.getDate() + (6 - dow))

    const gridStart = new Date(weekEnd)
    gridStart.setDate(weekEnd.getDate() - 27)

    const cells: {
      key: string
      dayNumber: number
      label: string
      count: number
      level: number
      isToday: boolean
      isFuture: boolean
    }[] = []

    let totalIn4Weeks = 0

    for (let i = 0; i < 28; i++) {
      const d = new Date(gridStart)
      d.setDate(gridStart.getDate() + i)
      const time = d.getTime()
      const key = toLocalDateKey(d)
      const isFuture = time > todayTime
      const count = isFuture ? 0 : (counts.get(key) ?? 0)
      totalIn4Weeks += count
      const level = count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : 3

      cells.push({
        key,
        dayNumber: d.getDate(),
        label: formatDayMonth(d),
        count,
        level,
        isToday: time === todayTime,
        isFuture,
      })
    }

    return { cells, totalIn4Weeks }
  }, [sessions])

  const weightSvg = useMemo(() => {
    const width = 920
    const height = 220
    const padLeft = 54
    const padRight = 28
    const padTop = 20
    const padBottom = 34
    const plotW = width - padLeft - padRight
    const plotH = height - padTop - padBottom

    const values = sortedMetricsAsc.map((m) => m.weightKg as number)
    const { min, max, ticks } = computeNiceTicks(values)
    const timestamps = sortedMetricsAsc.map((m) =>
      new Date(m.measuredAt).getTime(),
    )
    const minT = timestamps[0] ?? 0
    const maxT = timestamps[timestamps.length - 1] ?? 0
    const hasTimeSpan = maxT > minT

    const points: ChartPoint[] = sortedMetricsAsc.map((item, idx) => {
      const weight = item.weightKg as number
      let x = padLeft + plotW / 2

      if (sortedMetricsAsc.length > 1) {
        x = hasTimeSpan
          ? padLeft + ((timestamps[idx] - minT) / (maxT - minT)) * plotW
          : padLeft + (idx / (sortedMetricsAsc.length - 1)) * plotW
      }

      const ratio = (weight - min) / (max - min)
      const y = padTop + plotH - ratio * plotH
      return { x, y }
    })

    const visibleLabelIndices = new Set<number>()
    let lastX = -Infinity
    for (let i = 0; i < points.length; i++) {
      if (points[i].x - lastX >= 56) {
        visibleLabelIndices.add(i)
        lastX = points[i].x
      }
    }
    if (points.length > 0) {
      visibleLabelIndices.add(points.length - 1)
    }

    const totalDelta =
      values.length >= 2 ? values[values.length - 1] - values[0] : null
    const firstDate = sortedMetricsAsc[0]?.measuredAt ?? null

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      plotH,
      baseY: padTop + plotH,
      min,
      max,
      ticks,
      points,
      visibleLabelIndices,
      linePath: buildPolylinePath(points),
      totalDelta,
      firstDate,
    }
  }, [sortedMetricsAsc])

  const muscleDistributionWeek = useMemo(() => {
    const map = new Map<string, { sets: number; volume: number }>()

    for (const set of weekCompletedSets) {
      const group = set.muscleGroup || 'Другое'
      const prev = map.get(group) ?? { sets: 0, volume: 0 }
      map.set(group, {
        sets: prev.sets + 1,
        volume: prev.volume + (set.weightKg ?? 0) * set.reps,
      })
    }

    const items = Array.from(map.entries())
      .map(([group, data]) => ({ group, ...data }))
      .sort((a, b) => b.sets - a.sets)
      .slice(0, 5)

    const maxSets = items[0]?.sets ?? 1
    return items.map((item) => ({
      ...item,
      percent: Math.round((item.sets / maxSets) * 100),
    }))
  }, [weekCompletedSets])

  const recentSessionsWithSets = useMemo(
    () =>
      [...sessions]
        .filter((session) => session.sets.length > 0)
        .sort(
          (a, b) =>
            new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
        )
        .slice(0, 3)
        .map((session) => {
          const completed = session.sets.filter((s) => s.completed)
          const volume = completed.reduce(
            (sum, s) => sum + (s.weightKg ?? 0) * s.reps,
            0,
          )
          return {
            ...session,
            volume,
            completedSetsCount: completed.length,
            duration: formatDuration(session.startedAt, session.finishedAt),
          }
        }),
    [sessions],
  )

  const todaySubtitle = useMemo(() => {
    const str = new Date().toLocaleDateString('ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
    return str.charAt(0).toUpperCase() + str.slice(1)
  }, [])

  const activeWeightPoint =
    hoveredWeightIdx !== null ? sortedMetricsAsc[hoveredWeightIdx] : null
  const activeBarDay =
    hoveredDayIdx !== null ? dailyVolumeSeries[hoveredDayIdx] : null

  return (
    <AppLayout title="Обзор">
      <div className="dashboard-page">
        <p className="dashboard-date-subtitle">{todaySubtitle}</p>

        {loading ? (
          <div className="dashboard-message">Загрузка аналитики...</div>
        ) : error ? (
          <div className="dashboard-error">{error}</div>
        ) : (
          <>
            {/* следующая тренировка */}
            <section className="dashboard-next-card">
              <div className="dashboard-next-content">
                <span className="dashboard-next-eyebrow">
                  {activeSession
                    ? 'Идёт активная тренировка'
                    : 'Следующая по плану'}
                </span>

                {nextWorkout ? (
                  <>
                    <h2 className="dashboard-next-title">
                      {activeSession?.workoutName || nextWorkout.name}
                    </h2>

                    {nextWorkout.exercises.length > 0 ? (
                      <ul className="dashboard-next-exercises">
                        {nextWorkout.exercises
                          .slice()
                          .sort((a, b) => a.position - b.position)
                          .map((ex) => {
                            const reps =
                              ex.targetRepsMin != null &&
                              ex.targetRepsMax != null &&
                              ex.targetRepsMin !== ex.targetRepsMax
                                ? `${ex.targetRepsMin}–${ex.targetRepsMax}`
                                : ex.targetRepsMin ?? ex.targetRepsMax ?? null

                            return (
                              <li key={ex.id} className="dashboard-next-exercise">
                                <span>{ex.exerciseName}</span>
                                <span>
                                  {ex.targetSets}
                                  {reps !== null ? ` × ${reps}` : ' подх.'}
                                  {ex.targetWeightKg != null &&
                                  ex.targetWeightKg > 0
                                    ? `, ${formatNumber(ex.targetWeightKg)} кг`
                                    : ''}
                                </span>
                              </li>
                            )
                          })}
                      </ul>
                    ) : (
                      <p className="dashboard-next-empty">
                        В этом плане пока нет упражнений.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <h2 className="dashboard-next-title">
                      Создайте первый план тренировки
                    </h2>
                    <p className="dashboard-next-empty">
                      Добавьте упражнения и целевые подходы в разделе
                      «Тренировки».
                    </p>
                  </>
                )}
              </div>

              <div className="dashboard-next-action">
                {nextWorkout ? (
                  <Link
                    to={
                      activeSession
                        ? '/sessions'
                        : `/sessions?workoutId=${nextWorkout.id}`
                    }
                    className="primary-button dashboard-next-btn"
                  >
                    <Play size={16} />
                    {activeSession
                      ? 'Продолжить тренировку'
                      : 'Начать тренировку'}
                  </Link>
                ) : (
                  <Link
                    to="/workouts"
                    className="primary-button dashboard-next-btn"
                  >
                    Создать план
                  </Link>
                )}
              </div>
            </section>

            {/* 4 показателя с анимацией */}
            <section
              ref={statsReveal.ref}
              className={`kpi-grid-4${statsReveal.inView ? ' is-visible' : ''}`}
            >
              <div className="kpi-card">
                <div className="kpi-label">Тренировки за неделю</div>
                <div className="kpi-value">
                  <AnimatedNumber
                    value={weekSessions.length}
                    decimals={0}
                    start={statsReveal.inView}
                  />
                </div>
                <div className="kpi-sub">
                  Завершено:{' '}
                  <AnimatedNumber
                    value={weekCompletedSessions.length}
                    decimals={0}
                    start={statsReveal.inView}
                  />
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">Подходы за неделю</div>
                <div className="kpi-value">
                  <AnimatedNumber
                    value={weekCompletedSets.length}
                    decimals={0}
                    start={statsReveal.inView}
                  />
                </div>
                <div className="kpi-sub">Выполнено за 7 дней</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">Вес тела</div>
                <div className="kpi-value">
                  {latestMetric?.weightKg != null ? (
                    <AnimatedNumber
                      value={latestMetric.weightKg}
                      decimals={Number.isInteger(latestMetric.weightKg) ? 0 : 1}
                      suffix=" кг"
                      start={statsReveal.inView}
                    />
                  ) : (
                    '—'
                  )}
                </div>
                <div className="kpi-sub">
                  {weightToPreviousDiff !== null && previousMetric
                    ? `${weightToPreviousDiff > 0 ? '+' : ''}${formatNumber(
                        weightToPreviousDiff,
                        1,
                      )} кг к замеру ${formatDayMonth(previousMetric.measuredAt)}`
                    : latestMetric
                      ? `замер ${formatDayMonth(latestMetric.measuredAt)}`
                      : 'нет замеров'}
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">
                  {primaryActiveGoal
                    ? `Цель: ${primaryActiveGoal.title}`
                    : 'Активная цель'}
                </div>
                {primaryActiveGoal ? (
                  (() => {
                    const progress =
                      primaryActiveGoal.targetValue > 0
                        ? Math.min(
                            100,
                            Math.max(
                              0,
                              (primaryActiveGoal.currentValue /
                                primaryActiveGoal.targetValue) *
                                100,
                            ),
                          )
                        : 0
                    const remaining = formatRemainingDays(
                      primaryActiveGoal.dueDate,
                    )

                    return (
                      <>
                        <div className="kpi-value">
                          <AnimatedNumber
                            value={primaryActiveGoal.currentValue}
                            start={statsReveal.inView}
                          />{' '}
                          / {formatGoalValue(primaryActiveGoal.targetValue)}{' '}
                          {primaryActiveGoal.unit}
                        </div>
                        <div className="kpi-goal-track">
                          <div
                            className="kpi-goal-fill"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <div className="kpi-sub">
                          <AnimatedNumber
                            value={Math.round(progress)}
                            decimals={0}
                            suffix="%"
                            start={statsReveal.inView}
                          />
                          {remaining ? `, ${remaining}` : ''}
                        </div>
                      </>
                    )
                  })()
                ) : (
                  <>
                    <div className="kpi-value">Нет активных</div>
                    <div className="kpi-sub">
                      <Link to="/goals">Добавить цель →</Link>
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* столбцы объёма по дням и календарь за 4 недели */}
            <section className="dashboard-charts-grid">
              <div
                ref={volumeReveal.ref}
                className={`dashboard-panel dashboard-chart-card${
                  volumeReveal.inView ? ' is-visible' : ''
                }`}
              >
                <div className="dashboard-panel-header">
                  <h2>Объём по дням, кг</h2>
                  <span className="panel-meta-badge">
                    {activeBarDay
                      ? `${activeBarDay.fullDate}: ${formatNumber(
                          activeBarDay.volume,
                        )} кг (${activeBarDay.setsCount} подх.)`
                      : `Всего: ${formatNumber(dailyVolumeTotal)} кг`}
                  </span>
                </div>

                {dailyVolumeSeries.every((d) => d.volume === 0) ? (
                  <p className="dashboard-empty">
                    За последние 7 дней ещё нет выполненных подходов с весом.
                  </p>
                ) : (
                  <div className="bar-chart-wrap">
                    <div className="bar-chart-columns">
                      {dailyVolumeSeries.map((day, idx) => {
                        const heightPct =
                          day.volume > 0
                            ? Math.max(
                                8,
                                Math.round((day.volume / maxDailyVolume) * 100),
                              )
                            : 2

                        return (
                          <div
                            key={day.key}
                            className={`bar-col${
                              hoveredDayIdx === idx ? ' hovered' : ''
                            }`}
                            onMouseEnter={() => setHoveredDayIdx(idx)}
                            onMouseLeave={() => setHoveredDayIdx(null)}
                          >
                            <span className="bar-col-value">
                              {formatNumber(day.volume)}
                            </span>
                            <div className="bar-col-track">
                              <div
                                className={`bar-col-fill${
                                  day.volume === 0 ? ' zero' : ''
                                }`}
                                style={{
                                  height: `${heightPct}%`,
                                  transitionDelay: `${100 + idx * 70}ms`,
                                }}
                              />
                            </div>
                            <span
                              className={`bar-col-label${
                                day.isToday ? ' today' : ''
                              }`}
                            >
                              {day.label}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div
                ref={heatmapReveal.ref}
                className={`dashboard-panel dashboard-chart-card${
                  heatmapReveal.inView ? ' is-visible' : ''
                }`}
              >
                <div className="dashboard-panel-header">
                  <h2>Регулярность</h2>
                  <span className="panel-meta-badge">4 недели</span>
                </div>

                <div className="heatmap-weekdays">
                  <span>Пн</span>
                  <span>Вт</span>
                  <span>Ср</span>
                  <span>Чт</span>
                  <span>Пт</span>
                  <span>Сб</span>
                  <span>Вс</span>
                </div>

                <div className="heatmap-grid">
                  {calendar4Weeks.cells.map((day, idx) => (
                    <div
                      key={day.key}
                      className={`heat-cell level-${day.level}${
                        day.isToday ? ' is-today' : ''
                      }${day.isFuture ? ' is-future' : ''}`}
                      title={`${day.label}: ${day.count} ${plural(
                        day.count,
                        'тренировка',
                        'тренировки',
                        'тренировок',
                      )}`}
                      style={{ transitionDelay: `${idx * 15}ms` }}
                    >
                      {day.dayNumber}
                    </div>
                  ))}
                </div>

                <p className="heatmap-caption">
                  {calendar4Weeks.totalIn4Weeks}{' '}
                  {plural(
                    calendar4Weeks.totalIn4Weeks,
                    'тренировка',
                    'тренировки',
                    'тренировок',
                  )}{' '}
                  за последние 4 недели
                </p>
              </div>
            </section>

            {/* широкий график веса тела */}
            <section className="dashboard-section-block">
              <div
                ref={weightReveal.ref}
                className={`dashboard-panel dashboard-chart-card dashboard-panel-wide${
                  weightReveal.inView ? ' is-visible' : ''
                }`}
              >
                <div className="dashboard-panel-header">
                  <div className="weight-header-left">
                    <h2>График веса тела</h2>
                    <span className="panel-meta-badge">
                      {sortedMetricsAsc.length}{' '}
                      {plural(
                        sortedMetricsAsc.length,
                        'замер',
                        'замера',
                        'замеров',
                      )}
                    </span>
                  </div>

                  {weightSvg.totalDelta !== null && weightSvg.firstDate ? (
                    <span
                      className={`weight-delta-badge ${
                        weightSvg.totalDelta <= 0 ? 'down' : 'up'
                      }`}
                    >
                      {weightSvg.totalDelta > 0 ? '+' : ''}
                      {formatNumber(weightSvg.totalDelta, 1)} кг с{' '}
                      {formatShortDayMonth(weightSvg.firstDate)}
                    </span>
                  ) : (
                    <Link to="/body-metrics">Замеры →</Link>
                  )}
                </div>

                {sortedMetricsAsc.length === 0 ? (
                  <p className="dashboard-empty">
                    Нет замеров веса. Добавьте первый замер в разделе «Замеры
                    тела».
                  </p>
                ) : (
                  <div className="chart-container">
                    <div className="chart-tooltip-slot">
                      {activeWeightPoint ? (
                        <div className="chart-live-readout teal">
                          <strong>
                            {formatNumber(activeWeightPoint.weightKg ?? 0, 1)}{' '}
                            кг
                          </strong>
                          <span>
                            {formatDate(activeWeightPoint.measuredAt)}
                          </span>
                        </div>
                      ) : (
                        <span className="chart-hint">
                          Наведите на точку для точной даты и значения замера
                        </span>
                      )}
                    </div>

                    <svg
                      viewBox={`0 0 ${weightSvg.width} ${weightSvg.height}`}
                      className="svg-chart"
                      role="img"
                      aria-label="График веса тела"
                    >
                      {weightSvg.ticks.map((tickVal) => {
                        const ratio =
                          (tickVal - weightSvg.min) /
                          (weightSvg.max - weightSvg.min)
                        const y =
                          weightSvg.padTop +
                          weightSvg.plotH -
                          ratio * weightSvg.plotH

                        return (
                          <g key={tickVal}>
                            <line
                              x1={weightSvg.padLeft}
                              x2={weightSvg.width - weightSvg.padRight}
                              y1={y}
                              y2={y}
                              className="chart-grid-line"
                            />
                            <text
                              x={weightSvg.padLeft - 10}
                              y={y + 4}
                              textAnchor="end"
                              className="chart-axis-label"
                            >
                              {formatNumber(tickVal, 1)}
                            </text>
                          </g>
                        )
                      })}

                      <path
                        d={weightSvg.linePath}
                        fill="none"
                        stroke="var(--teal)"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        pathLength={1}
                        className="chart-line-animate"
                      />

                      {weightSvg.points.map((pt, idx) => {
                        const isHovered = hoveredWeightIdx === idx
                        const metric = sortedMetricsAsc[idx]
                        const showLabel = weightSvg.visibleLabelIndices.has(idx)

                        return (
                          <g key={metric.id}>
                            {showLabel && (
                              <text
                                x={pt.x}
                                y={weightSvg.height - 8}
                                textAnchor="middle"
                                className="chart-axis-label"
                              >
                                {formatShortDate(metric.measuredAt)}
                              </text>
                            )}

                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isHovered ? 6 : 4.5}
                              className={`chart-dot teal${
                                isHovered ? ' hovered' : ''
                              }`}
                              style={{ animationDelay: `${160 + idx * 80}ms` }}
                            />

                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={18}
                              fill="transparent"
                              className="chart-hit-area"
                              onMouseEnter={() => setHoveredWeightIdx(idx)}
                              onMouseLeave={() => setHoveredWeightIdx(null)}
                            />
                          </g>
                        )
                      })}
                    </svg>
                  </div>
                )}
              </div>
            </section>

            {/* группы мышц и цели */}
            <section className="dashboard-content-grid">
              <div
                ref={muscleReveal.ref}
                className={`dashboard-panel dashboard-chart-card${
                  muscleReveal.inView ? ' is-visible' : ''
                }`}
              >
                <div className="dashboard-panel-header">
                  <h2>Группы мышц</h2>
                  <span className="panel-meta-badge">за неделю</span>
                </div>

                {muscleDistributionWeek.length === 0 ? (
                  <p className="dashboard-empty">
                    За последние 7 дней ещё нет выполненных подходов.
                  </p>
                ) : (
                  <div className="muscle-bars-list">
                    {muscleDistributionWeek.map((item, idx) => (
                      <div className="muscle-bar-row" key={item.group}>
                        <div className="muscle-bar-meta">
                          <strong>{item.group}</strong>
                          <span>
                            {item.sets}{' '}
                            {plural(item.sets, 'подход', 'подхода', 'подходов')}{' '}
                            · {formatNumber(item.volume)} кг
                          </span>
                        </div>
                        <div className="muscle-bar-track">
                          <div
                            className="muscle-bar-fill"
                            style={{
                              width: `${item.percent}%`,
                              transitionDelay: `${120 + idx * 85}ms`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                ref={goalsReveal.ref}
                className={`dashboard-panel${
                  goalsReveal.inView ? ' is-visible' : ''
                }`}
              >
                <div className="dashboard-panel-header">
                  <h2>Цели</h2>
                  <Link to="/goals">Все цели →</Link>
                </div>

                {goals.length === 0 ? (
                  <p className="dashboard-empty">
                    Пока нет целей. Создайте первую!
                  </p>
                ) : (
                  <div className="dashboard-list">
                    {goals.map((goal, idx) => {
                      if (goal.completed) {
                        return (
                          <div className="dashboard-goal-done-row" key={goal.id}>
                            <span className="dashboard-goal-done-icon">
                              <Check size={14} />
                            </span>
                            <strong className="dashboard-goal-done-title">
                              {goal.title}
                            </strong>
                            <span className="dashboard-goal-done-badge">
                              {formatGoalValue(goal.targetValue)} {goal.unit} ·
                              100%
                            </span>
                          </div>
                        )
                      }

                      const progress =
                        goal.targetValue > 0
                          ? Math.min(
                              100,
                              Math.max(
                                0,
                                (goal.currentValue / goal.targetValue) * 100,
                              ),
                            )
                          : 0

                      const remaining = formatRemainingDays(goal.dueDate)

                      return (
                        <div className="dashboard-goal" key={goal.id}>
                          <div className="dashboard-goal-heading">
                            <strong>{goal.title}</strong>
                            <span>{Math.round(progress)}%</span>
                          </div>
                          <div className="dashboard-progress">
                            <div
                              className="dashboard-progress-fill scroll-fill"
                              style={{
                                width: `${progress}%`,
                                transitionDelay: `${120 + idx * 85}ms`,
                              }}
                            />
                          </div>
                          <span className="dashboard-goal-details">
                            {formatGoalValue(goal.currentValue)} /{' '}
                            {formatGoalValue(goal.targetValue)} {goal.unit}
                            {remaining ? ` · ${remaining}` : ''}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* 3 последние тренировки */}
            <section className="dashboard-panel dashboard-panel-wide">
              <div className="dashboard-panel-header">
                <h2>Последние тренировки</h2>
                <Link to="/sessions">Все сессии →</Link>
              </div>

              {recentSessionsWithSets.length === 0 ? (
                <p className="dashboard-empty">
                  Пока нет тренировок с записанными подходами.
                </p>
              ) : (
                <div className="dashboard-sessions-list">
                  {recentSessionsWithSets.map((session) => (
                    <div className="dashboard-session-row" key={session.id}>
                      <div className="dashboard-session-main">
                        <div className="dashboard-list-icon">
                          <Dumbbell size={17} />
                        </div>
                        <div>
                          <strong>
                            {session.workoutName || 'Свободная тренировка'}
                          </strong>
                          <span>{formatDate(session.startedAt)}</span>
                        </div>
                      </div>

                      <div className="dashboard-session-metrics">
                        <span className="dashboard-session-stat">
                          Объём: <b>{formatNumber(session.volume)} кг</b>
                        </span>
                        <span className="dashboard-session-stat">
                          <Clock size={14} />
                          {session.duration}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppLayout>
  )
}