import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Gavel, AlertCircle } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { saveToken, refreshUser } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const res = await api.post('/auth/login', { email, password })
      const token =
        res.data?.access_token || res.data?.token || res.data?.data?.access_token

      if (!token) {
        throw new Error('No token returned by server')
      }

      saveToken(token)
      await refreshUser()
      navigate('/')
    } catch (err) {
      const detail = err.response?.data?.detail
      if (typeof detail === 'string') {
        setError(detail)
      } else if (Array.isArray(detail)) {
        setError(detail.map((d) => d.msg).join(', '))
      } else {
        setError('Invalid email or password.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-md mx-auto mt-6 bg-white rounded-2xl border border-gray-200 p-8 shadow-xs">
      <div className="flex flex-col items-center text-center mb-6">
        <div className="h-11 w-11 rounded-xl bg-orange-600 text-white flex items-center justify-center mb-3">
          <Gavel className="w-5 h-5" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">Welcome to TrueBid</h1>
        <p className="text-sm text-gray-500 mt-1">Sign in to continue</p>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60 transition"
        >
          {submitting ? 'Signing In...' : 'Sign In'}
        </button>
      </form>

      <p className="text-center text-sm text-gray-500 mt-6">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-semibold text-orange-600 hover:underline">
          Create account
        </Link>
      </p>
    </div>
  )
}