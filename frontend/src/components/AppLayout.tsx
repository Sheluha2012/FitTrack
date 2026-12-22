import {
  Activity,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Target,
  Weight,
  UserRound
} from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

interface AppLayoutProps {
  title: string
  children: React.ReactNode
}

export default function AppLayout({ title, children }: AppLayoutProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/exercises', label: 'Exercises', icon: Dumbbell },
    { to: '/workouts', label: 'Workouts', icon: Activity },
    { to: '/sessions', label: 'Active session', icon: Activity },
    { to: '/goals', label: 'Goals', icon: Target },
    { to: '/body-metrics', label: 'Body metrics', icon: Weight },
  ]

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="brand sidebar-brand">
          <span className="brand-icon">
            <Activity size={25} />
          </span>
          <span>FitTrack</span>
        </div>

        <nav className="sidebar-nav">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `nav-item${isActive ? ' active' : ''}`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>

        <button className="logout-button" onClick={handleLogout}>
          <LogOut size={18} />
          Sign out
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">YOUR FITNESS SPACE</p>
            <h1>{title}</h1>
          </div>

          <div className="user-badge">
            <button
              type="button"
              className="avatar profile-avatar-button"
              onClick={() => navigate('/profile')}
              title="Открыть профиль"
              aria-label="Открыть профиль"
            >
              {user?.displayName?.charAt(0).toUpperCase() || <UserRound size={20} />}
            </button>

            <div>
              <strong>{user?.displayName}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
        </header>

        {children}
      </main>
    </div>
  )
}