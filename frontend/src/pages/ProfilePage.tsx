import { useEffect, useState } from 'react'
import { UserRound, Mail, Hash, Pencil, Save, X } from 'lucide-react'
import AppLayout from '../components/AppLayout'
import { useAuth } from '../context/AuthContext'

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth()

  const [displayName, setDisplayName] = useState(user?.displayName ?? '')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    setDisplayName(user?.displayName ?? '')
  }, [user?.displayName])

  function cancelEditing() {
    setDisplayName(user?.displayName ?? '')
    setEditing(false)
    setError('')
    setSuccess('')
  }

  async function handleSave() {
    if (!editing) return

    const trimmedName = displayName.trim()

    if (!trimmedName) {
        setError('Введите имя.')
        return
    }

    if (trimmedName.length > 100) {
        setError('Имя не должно превышать 100 символов.')
        return
    }

    try {
        setSaving(true)
        setError('')
        setSuccess('')

        await updateUser({ displayName: trimmedName })

        setEditing(false)
        setSuccess('Имя успешно обновлено.')
    } catch {
        setError('Не удалось сохранить изменения. Попробуйте ещё раз.')
    } finally {
        setSaving(false)
    }
  }

  return (
    <AppLayout title="Профиль">
      <div className="profile-page">
        <section className="profile-card">
          <div className="profile-heading">
            <div className="profile-avatar">
              <UserRound size={34} />
            </div>

            <div>
              <p className="eyebrow">YOUR ACCOUNT</p>
              <h2>Личный профиль</h2>
              <p>Информация о вашей учётной записи FitTrack.</p>
            </div>
          </div>

          <div className="profile-divider" />

          <div>
            <div className="profile-field">
              <label htmlFor="profile-name">Отображаемое имя</label>
              <div className="profile-input-wrap">
                <UserRound size={18} />
                    <input
                        id="profile-name"
                        type="text"
                        value={displayName}
                        onChange={(event) => setDisplayName(event.target.value)}
                        readOnly={!editing || saving}
                        maxLength={100}
                        placeholder="Ваше имя"
                    />
              </div>
            </div>

            <div className="profile-field">
              <label>Email</label>
              <div className="profile-info-field">
                <Mail size={18} />
                <span>{user?.email || '—'}</span>
              </div>
              <small>Email нельзя изменить через текущие настройки профиля.</small>
            </div>

            <div className="profile-field">
              <label>ID пользователя</label>
              <div className="profile-info-field">
                <Hash size={18} />
                <span>{user?.id ?? '—'}</span>
              </div>
            </div>

            {error && <p className="profile-message error">{error}</p>}
            {success && <p className="profile-message success">{success}</p>}

            <div className="profile-actions">
              {editing ? (
                <>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={handleSave}
                    disabled={saving}
                    >
                    <Save size={17} />
                    {saving ? 'Сохранение...' : 'Сохранить'}
                  </button>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={cancelEditing}
                    disabled={saving}
                  >
                    <X size={17} />
                    Отмена
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => {
                    setEditing(true)
                    setError('')
                    setSuccess('')
                  }}
                >
                  <Pencil size={17} />
                  Изменить имя
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="profile-security-card">
          <h3>Безопасность</h3>
          <p>
            Вы вошли в FitTrack под своей учётной записью.
            Для завершения работы можно выйти из аккаунта.
          </p>
          <button
            type="button"
            className="secondary-button profile-logout"
            onClick={logout}
          >
            Выйти из аккаунта
          </button>
        </section>
      </div>
    </AppLayout>
  )
}