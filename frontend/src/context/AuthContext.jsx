import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { accountApi, authApi, TOKEN_KEY } from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!localStorage.getItem(TOKEN_KEY))

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  // Restore the session from a stored token.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    accountApi.me().then(setUser).catch(() => localStorage.removeItem(TOKEN_KEY)).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    window.addEventListener('medimind:unauthorized', logout)
    return () => window.removeEventListener('medimind:unauthorized', logout)
  }, [logout])

  const finish = (res) => {
    localStorage.setItem(TOKEN_KEY, res.token)
    setUser(res.user)
    return res.user
  }
  const login = useCallback((email, password) => authApi.login({ email, password }).then(finish), [])
  const register = useCallback((body) => authApi.register(body).then(finish), [])

  const value = useMemo(() => ({ user, setUser, loading, login, register, logout }), [user, loading, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
