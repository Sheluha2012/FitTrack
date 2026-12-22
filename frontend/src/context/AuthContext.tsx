import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

import {
  loginRequest,
  getCurrentUser,
  updateCurrentUser,
  type AuthUser,
  type LoginRequest,
} from '../api/auth'

interface AuthContextType {
  user: AuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (data: LoginRequest) => Promise<void>
  logout: () => void
  updateUser: (data: { displayName: string }) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('fittrack_token')

    if (!token) {
      setIsLoading(false)
      return
    }

    getCurrentUser()
      .then(setUser)
      .catch(() => {
        localStorage.removeItem('fittrack_token')
        setUser(null)
      })
      .finally(() => setIsLoading(false))
  }, [])

  async function login(data: LoginRequest) {
    const response = await loginRequest(data)

    localStorage.setItem('fittrack_token', response.token)

    setUser({
      id: response.id,
      email: response.email,
      displayName: response.displayName,
    })
  }

  async function updateUser(data: { displayName: string }) {
    const updatedUser = await updateCurrentUser(data)
    setUser(updatedUser)
  }

  function logout() {
    localStorage.removeItem('fittrack_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: user !== null,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}