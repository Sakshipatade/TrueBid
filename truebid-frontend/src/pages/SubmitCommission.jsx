import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileCheck2, AlertCircle, CheckCircle2, Upload } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'

const MAX_PROOF_BYTES = 5 * 1024 * 1024
const ALLOWED_PROOF_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
])

function formatApiError(err) {
  const status = err?.response?.status
  const detail = err?.response?.data?.detail

  let message = ''
  if (typeof detail === 'string') {
    message = detail
  } else if (Array.isArray(detail)) {
    message = detail
      .map((d) => {
        const loc = Array.isArray(d?.loc) ? d.loc.slice(1).join('.') : ''
        return loc ? `${loc}: ${d.msg}` : d?.msg || JSON.stringify(d)
      })
      .join(' | ')
  } else if (detail && typeof detail === 'object') {
    message = JSON.stringify(detail)
  } else {
    message = err?.message || 'Could not submit commission.'
  }

  return status ? `(${status}) ${message}` : message
}

async function uploadCommissionProof(file) {
  if (!file) return null

  if (!ALLOWED_PROOF_TYPES.has((file.type || '').toLowerCase())) {
    throw new Error('Only JPEG, PNG, WEBP images, or PDF files are allowed.')
  }
  if (file.size > MAX_PROOF_BYTES) {
    throw new Error('Commission proof exceeds the 5 MB limit.')
  }

  const formData = new FormData()
  formData.append('file', file)

  const res = await api.post('/uploads/commission-proof', formData)
  return res.data?.url || null
}

export default function SubmitCommission() {
  const navigate = useNavigate()
  const { isAuthenticated, loading: authLoading } = useAuth()

  const [auctions, setAuctions] = useState([])
  const [auctionId, setAuctionId] = useState('')
  const [saleAmount, setSaleAmount] = useState('')
  const [commissionRate, setCommissionRate] = useState(5)
  const [paymentRef, setPaymentRef] = useState('')
  const [proofFile, setProofFile] = useState(null)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (authLoading || !isAuthenticated) return
    let active = true

    async function loadAuctions() {
      try {
        const res = await api.get('/auctions/', { params: { limit: 100 } })
        const list = Array.isArray(res.data)
          ? res.data
          : res.data?.auctions || res.data?.items || []
        if (active) {
          setAuctions(list)
          if (list.length > 0) {
            const firstId = list[0].auction_id ?? list[0].id
            setAuctionId(String(firstId))
            const price = list[0].current_price ?? list[0].starting_price ?? ''
            if (price) setSaleAmount(String(price))
          }
        }
      } catch {
        // user can still enter auction ID manually
      }
    }

    loadAuctions()
    return () => {
      active = false
    }
  }, [isAuthenticated, authLoading])

  const calculatedCommission =
    Number(saleAmount || 0) * (Number(commissionRate || 0) / 100)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    if (!auctionId || Number(saleAmount) <= 0) {
      setError('Select an auction and enter a valid amount.')
      return
    }

    setSubmitting(true)
    try {
      let proofUrl = null
      if (proofFile) {
        proofUrl = await uploadCommissionProof(proofFile)
      }

      await api.post('/commissions/', {
        auction_id: Number(auctionId),
        sale_amount: Number(saleAmount),
        commission_amount: calculatedCommission,
        transaction_reference: paymentRef.trim(),
        proof_url: proofUrl,
      })

      setMessage('Commission submission recorded.')
      setPaymentRef('')
      setProofFile(null)
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-gray-200 p-8 animate-pulse h-64" />
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
        <FileCheck2 className="w-8 h-8 text-orange-600 mx-auto" />
        <h1 className="text-xl font-bold text-gray-900">Sign In to Submit Commission</h1>
        <Link
          to="/login"
          className="inline-block mt-2 px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
        >
          Go to Login
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Submit Commission</h1>
        <p className="text-sm text-gray-500">
          Record commission payment details and optional proof for an auction
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="flex items-start gap-2.5 rounded-xl bg-green-50 border border-green-200 p-4 text-sm text-green-700">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-2xs"
      >
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-700">
            Auction *
          </label>
          {auctions.length > 0 ? (
            <select
              value={auctionId}
              onChange={(e) => {
                const nextId = e.target.value
                setAuctionId(nextId)
                const found = auctions.find(
                  (a) => String(a.auction_id ?? a.id) === nextId
                )
                const price = found?.current_price ?? found?.starting_price
                if (price) setSaleAmount(String(price))
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              {auctions.map((a) => {
                const aid = a.auction_id ?? a.id
                return (
                  <option key={aid} value={aid}>
                    #{aid} — {a.title}
                  </option>
                )
              })}
            </select>
          ) : (
            <input
              type="number"
              min="1"
              required
              value={auctionId}
              onChange={(e) => setAuctionId(e.target.value)}
              placeholder="Auction ID"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              Final / Bid Amount (₹) *
            </label>
            <input
              type="number"
              min="1"
              step="any"
              required
              value={saleAmount}
              onChange={(e) => setSaleAmount(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              Commission Rate (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="any"
              value={commissionRate}
              onChange={(e) => setCommissionRate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        <div className="rounded-xl bg-orange-50/80 border border-orange-100 px-4 py-3 flex items-center justify-between text-sm">
          <span className="font-medium text-gray-700">Estimated Commission</span>
          <span className="font-bold text-orange-700">
            ₹{calculatedCommission.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-700">
            Payment / Transaction Reference *
          </label>
          <input
            type="text"
            required
            value={paymentRef}
            onChange={(e) => setPaymentRef(e.target.value)}
            placeholder="UPI Ref / Bank UTR / Notes"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-700">
            Payment Proof (JPEG, PNG, WEBP, PDF — Max 5 MB)
          </label>
          <label className="flex items-center gap-2.5 rounded-lg border border-dashed border-gray-300 px-4 py-3 text-xs text-gray-600 hover:border-orange-400 cursor-pointer">
            <Upload className="w-4 h-4 text-orange-600 shrink-0" />
            <span className="truncate">
              {proofFile ? proofFile.name : 'Attach screenshot or receipt...'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setProofFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Submitting...' : 'Submit Commission'}
        </button>
      </form>
    </div>
  )
}