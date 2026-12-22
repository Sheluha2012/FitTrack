import { useEffect, useState } from 'react'
import {
  Activity,
  Dumbbell,
  Target,
  Weight,
  CalendarDays,
  CheckCircle2,
  Layers,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import { useAuth } from '../context/AuthContext'
import { getWorkouts, type WorkoutResponse } from '../api/workouts'
import { getSessions, type SessionResponse } from '../api/sessions'
import { getGoals, type GoalResponse } from '../api/goals'
import { getBodyMetrics, type BodyMetric } from '../api/bodyMetrics'

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 1,
  }).format(value)
}

export default function DashboardPage() {
  const { user } = useAuth()

  const [workouts, setWorkouts] = useState<WorkoutResponse[]>([])
  const [sessions, setSessions] = useState<SessionResponse[]>([])
  const [goals, setGoals] = useState<GoalResponse[]>([])
  const [metrics, setMetrics] = useState<BodyMetric[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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
        setError('Не удалось загрузить статистику. Попробуйте обновить страницу.')
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  const completedSessions = sessions.filter(
    (session) => session.finishedAt !== null,
  )

  const completedSets = sessions.flatMap((session) =>
    session.sets.filter((set) => set.completed),
  )

  const totalVolume = completedSets.reduce((total, set) => {
    return total + (set.weightKg ?? 0) * set.reps
  }, 0)

  const recentSessions = [...sessions]
    .sort(
      (a, b) =>
        new Date(b.startedAt).getTime() -
        new Date(a.startedAt).getTime(),
    )
    .slice(0, 4)

  const activeGoals = goals.filter((goal) => !goal.completed)

  const latestMetric = [...metrics].sort(
    (a, b) =>
      new Date(b.measuredAt).getTime() -
      new Date(a.measuredAt).getTime(),
  )[0]

  return (
    <AppLayout title="Dashboard">
      <div className="dashboard-page">
        <section className="welcome-panel">
          <div>
            <p className="eyebrow">KEEP MOVING FORWARD</p>
            <h2>Welcome back, {user?.displayName || 'Athlete'}!</h2>
            <p>Your fitness journey continues here.</p>
          </div>
          <Activity size={76} strokeWidth={1.2} />
        </section>

        {loading ? (
          <div className="dashboard-message">Загрузка статистики...</div>
        ) : error ? (
          <div className="dashboard-error">{error}</div>
        ) : (
          <>
            <section className="dashboard-section">
              <div className="dashboard-section-heading">
                <h2>Your statistics</h2>
                <span>Общая статистика</span>
              </div>

              <div className="dashboard-stats-grid">
                <div className="dashboard-stat-card">
                  <div className="dashboard-stat-icon purple">
                    <Dumbbell />
                  </div>
                  <div>
                    <p>Workout plans</p>
                    <strong>{workouts.length}</strong>
                    <span>Планов тренировок</span>
                  </div>
                </div>

                <div className="dashboard-stat-card">
                  <div className="dashboard-stat-icon green">
                    <CalendarDays />
                  </div>
                  <div>
                    <p>Sessions</p>
                    <strong>{sessions.length}</strong>
                    <span>Всего сессий</span>
                  </div>
                </div>

                <div className="dashboard-stat-card">
                  <div className="dashboard-stat-icon orange">
                    <CheckCircle2 />
                  </div>
                  <div>
                    <p>Completed</p>
                    <strong>{completedSessions.length}</strong>
                    <span>Завершённых сессий</span>
                  </div>
                </div>

                <div className="dashboard-stat-card">
                  <div className="dashboard-stat-icon blue">
                    <Layers />
                  </div>
                  <div>
                    <p>Completed sets</p>
                    <strong>{completedSets.length}</strong>
                    <span>Выполненных подходов</span>
                  </div>
                </div>

                <div className="dashboard-stat-card">
                  <div className="dashboard-stat-icon green">
                    <TrendingUp />
                  </div>
                  <div>
                    <p>Training volume</p>
                    <strong>{formatNumber(totalVolume)} кг</strong>
                    <span>Общий объём нагрузки</span>
                  </div>
                </div>

                <div className="dashboard-stat-card">
                  <div className="dashboard-stat-icon blue">
                    <Weight />
                  </div>
                  <div>
                    <p>Latest weight</p>
                    <strong>
                      {latestMetric?.weightKg != null
                        ? `${formatNumber(latestMetric.weightKg)} кг`
                        : '—'}
                    </strong>
                    <span>
                      {latestMetric
                        ? formatDate(latestMetric.measuredAt)
                        : 'Нет замеров'}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <section className="dashboard-content-grid">
              <div className="dashboard-panel">
                <div className="dashboard-panel-header">
                  <h2>Recent sessions</h2>
                  <Link to="/sessions">Все сессии →</Link>
                </div>

                {recentSessions.length === 0 ? (
                  <p className="dashboard-empty">
                    Пока нет тренировочных сессий.
                  </p>
                ) : (
                  <div className="dashboard-list">
                    {recentSessions.map((session) => (
                      <div className="dashboard-list-item" key={session.id}>
                        <div className="dashboard-list-icon">
                          <Dumbbell size={19} />
                        </div>
                        <div className="dashboard-list-info">
                          <strong>
                            {session.workoutName || 'Свободная тренировка'}
                          </strong>
                          <span>
                            {formatDate(session.startedAt)} ·{' '}
                            {session.sets.length} подходов
                          </span>
                        </div>
                        <span
                          className={`dashboard-status ${
                            session.finishedAt ? 'completed' : 'active'
                          }`}
                        >
                          {session.finishedAt ? 'Завершена' : 'Активна'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="dashboard-panel">
                <div className="dashboard-panel-header">
                  <h2>My goals</h2>
                  <Link to="/goals">Все цели →</Link>
                </div>

                {goals.length === 0 ? (
                  <p className="dashboard-empty">
                    Пока нет целей. Создайте первую!
                  </p>
                ) : (
                  <div className="dashboard-list">
                    {goals.slice(0, 4).map((goal) => {
                      const progress = goal.targetValue > 0
                        ? Math.min(
                            100,
                            Math.max(
                              0,
                              (goal.currentValue / goal.targetValue) * 100,
                            ),
                          )
                        : 0

                      return (
                        <div className="dashboard-goal" key={goal.id}>
                          <div className="dashboard-goal-heading">
                            <strong>{goal.title}</strong>
                            <span>
                              {goal.completed
                                ? '100%'
                                : `${Math.round(progress)}%`}
                            </span>
                          </div>
                          <div className="dashboard-progress">
                            <div
                              className="dashboard-progress-fill"
                              style={{
                                width: `${goal.completed ? 100 : progress}%`,
                              }}
                            />
                          </div>
                          <span className="dashboard-goal-details">
                            {formatNumber(goal.currentValue)} /{' '}
                            {formatNumber(goal.targetValue)} {goal.unit}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}

                {activeGoals.length > 0 && (
                  <p className="dashboard-goals-count">
                    Активных целей: {activeGoals.length}
                  </p>
                )}
              </div>
            </section>
          </>
        )}

        <section className="dashboard-section">
          <h2>Your workspace</h2>

          <div className="dashboard-grid">
            <Link to="/exercises" className="dashboard-card">
              <div className="card-icon purple"><Dumbbell /></div>
              <h3>Exercises</h3>
              <p>Manage your exercise library.</p>
              <span>Open exercises →</span>
            </Link>

            <Link to="/workouts" className="dashboard-card">
              <div className="card-icon green"><Activity /></div>
              <h3>Workouts</h3>
              <p>Create and manage workout plans.</p>
              <span>Open workouts →</span>
            </Link>

            <Link to="/goals" className="dashboard-card">
              <div className="card-icon orange"><Target /></div>
              <h3>Goals</h3>
              <p>Set goals and track your progress.</p>
              <span>Open goals →</span>
            </Link>

            <Link to="/body-metrics" className="dashboard-card">
              <div className="card-icon blue"><Weight /></div>
              <h3>Body metrics</h3>
              <p>Keep track of your body measurements.</p>
              <span>Open body metrics →</span>
            </Link>
          </div>
        </section>
      </div>
    </AppLayout>
  )
}