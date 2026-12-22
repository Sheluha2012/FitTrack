import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import AppLayout from '../components/AppLayout'
import {
  getBodyMetrics,
  createBodyMetric,
  updateBodyMetric,
  deleteBodyMetric,
  type BodyMetric,
  type BodyMetricRequest,
} from '../api/bodyMetrics'
import { useConfirm } from '../context/ConfirmContext'

interface ChartPoint {
  x: number
  y: number
}

type ChartPeriod = '7d' | '30d' | 'all'

const emptyForm = {
  weightKg: '',
  heightCm: '',
}

function useInView<T extends HTMLElement = HTMLDivElement>(threshold = 0.15) {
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
        rootMargin: '0px 0px -25px 0px',
      },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [node, inView, threshold])

  return { ref, inView }
}

function formatNumber(value: number, maxDigits = 1): string {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: maxDigits,
  }).format(value)
}

function formatDate(date: string): string {
  return new Date(date).toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatShortDate(date: string): string {
  return new Date(date).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
  })
}

function formatShortDayMonth(date: string): string {
  return new Date(date).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  })
}

function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs >= 11 && abs <= 19) return many
  if (last === 1) return one
  if (last >= 2 && last <= 4) return few
  return many
}

function getBmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'Недостаточный вес'
  if (bmi < 25) return 'Норма'
  if (bmi < 30) return 'Избыточный вес'
  return 'Ожирение'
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
  const effectiveDecimals = decimals ?? (Number.isInteger(value) ? 0 : 1)

  useEffect(() => {
    if (!start) return

    if (!Number.isFinite(value) || value === 0) {
      setDisplay(0)
      return
    }

    let frameId = 0
    const duration = 780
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

export default function BodyMetricsPage() {
  const [metrics, setMetrics] = useState<BodyMetric[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [period, setPeriod] = useState<ChartPeriod>('all')
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const overviewReveal = useInView<HTMLElement>(0.1)
  const chartReveal = useInView<HTMLElement>(0.2)

  const loadMetrics = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getBodyMetrics()
      setMetrics(data)
    } catch {
      setError('Не удалось загрузить историю замеров.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadMetrics()
  }, [])

  useEffect(() => {
    if (!success) return
    const id = window.setTimeout(() => setSuccess(''), 3000)
    return () => window.clearTimeout(id)
  }, [success])

  const sortedDesc = useMemo(
    () =>
      [...metrics].sort(
        (a, b) =>
          new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime(),
      ),
    [metrics],
  )

  const latestWeightMetric = useMemo(
    () => sortedDesc.find((m) => m.weightKg !== null) ?? null,
    [sortedDesc],
  )

  const previousWeightMetric = useMemo(() => {
    if (!latestWeightMetric) return null
    return (
      sortedDesc.find(
        (m) => m.id !== latestWeightMetric.id && m.weightKg !== null,
      ) ?? null
    )
  }, [sortedDesc, latestWeightMetric])

  const latestHeightMetric = useMemo(
    () => sortedDesc.find((m) => m.heightCm !== null) ?? null,
    [sortedDesc],
  )

  const latestWeightDelta = useMemo(() => {
    if (!latestWeightMetric?.weightKg || !previousWeightMetric?.weightKg) {
      return null
    }
    return latestWeightMetric.weightKg - previousWeightMetric.weightKg
  }, [latestWeightMetric, previousWeightMetric])

  const latestBmi = useMemo(() => {
    if (!latestWeightMetric?.weightKg || !latestHeightMetric?.heightCm) {
      return null
    }
    const heightM = latestHeightMetric.heightCm / 100
    if (heightM <= 0) return null
    return latestWeightMetric.weightKg / (heightM * heightM)
  }, [latestWeightMetric, latestHeightMetric])

  const chartMetrics = useMemo(() => {
    const withWeight = sortedDesc
      .filter((m) => m.weightKg !== null)
      .slice()
      .reverse()

    if (period === 'all') return withWeight

    const days = period === '7d' ? 6 : 29
    const cutoff = new Date()
    cutoff.setHours(0, 0, 0, 0)
    cutoff.setDate(cutoff.getDate() - days)

    return withWeight.filter(
      (m) => new Date(m.measuredAt).getTime() >= cutoff.getTime(),
    )
  }, [sortedDesc, period])

  const weightSvg = useMemo(() => {
    const width = 920
    const height = 220
    const padLeft = 54
    const padRight = 28
    const padTop = 20
    const padBottom = 34
    const plotW = width - padLeft - padRight
    const plotH = height - padTop - padBottom

    const values = chartMetrics.map((m) => m.weightKg as number)
    const { min, max, ticks } = computeNiceTicks(values)
    const timestamps = chartMetrics.map((m) =>
      new Date(m.measuredAt).getTime(),
    )
    const minT = timestamps[0] ?? 0
    const maxT = timestamps[timestamps.length - 1] ?? 0
    const hasTimeSpan = maxT > minT

    const points: ChartPoint[] = chartMetrics.map((item, idx) => {
      const weight = item.weightKg as number
      let x = padLeft + plotW / 2

      if (chartMetrics.length > 1) {
        x = hasTimeSpan
          ? padLeft + ((timestamps[idx] - minT) / (maxT - minT)) * plotW
          : padLeft + (idx / (chartMetrics.length - 1)) * plotW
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
    const firstDate = chartMetrics[0]?.measuredAt ?? null

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      plotH,
      min,
      max,
      ticks,
      points,
      visibleLabelIndices,
      linePath: buildPolylinePath(points),
      totalDelta,
      firstDate,
    }
  }, [chartMetrics])

  const historyWithDeltas = useMemo(() => {
    return sortedDesc.map((metric, idx) => {
      let delta: number | null = null
      if (metric.weightKg !== null) {
        const prev = sortedDesc
          .slice(idx + 1)
          .find((item) => item.weightKg !== null)
        if (prev?.weightKg != null) {
          delta = metric.weightKg - prev.weightKg
        }
      }
      return { metric, delta }
    })
  }, [sortedDesc])

  const activePoint = hoveredIdx !== null ? chartMetrics[hoveredIdx] : null

  const openCreateForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const openEditForm = (metric: BodyMetric) => {
    setForm({
      weightKg: metric.weightKg?.toString() ?? '',
      heightCm: metric.heightCm?.toString() ?? '',
    })
    setEditingId(metric.id)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    setError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const weightKg = form.weightKg.trim() === '' ? null : Number(form.weightKg)
    const heightCm = form.heightCm.trim() === '' ? null : Number(form.heightCm)

    if (weightKg === null && heightCm === null) {
      setError('Укажите хотя бы один показатель.')
      return
    }

    if (
      weightKg !== null &&
      (!Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 500)
    ) {
      setError('Вес должен быть от 0.1 до 500 кг.')
      return
    }

    if (
      heightCm !== null &&
      (!Number.isFinite(heightCm) || heightCm < 30 || heightCm > 300)
    ) {
      setError('Рост должен быть от 30 до 300 см.')
      return
    }

    const request: BodyMetricRequest = {
      weightKg,
      heightCm,
    }

    try {
      setSaving(true)

      if (editingId !== null) {
        await updateBodyMetric(editingId, request)
        setSuccess('Замер обновлён.')
      } else {
        await createBodyMetric(request)
        setSuccess('Замер добавлен.')
      }

      closeForm()
      await loadMetrics()
    } catch {
      setError('Не удалось сохранить замер. Проверьте введённые данные.')
    } finally {
      setSaving(false)
    }
  }

  const confirm = useConfirm()

  const handleDelete = async (id: number) => {
    const confirmed = await confirm({
      title: 'Удалить замер?',
      message: 'Выбранная запись замера будет удалена из истории.',
      confirmText: 'Удалить',
      tone: 'danger',
    })

    if (!confirmed) return

    try {
      setError('')
      setSuccess('')
      await deleteBodyMetric(id)
      setMetrics((current) => current.filter((m) => m.id !== id))
      setSuccess('Замер удалён.')
      if (editingId === id) {
        closeForm()
      }
    } catch {
      setError('Не удалось удалить замер.')
    }
  }

  return (
    <AppLayout title="Замеры тела">
      <div className="body-metrics-page">
        <div className="body-metrics-toolbar">
          <p className="body-metrics-subtitle">
            Отслеживайте динамику веса, роста и индекса массы тела.
          </p>

          <button
            type="button"
            className="primary-button"
            onClick={openCreateForm}
          >
            <Plus size={18} />
            Добавить замер
          </button>
        </div>

        {error && (
          <div className="body-metrics-error">
            {error}
            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Закрыть"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="success-message body-metrics-success">
            {success}
            <button
              type="button"
              onClick={() => setSuccess('')}
              aria-label="Закрыть"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className={`body-metrics-form-collapse${showForm ? ' is-open' : ''}`}>
          <div className="body-metrics-form-inner">
            <section className="body-metrics-form-card">
              <div className="body-metrics-form-heading">
                <h2>
                  {editingId !== null ? 'Редактировать замер' : 'Новый замер'}
                </h2>
                <button
                  type="button"
                  className="icon-button"
                  onClick={closeForm}
                  aria-label="Закрыть"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="body-metrics-form-grid">
                  <label>
                    Вес (кг)
                    <input
                      type="number"
                      min="0.1"
                      max="500"
                      step="0.01"
                      placeholder="Например, 75.5"
                      value={form.weightKg}
                      onChange={(event) =>
                        setForm({ ...form, weightKg: event.target.value })
                      }
                    />
                  </label>

                  <label>
                    Рост (см)
                    <input
                      type="number"
                      min="30"
                      max="300"
                      step="0.01"
                      placeholder="Например, 180"
                      value={form.heightCm}
                      onChange={(event) =>
                        setForm({ ...form, heightCm: event.target.value })
                      }
                    />
                  </label>
                </div>

                <p className="body-metrics-hint">
                  Можно указать только вес, только рост или оба показателя.
                </p>

                <div className="body-metrics-form-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={closeForm}
                    disabled={saving}
                  >
                    Отмена
                  </button>

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={saving}
                  >
                    {saving ? 'Сохранение...' : 'Сохранить'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>

        <section
          ref={overviewReveal.ref}
          className="body-metrics-overview"
        >
          <div className="body-metric-card">
            <span className="body-metric-label">Последний вес</span>
            <strong>
              {latestWeightMetric?.weightKg != null ? (
                <AnimatedNumber
                  value={latestWeightMetric.weightKg}
                  decimals={
                    Number.isInteger(latestWeightMetric.weightKg) ? 0 : 1
                  }
                  suffix=" кг"
                  start={!loading && overviewReveal.inView}
                />
              ) : (
                '—'
              )}
            </strong>
            <span
              className={`body-metric-sub${
                latestWeightDelta !== null
                  ? latestWeightDelta <= 0
                    ? ' down'
                    : ' up'
                  : ''
              }`}
            >
              {latestWeightDelta !== null
                ? `${latestWeightDelta > 0 ? '+' : ''}${formatNumber(
                    latestWeightDelta,
                    1,
                  )} кг к прошлому замеру`
                : latestWeightMetric
                  ? formatShortDayMonth(latestWeightMetric.measuredAt)
                  : 'нет данных'}
            </span>
          </div>

          <div className="body-metric-card">
            <span className="body-metric-label">Рост</span>
            <strong>
              {latestHeightMetric?.heightCm != null ? (
                <AnimatedNumber
                  value={latestHeightMetric.heightCm}
                  decimals={
                    Number.isInteger(latestHeightMetric.heightCm) ? 0 : 1
                  }
                  suffix=" см"
                  start={!loading && overviewReveal.inView}
                />
              ) : (
                '—'
              )}
            </strong>
            <span className="body-metric-sub">
              {latestHeightMetric
                ? `от ${formatShortDayMonth(latestHeightMetric.measuredAt)}`
                : 'не указан'}
            </span>
          </div>

          <div className="body-metric-card">
            <span className="body-metric-label">Индекс массы тела (ИМТ)</span>
            <strong>
              {latestBmi !== null ? (
                <AnimatedNumber
                  value={latestBmi}
                  decimals={1}
                  start={!loading && overviewReveal.inView}
                />
              ) : (
                '—'
              )}
            </strong>
            <span className="body-metric-sub">
              {latestBmi !== null
                ? getBmiCategory(latestBmi)
                : 'нужны вес и рост'}
            </span>
          </div>

          <div className="body-metric-card">
            <span className="body-metric-label">Всего замеров</span>
            <strong>
              <AnimatedNumber
                value={metrics.length}
                decimals={0}
                start={!loading && overviewReveal.inView}
              />
            </strong>
            <span className="body-metric-sub">
              {sortedDesc[0]
                ? `последний: ${formatShortDayMonth(sortedDesc[0].measuredAt)}`
                : 'история пуста'}
            </span>
          </div>
        </section>

        <section
          ref={chartReveal.ref}
          className={`dashboard-panel body-metrics-chart-card${
            chartReveal.inView ? ' is-visible' : ''
          }`}
        >
          <div className="body-metrics-chart-header">
            <div className="weight-header-left">
              <h2>Динамика веса</h2>
              <span className="panel-meta-badge">
                {chartMetrics.length}{' '}
                {plural(chartMetrics.length, 'замер', 'замера', 'замеров')}
              </span>
              {weightSvg.totalDelta !== null && weightSvg.firstDate && (
                <span
                  className={`weight-delta-badge ${
                    weightSvg.totalDelta <= 0 ? 'down' : 'up'
                  }`}
                >
                  {weightSvg.totalDelta > 0 ? '+' : ''}
                  {formatNumber(weightSvg.totalDelta, 1)} кг с{' '}
                  {formatShortDayMonth(weightSvg.firstDate)}
                </span>
              )}
            </div>

            <div className="body-metrics-period-tabs">
              {(
                [
                  { id: '7d', label: '7 дней' },
                  { id: '30d', label: '30 дней' },
                  { id: 'all', label: 'Всё время' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={period === tab.id ? 'active' : ''}
                  onClick={() => {
                    setHoveredIdx(null)
                    setPeriod(tab.id)
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="dashboard-empty">Загрузка графика...</p>
          ) : chartMetrics.length === 0 ? (
            <p className="dashboard-empty">
              За выбранный период нет замеров веса.
            </p>
          ) : (
            <div className="chart-container">
              <div className="chart-tooltip-slot">
                {activePoint ? (
                  <div className="chart-live-readout teal">
                    <strong>
                      {formatNumber(activePoint.weightKg ?? 0, 1)} кг
                    </strong>
                    <span>{formatDate(activePoint.measuredAt)}</span>
                  </div>
                ) : (
                  <span className="chart-hint">
                    Наведите на точку для точной даты и значения замера
                  </span>
                )}
              </div>

              <svg
                key={`${period}-${chartMetrics.length}`}
                viewBox={`0 0 ${weightSvg.width} ${weightSvg.height}`}
                className="svg-chart"
                role="img"
                aria-label="График веса тела"
              >
                {weightSvg.ticks.map((tickVal) => {
                  const ratio =
                    (tickVal - weightSvg.min) / (weightSvg.max - weightSvg.min)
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
                  const isHovered = hoveredIdx === idx
                  const metric = chartMetrics[idx]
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
                        style={{ animationDelay: `${140 + idx * 75}ms` }}
                      />

                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={18}
                        fill="transparent"
                        className="chart-hit-area"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      />
                    </g>
                  )
                })}
              </svg>
            </div>
          )}
        </section>

        <section className="body-metrics-history">
          <div className="body-metrics-history-header">
            <h2>История замеров</h2>
          </div>

          {loading ? (
            <p className="body-metrics-empty">Загрузка...</p>
          ) : historyWithDeltas.length === 0 ? (
            <div className="body-metrics-empty">
              <h3>Пока нет замеров</h3>
              <p>Добавьте первый замер, чтобы отслеживать свои показатели.</p>
            </div>
          ) : (
            <div className="body-metrics-list">
              {historyWithDeltas.map(({ metric, delta }) => (
                <article className="body-metric-row" key={metric.id}>
                  <div className="body-metric-info">
                    <span className="body-metric-date">
                      {formatDate(metric.measuredAt)}
                    </span>

                    <div className="body-metric-values">
                      {metric.weightKg != null && (
                        <span>
                          <strong>{formatNumber(metric.weightKg, 2)}</strong> кг
                        </span>
                      )}

                      {delta !== null && (
                        <span
                          className={`body-metric-delta ${
                            delta <= 0 ? 'down' : 'up'
                          }`}
                        >
                          {delta > 0 ? '+' : ''}
                          {formatNumber(delta, 1)} кг
                        </span>
                      )}

                      {metric.heightCm != null && (
                        <span>
                          <strong>{formatNumber(metric.heightCm, 1)}</strong> см
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="body-metric-actions">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => openEditForm(metric)}
                      aria-label="Редактировать замер"
                      title="Изменить"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="icon-button danger"
                      onClick={() => void handleDelete(metric.id)}
                      aria-label="Удалить замер"
                      title="Удалить"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  )
}