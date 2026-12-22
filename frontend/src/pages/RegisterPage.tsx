import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Activity, Lock, Mail, User } from 'lucide-react'
import { registerRequest } from '../api/auth'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await registerRequest({ displayName, email, password })
      navigate('/login', {
        state: { message: 'Аккаунт создан! Теперь можно войти.' },
      })
    } catch (err: unknown) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'response' in err &&
        err.response &&
        typeof err.response === 'object' &&
        'status' in err.response &&
        err.response.status === 409
      ) {
        setError('Аккаунт с таким email уже существует.')
      } else {
        setError('Не удалось зарегистрироваться. Проверьте введённые данные.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link to="/register" className="brand">
          <span className="brand-icon">
            <Activity size={19} />
          </span>
          <span>FitTrack</span>
        </Link>

        <div className="auth-heading">
          <h1>Регистрация</h1>
          <p>Создайте аккаунт для учёта тренировок и прогресса.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="displayName">Имя</label>
          <div className="input-wrapper">
            <User size={18} />
            <input
              id="displayName"
              type="text"
              placeholder="Ваше имя"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={100}
              required
            />
          </div>

          <label htmlFor="email">Email</label>
          <div className="input-wrapper">
            <Mail size={18} />
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <label htmlFor="password">Пароль</label>
          <div className="input-wrapper">
            <Lock size={18} />
            <input
              id="password"
              type="password"
              placeholder="Минимум 8 символов"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={100}
              required
            />
          </div>

          {error && <div className="form-error">{error}</div>}

          <button className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? 'Создание...' : 'Создать аккаунт'}
          </button>
        </form>

        <p className="auth-footer">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </section>
    </main>
  )
}