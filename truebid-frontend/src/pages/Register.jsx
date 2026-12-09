import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { saveToken, refreshUser } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    username: '',
    email: '',
    phone: '',
    address: '',
    role: 'bidder',
    password: '',
    bank_name: '',
    account_number: '',
    account_holder_name: '',
    ifsc_code: '',
    phonepe_number: '',
  })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    setSubmitting(true)

    const payload = {
      username: form.username.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      role: form.role,
      password: form.password,
      ...(form.role === 'auctioneer'
        ? {
            bank_name: form.bank_name.trim() || undefined,
            account_number: form.account_number.trim() || undefined,
            account_holder_name: form.account_holder_name.trim() || undefined,
            ifsc_code: form.ifsc_code.trim().toUpperCase() || undefined,
            phonepe_number: form.phonepe_number.trim() || undefined,
          }
        : {}),
    }

    try {
      const res = await api.post('/auth/register', payload)
      const token = res.data?.access_token || res.data?.token

      if (token) {
        saveToken(token)
        await refreshUser()
        navigate('/auctions')
        return
      }

      setNotice('Account created. You can sign in now.')
      navigate('/login')
    } catch (err) {
      const detail = err.response?.data?.detail
      if (typeof detail === 'string') {
        setError(detail)
      } else if (Array.isArray(detail)) {
        setError(
          detail
            .map((d) => `${d.loc?.slice(-1)[0] || 'field'}: ${d.msg}`)
            .join(', ')
        )
      } else {
        setError('Could not complete registration. Check your fields.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto bg-white rounded-2xl border border-gray-200 p-8 shadow-xs">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
          <UserPlus className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create Account</h1>
          <p className="text-sm text-gray-500">
            Join TrueBid as a Bidder or Auctioneer
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Username *
            </label>
            <input
              type="text"
              required
              value={form.username}
              onChange={(e) => updateField('username', e.target.value)}
              placeholder="sakshi_patade"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="sakshi@example.com"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              placeholder="9876543210"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              City / Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Pune"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role *
            </label>
            <select
              value={form.role}
              onChange={(e) => updateField('role', e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="bidder">Bidder</option>
              <option value="auctioneer">Auctioneer</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password *
            </label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              placeholder="Create a password"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        {form.role === 'auctioneer' && (
          <div className="pt-3 border-t border-gray-200 space-y-3">
            <p className="text-sm font-semibold text-gray-800">
              Auctioneer Payment Details
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={form.bank_name}
                onChange={(e) => updateField('bank_name', e.target.value)}
                placeholder="Bank Name (e.g., HDFC Bank)"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={form.account_number}
                onChange={(e) => updateField('account_number', e.target.value)}
                placeholder="Account / IBAN Number"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={form.account_holder_name}
                onChange={(e) => updateField('account_holder_name', e.target.value)}
                placeholder="Account Holder Name"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={form.ifsc_code}
                onChange={(e) => updateField('ifsc_code', e.target.value)}
                placeholder="IFSC Code (e.g., HDFC0000240)"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={form.phonepe_number}
                onChange={(e) => updateField('phonepe_number', e.target.value)}
                placeholder="PhonePe Number"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm sm:col-span-2"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60 transition"
        >
          {submitting ? 'Creating Account...' : 'Register Now'}
        </button>
      </form>

      <p className="text-center text-sm text-gray-500 mt-6">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-orange-600 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}