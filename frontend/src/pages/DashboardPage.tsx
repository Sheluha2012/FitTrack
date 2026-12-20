import {
  Activity,
  Dumbbell,
  Target,
  Weight,
  LogOut,
  LayoutDashboard,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function DashboardPage() {
  const { user, logout } = useAuth()

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="brand sidebar-brand">
          <span className="brand-icon"><Activity size={25} /></span>
          <span>FitTrack</span>
        </div>

        <nav className="sidebar-nav">
          <a className="nav-item active" href="/dashboard">
            <LayoutDashboard size={19} />
            Dashboard
          </a>
          <a className="nav-item" href="/exercises">
            <Dumbbell size={19} />
            Exercises
          </a>
          <a className="nav-item" href="/workouts">
            <Activity size={19} />
            Workouts
          </a>
          <a className="nav-item" href="/goals">
            <Target size={19} />
            Goals
          </a>
          <a className="nav-item" href="/body-metrics">
            <Weight size={19} />
            Body metrics
          </a>
        </nav>

        <button className="logout-button" onClick={logout}>
          <LogOut size={18} />
          Sign out
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">YOUR FITNESS SPACE</p>
            <h1>Dashboard</h1>
          </div>
          <div className="user-badge">
            <div className="avatar">
              {user?.displayName?.charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{user?.displayName}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
        </header>

        <section className="welcome-panel">
          <div>
            <p className="eyebrow">KEEP MOVING FORWARD</p>
            <h2>Welcome back, {user?.displayName}!</h2>
            <p>Your fitness journey continues here.</p>
          </div>
          <Activity size={76} strokeWidth={1.2} />
        </section>

        <section className="dashboard-section">
          <h2>Your workspace</h2>
          <div className="dashboard-grid">
            <article className="dashboard-card">
              <div className="card-icon purple"><Dumbbell /></div>
              <h3>Exercises</h3>
              <p>Manage your exercise library.</p>
              <span>Coming next</span>
            </article>

            <article className="dashboard-card">
              <div className="card-icon green"><Activity /></div>
              <h3>Workouts</h3>
              <p>Create and manage workout plans.</p>
              <span>Coming next</span>
            </article>

            <article className="dashboard-card">
              <div className="card-icon orange"><Target /></div>
              <h3>Goals</h3>
              <p>Set goals and track your progress.</p>
              <span>Coming next</span>
            </article>

            <article className="dashboard-card">
              <div className="card-icon blue"><Weight /></div>
              <h3>Body metrics</h3>
              <p>Keep track of your body measurements.</p>
              <span>Coming next</span>
            </article>
          </div>
        </section>
      </main>
    </div>
  )
}