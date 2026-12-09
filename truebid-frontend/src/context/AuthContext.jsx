import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('truebid_token'))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('truebid_token')))

  async function fetchMe(activeToken = token) {
    if (!activeToken) {
      setUser(null)
      setLoading(false)
      return null
    }
    try {
      const res = await api.get('/users/me')
      setUser(res.data)
      return res.data
    } catch {
      localStorage.removeItem('truebid_token')
      setToken(null)
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMe(token)
  }, [token])

  function saveToken(newToken) {
    localStorage.setItem('truebid_token', newToken)
    setToken(newToken)
  }

  function logout() {
    localStorage.removeItem('truebid_token')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated: Boolean(token && user),
        saveToken,
        logout,
        refreshUser: () => fetchMe(token),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}